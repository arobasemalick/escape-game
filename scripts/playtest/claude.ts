// A tester played by Claude, with no tool at all: it cannot open a file, a page or a terminal.
// It runs in an empty folder, without the project's instructions nor the user's settings.
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import type { Tester } from './referee.ts';

const ANSWER_TIMEOUT_MS = 5 * 60_000;
const SYSTEM = 'Tu es testeur de jeux. Tu ne vois que les images et les messages reçus. Tu réponds toujours par un seul objet JSON, sans rien autour.';

interface ClaudeEvent {
  readonly type: string;
  readonly subtype?: string;
  readonly tools?: readonly string[];
  readonly mcp_servers?: readonly unknown[];
  readonly result?: string;
  readonly is_error?: boolean;
  readonly usage?: Readonly<Record<string, unknown>>;
}

export interface ClaudeTester extends Tester {
  /** Tokens read and written since the beginning, repeated reading included. */
  tokens(): number;
  close(): void;
}

const TOKEN_KINDS = ['input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'output_tokens'];

export async function createClaudeTester(folder: string, name: string, model = 'sonnet'): Promise<ClaudeTester> {
  const work = join(folder, name);
  await mkdir(work, { recursive: true });
  // This program may itself be started by Claude Code: its variables must not reach the tester.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(CLAUDE|ANTHROPIC_MODEL)/.test(key) || key === 'CLAUDE_CONFIG_DIR'));
  const child = spawn('claude', [
    '-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--model', model,
    '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--safe-mode', '--disable-slash-commands', '--no-session-persistence',
    '--system-prompt', SYSTEM,
  ], { cwd: work, env, stdio: ['pipe', 'pipe', 'ignore'] });
  let tokens = 0;
  let settle: { resolve: (text: string) => void; reject: (error: Error) => void } | undefined;
  const fail = (reason: string) => settle?.reject(new Error(reason));
  child.on('error', () => fail('Claude could not start')).on('close', () => fail('Claude stopped'));
  child.stdin.on('error', () => fail('Claude stopped'));
  createInterface({ input: child.stdout }).on('line', (line) => {
    if (!line.startsWith('{')) return;
    const event = JSON.parse(line) as ClaudeEvent;
    if (event.type === 'system' && event.subtype === 'init' && (event.tools?.length !== 0 || event.mcp_servers?.length !== 0)) {
      fail('Game cancelled: the tester has tools');
      child.kill();
    }
    if (event.type !== 'result') return;
    for (const kind of TOKEN_KINDS) tokens += Number(event.usage?.[kind] ?? 0);
    if (event.is_error || event.result === undefined) fail('Claude gave no answer');
    else settle?.resolve(event.result);
  });

  const send = (text: string, images: readonly Buffer[]) => new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Claude took too long')), ANSWER_TIMEOUT_MS);
    settle = {
      resolve: (answer) => { clearTimeout(timer); resolve(answer); },
      reject: (error) => { clearTimeout(timer); reject(error); },
    };
    const pictures = images.map((image) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: image.toString('base64') } }));
    child.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content: [...pictures, { type: 'text', text }] } })}\n`);
  });
  /** The object in an answer, even if words surround it. */
  const read = (answer: string): unknown => JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1));

  return {
    async ask(prompt, images, schema) {
      const answer = await send(`${prompt}\n\nRéponds par un objet JSON qui suit ce schéma : ${JSON.stringify(schema)}`, images);
      try {
        return read(answer);
      } catch {
        return read(await send('Ce n’était pas un objet JSON valide. Redonne ta réponse, uniquement en JSON.', []));
      }
    },
    tokens: () => tokens,
    close: () => child.kill(),
  };
}
