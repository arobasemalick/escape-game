// Patterns drawn by code in a <canvas>, then used as textures.
import * as THREE from 'three';

export type Draw = (ctx: CanvasRenderingContext2D) => void;

/** Seeded randomness: the room looks the same on every load. */
export function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createTexture(width: number, height: number, draw: Draw, isColor = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8; // keeps the pattern sharp when seen at an angle
  // Colors are stored in sRGB; data maps (metalness, roughness) are not.
  if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Overlapping Art Deco fans. The tile repeats without a visible seam. */
function drawFans(line: string, background: string): Draw {
  return (ctx) => {
    const { width, height } = ctx.canvas;
    const r = width / 2;
    const rowHeight = height / 2;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.lineCap = 'round';
    // Top to bottom: each row covers the base of the previous one.
    for (let row = -2; row <= 5; row++) {
      for (let col = -1; col <= 2; col++) {
        const x = col * width + (row % 2 === 0 ? 0 : r);
        const y = row * rowHeight;
        ctx.fillStyle = background;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = line;
        ctx.lineWidth = width * 0.014;
        for (const k of [0.975, 0.92]) {
          ctx.beginPath();
          ctx.arc(x, y, r * k, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = line;
        const petals = 15;
        for (let i = 0; i < petals; i++) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(-Math.PI * (i / (petals - 1)));
          ctx.beginPath();
          ctx.moveTo(r * 0.16, 0);
          ctx.lineTo(r * 0.8, -r * 0.045);
          ctx.arc(r * 0.8, 0, r * 0.045, -Math.PI / 2, Math.PI / 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }
  };
}

export function fanPattern() {
  return {
    color: createTexture(512, 300, drawFans('#c79a58', '#060606')),
    // Green channel: roughness. Blue channel: metalness. Brass shines, the background does not.
    surface: createTexture(512, 300, drawFans('rgb(0,85,255)', 'rgb(0,150,0)'), false),
  };
}

/** Tone-on-tone wallpaper: only the gloss changes, like damask. */
export function wallpaperPattern(): THREE.CanvasTexture {
  return createTexture(512, 300, drawFans('rgb(0,120,0)', 'rgb(0,200,0)'), false);
}

function drawGrain(ctx: CanvasRenderingContext2D, width: number, height: number, count: number, random: () => number) {
  for (let i = 0; i < count; i++) {
    const y = random() * height;
    const light = random() > 0.6;
    ctx.strokeStyle = light ? `rgba(255,190,130,${random() * 0.1})` : `rgba(0,0,0,${random() * 0.28})`;
    ctx.lineWidth = 0.5 + random() * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(width * 0.3, y + (random() - 0.5) * 10, width * 0.6, y + (random() - 0.5) * 10, width, y);
    ctx.stroke();
  }
}

/** Wood with its grain running along the horizontal axis of the texture. */
export function woodPattern(base: string, seed: number): THREE.CanvasTexture {
  return createTexture(1024, 256, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 1024, 256);
    drawGrain(ctx, 1024, 256, 260, seededRandom(seed));
  });
}

/** Chevron parquet: columns of planks slanted in alternating directions. */
export function parquetPattern(): THREE.CanvasTexture {
  const width = 1024;
  const height = 1024;
  return createTexture(width, height, (ctx) => {
    const random = seededRandom(7);
    const columns = 4;
    const planks = 16;
    const columnWidth = width / columns;
    const plankHeight = height / planks;
    const slope = 0.75;
    for (let c = 0; c < columns; c++) {
      const tones = Array.from({ length: planks }, () => [random(), Math.floor(random() * 1e6)] as const);
      ctx.save();
      ctx.beginPath();
      ctx.rect(c * columnWidth, 0, columnWidth, height);
      ctx.clip();
      const direction = c % 2 === 0 ? slope : -slope;
      ctx.transform(1, direction, 0, 1, c * columnWidth, c % 2 === 0 ? 0 : columnWidth * slope);
      for (let i = -planks; i < planks * 2; i++) {
        const [tone, seed] = tones[(i + planks * 2) % planks] ?? [0, 0];
        ctx.save();
        ctx.translate(0, i * plankHeight);
        ctx.beginPath();
        ctx.rect(0, 0, columnWidth, plankHeight);
        ctx.clip();
        ctx.fillStyle = `hsl(${20 + tone * 7}, ${42 + tone * 10}%, ${15 + tone * 9}%)`;
        ctx.fillRect(0, 0, columnWidth, plankHeight);
        drawGrain(ctx, columnWidth, plankHeight, 22, seededRandom(seed));
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(0, 0, columnWidth, plankHeight);
        ctx.restore();
      }
      ctx.restore();
    }
  });
}

/** Rug: burgundy border, gold lines and facing sunbursts. */
export function rugPattern(): THREE.CanvasTexture {
  const width = 1536;
  const height = 1024;
  return createTexture(width, height, (ctx) => {
    const gold = '#8f7345';
    const fillInset = (inset: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(inset, inset, width - 2 * inset, height - 2 * inset);
    };
    fillInset(0, '#0c0f0e');
    fillInset(26, gold);
    fillInset(34, '#4d1119');
    fillInset(128, gold);
    fillInset(136, '#0c0f0e');
    fillInset(156, gold);
    fillInset(160, '#101d19');

    // Zigzag in the border
    ctx.strokeStyle = 'rgba(190,150,95,0.55)';
    ctx.lineWidth = 5;
    const drawZigzag = (length: number) => {
      const count = Math.round((length - 256) / 64);
      const step = (length - 256) / count;
      for (let i = 0; i < count; i++) {
        ctx.beginPath();
        ctx.moveTo(128 + i * step, 108);
        ctx.lineTo(128 + (i + 0.5) * step, 56);
        ctx.lineTo(128 + (i + 1) * step, 108);
        ctx.stroke();
      }
    };
    for (let side = 0; side < 4; side++) {
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate((side * Math.PI) / 2);
      const [a, b] = side % 2 === 0 ? [width, height] : [height, width];
      ctx.translate(-a / 2, -b / 2);
      drawZigzag(a);
      ctx.restore();
    }

    // Field: half suns along the long sides, medallion in the center
    ctx.beginPath();
    ctx.rect(160, 160, width - 320, height - 320);
    ctx.clip();
    const drawSun = (x: number, y: number, r: number) => {
      ctx.fillStyle = '#4d1119';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = gold;
      for (const [k, lineWidth] of [[1, 7], [0.93, 3], [0.36, 5]] as const) {
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        ctx.arc(x, y, r * k, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.lineWidth = 6;
      for (let i = 0; i < 36; i++) {
        const angle = (i / 36) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * r * 0.42, y + Math.sin(angle) * r * 0.42);
        ctx.lineTo(x + Math.cos(angle) * r * 0.85, y + Math.sin(angle) * r * 0.85);
        ctx.stroke();
      }
    };
    for (const y of [160, height - 160]) for (const x of [width * 0.25, width * 0.75]) drawSun(x, y, 210);
    drawSun(width / 2, height / 2, 240);

    // Wool texture
    const random = seededRandom(3);
    for (let i = 0; i < 60000; i++) {
      ctx.fillStyle = random() > 0.5 ? 'rgba(255,230,200,0.05)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(random() * width, random() * height, 3, 2);
    }
  });
}

/** Fine noise that breaks up the uniformity of velvet and wool. */
export function noisePattern(): THREE.CanvasTexture {
  return createTexture(256, 256, (ctx) => {
    const random = seededRandom(11);
    const image = ctx.createImageData(256, 256);
    for (let i = 0; i < image.data.length; i += 4) {
      const v = 110 + random() * 145;
      image.data.set([v, v, v, 255], i);
    }
    ctx.putImageData(image, 0, 0);
  }, false);
}

/** Black veined marble for table tops. */
export function marblePattern(): THREE.CanvasTexture {
  return createTexture(1024, 256, (ctx) => {
    const random = seededRandom(21);
    ctx.fillStyle = '#0d0e0d';
    ctx.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 26; i++) {
      let x = random() * 1024;
      let y = random() * 256;
      ctx.strokeStyle = `rgba(${random() > 0.5 ? '214,190,150' : '225,228,222'},${0.08 + random() * 0.4})`;
      ctx.lineWidth = 0.5 + random() * 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 14; j++) {
        x += 10 + random() * 34;
        y += (random() - 0.45) * 38;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

/** Vertical gradient: the liqueur gets brighter towards the bottom of the decanter. */
export function liqueurGradient(): THREE.CanvasTexture {
  return createTexture(8, 128, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 128);
    gradient.addColorStop(0, '#1c1c1c');
    gradient.addColorStop(0.6, '#6a6a6a');
    gradient.addColorStop(1, '#ffffff');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 8, 128);
  });
}

/** Dial face: a gold symbol on black enamel, drawn from the same outline as in the notebooks. */
export function symbolPattern(path: string): THREE.CanvasTexture {
  return createTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#0a0c0b';
    ctx.fillRect(0, 0, 256, 256);
    // The outline is drawn in a 100 × 100 square, which must fit inside the round face.
    ctx.translate(128, 128);
    ctx.scale(1.9, 1.9);
    ctx.translate(-50, -50);
    ctx.fillStyle = '#f0c983';
    ctx.fill(new Path2D(path), 'evenodd');
  });
}
