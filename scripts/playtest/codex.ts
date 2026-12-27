// A tester played by Codex, locked in a box: no file of this computer, no tool, no memory.
//
// bwrap starts a program with only the files listed here. Everything lives in a private folder in
// memory (XDG_RUNTIME_DIR), which only this account can read, and which is deleted at the end.
import { spawn } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import type { Tester } from './referee.ts';

const ANSWER_TIMEOUT_MS = 5 * 60_000;

/** Turns off everything Codex lets a model use. What remains cannot start: its program is not in the box. */
const CONFIG = `
approval_policy = "never"
sandbox_mode = "read-only"
web_search = "disabled"
model_reasoning_effort = "medium"
[agents]
enabled = false
[features]
${[
  'shell_tool', 'unified_exec', 'apps', 'plugins', 'remote_plugin', 'browser_use', 'browser_use_external', 'computer_use',
  'in_app_browser', 'image_generation', 'hooks', 'goals', 'view_image', 'sleep_tool', 'tool_suggest',
  'skill_mcp_dependency_install', 'workspace_dependencies',
].map((feature) => `${feature} = false`).join('\n')}
`;

async function findCodex(): Promise<string> {
  const folder = (process.env.PATH ?? '').split(delimiter).find((path) => existsSync(join(path, 'codex')));
  if (!folder) throw new Error('Codex is not installed');
  return realpath(join(folder, 'codex'));
}

/** Creates the private folder. A separate process deletes it as soon as this one ends, even if it is killed. */
export async function createPrivateFolder(): Promise<string> {
  const parent = process.env.XDG_RUNTIME_DIR;
  if (!parent) throw new Error('XDG_RUNTIME_DIR is missing: no private place for the Codex login');
  const folder = await mkdtemp(join(parent, 'playtest-')); // readable by this account only
  spawn(
    'sh',
    ['-c', 'while kill -0 "$1" 2>/dev/null; do sleep 1; done; rm -rf -- "$2"', 'cleanup', String(process.pid), folder],
    { detached: true, stdio: 'ignore' },
  ).unref();
  return folder;
}

function runCodex(codex: string, args: readonly string[], home: string): Promise<number | null> {
  return new Promise((resolve, reject) => {
    spawn(codex, args, { stdio: 'inherit', env: { ...process.env, CODEX_HOME: home } }).on('error', reject).on('close', resolve);
  });
}

/** Opens the browser for a login used only by the testers. The usual Codex login is neither read nor changed. */
export async function logIn(folder: string) {
  const home = join(folder, 'login');
  await mkdir(home);
  const code = await runCodex(await findCodex(), ['login', '-c', 'cli_auth_credentials_store="file"'], home);
  if (code !== 0 || !existsSync(join(home, 'auth.json'))) throw new Error('The Codex login did not succeed');
}

export async function logOut(folder: string) {
  const home = join(folder, 'login');
  if (existsSync(join(home, 'auth.json'))) await runCodex(await findCodex(), ['logout'], home);
  await rm(folder, { recursive: true, force: true });
}

interface CodexEvent {
  readonly type: string;
  readonly thread_id?: string;
  readonly message?: string;
  readonly error?: { readonly message?: string };
  readonly item?: { readonly type: string; readonly text?: string };
}

/** What Codex answers to the model when a tool does not exist here or cannot start. */
const REFUSAL = /^(failed to spawn code-mode host|unsupported call)/;
/** They only write to the user, who is not there: the model gets a receipt, never information. */
const WRITE_ONLY = ['request_user_input_async', 'send_message_to_user_async'];

export interface ToolUse {
  readonly name: string;
  /** False only for a known refusal or receipt: any other answer counts as information. */
  readonly gaveSomething: boolean;
}

export interface Usage {
  readonly tokens: number;
  /** Share of the account's allowance already used, in percent, per window. */
  readonly windows: readonly { readonly minutes: number; readonly usedPercent: number }[];
}

export interface CodexTester extends Tester {
  /** Tools the model tried to use since the beginning. */
  toolUses(): Promise<ToolUse[]>;
  /** Everything Codex recorded, tool results included. */
  journal(): Promise<string>;
  /** Usage after the first and the last request. */
  usage(): Promise<{ readonly first: Usage; readonly last: Usage } | undefined>;
}

interface TesterOptions {
  /** Only for the isolation proof: during a game, a tool that gives something cancels everything. */
  readonly allowTools?: boolean;
  /** Added before CONFIG, for tests without the real service. */
  readonly extraConfig?: string;
}

export async function createCodexTester(folder: string, name: string, options: TesterOptions = {}): Promise<CodexTester> {
  const codex = await findCodex();
  const [home, work] = [join(folder, name, 'home'), join(folder, name, 'work')];
  await mkdir(home, { recursive: true });
  await mkdir(work);
  await writeFile(join(home, 'config.toml'), (options.extraConfig ?? '') + CONFIG);
  const auth = join(folder, 'login', 'auth.json');
  if (existsSync(auth)) await copyFile(auth, join(home, 'auth.json'));

  const certificates = '/etc/ssl/certs/ca-certificates.crt';
  const box = [
    '--unshare-all', '--share-net', '--die-with-parent', '--new-session', '--clearenv',
    '--ro-bind', codex, '/codex',
    '--ro-bind', certificates, certificates,
    '--ro-bind', '/etc/resolv.conf', '/etc/resolv.conf',
    '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp',
    '--bind', home, '/agent/home', '--bind', work, '/agent/work', '--chdir', '/agent/work',
    '--setenv', 'HOME', '/agent', '--setenv', 'CODEX_HOME', '/agent/home',
  ];
  let threadId: string | undefined;

  /** Runs one turn, and returns the events Codex prints. Its error output is dropped: it is never shown. */
  function run(args: readonly string[], prompt: string): Promise<CodexEvent[]> {
    return new Promise((resolve, reject) => {
      const child = spawn('bwrap', [...box, '/codex', 'exec', ...args], { stdio: ['pipe', 'pipe', 'ignore'], timeout: ANSWER_TIMEOUT_MS, killSignal: 'SIGKILL' });
      let output = '';
      child.stdout.setEncoding('utf8').on('data', (text: string) => (output += text));
      child.on('error', reject).on('close', (code) => {
        const events = output.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line) as CodexEvent);
        if (code === 0) return resolve(events);
        const reasons = events.map((event) => event.error?.message ?? (event.type === 'error' ? event.message : undefined));
        reject(new Error(`Codex stopped: ${reasons.findLast(Boolean) ?? `exit code ${code ?? 'none (timeout)'}`}`));
      });
      child.stdin.end(prompt);
    });
  }

  async function journal() {
    const files = await readdir(join(home, 'sessions'), { recursive: true });
    const contents = files.filter((file) => file.endsWith('.jsonl')).map((file) => readFile(join(home, 'sessions', file), 'utf8'));
    return (await Promise.all(contents)).join('\n');
  }

  async function toolUses() {
    interface Item { readonly type: string; readonly name?: string; readonly call_id?: string; readonly output?: unknown }
    const items = (await journal()).split('\n').filter((line) => line.includes('"response_item"'))
      .map((line) => (JSON.parse(line) as { payload: Item }).payload);
    const outputs = new Map(items.filter(({ type }) => type.endsWith('_output')).map(({ call_id, output }) => [call_id, output]));
    return items.filter(({ type }) => type.endsWith('_call')).map(({ type, name, call_id }): ToolUse => {
      const output = call_id === undefined ? undefined : outputs.get(call_id);
      const isBlocked = typeof output === 'string' && REFUSAL.test(output);
      return { name: name ?? type, gaveSomething: !isBlocked && !WRITE_ONLY.includes(name ?? '') };
    });
  }

  return {
    toolUses,
    journal,
    async ask(prompt, images, schema) {
      await writeFile(join(work, 'schema.json'), JSON.stringify(schema));
      const names = images.map((_, i) => `image-${i + 1}.png`);
      await Promise.all(images.map((image, i) => writeFile(join(work, names[i] ?? ''), image)));
      const events = await run(
        [
          ...(threadId ? ['resume', threadId] : []),
          ...names.flatMap((file) => ['--image', file]),
          '--output-schema', 'schema.json', '--skip-git-repo-check', '--json', '-',
        ],
        prompt,
      );
      await Promise.all(names.map((file) => rm(join(work, file))));
      let answer: string | undefined;
      for (const { type, thread_id, item } of events) {
        if (type === 'thread.started') threadId = thread_id;
        if (type === 'item.completed' && item?.type === 'agent_message') answer = item.text;
      }
      const working = (await toolUses()).filter(({ gaveSomething }) => gaveSomething);
      if (working.length > 0 && !options.allowTools) {
        throw new Error(`Game cancelled: a tool answered a tester (${working.map((use) => use.name).join(', ')})`);
      }
      if (answer === undefined) throw new Error('Codex gave no answer');
      return JSON.parse(answer) as unknown;
    },
    async usage() {
      interface Window { readonly used_percent: number; readonly window_minutes: number }
      interface Count {
        readonly info: { readonly total_token_usage: { readonly total_tokens: number } } | null;
        readonly rate_limits: { readonly primary: Window | null; readonly secondary: Window | null } | null;
      }
      const counts = (await journal()).split('\n').filter((line) => line.includes('"token_count"')).flatMap((line): Usage[] => {
        const { payload } = JSON.parse(line) as { payload: Count & { type: string } };
        if (payload.type !== 'token_count' || !payload.info) return [];
        const windows = [payload.rate_limits?.primary, payload.rate_limits?.secondary].filter((window) => !!window);
        return [{
          tokens: payload.info.total_token_usage.total_tokens,
          windows: windows.map((window) => ({ minutes: window.window_minutes, usedPercent: window.used_percent })),
        }];
      });
      const [first, last] = [counts[0], counts.at(-1)];
      return first && last ? { first, last } : undefined;
    },
  };
}
