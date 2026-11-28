import { createSeededRng } from './legalEngine.ts';

export type VisualTheme =
  | 'neural-network'
  | 'legal-documents'
  | 'data-intelligence'
  | 'document-pipeline'
  | 'abstract-backdrop';

export type VisualAspectRatio = '16:9' | '4:3' | '1:1';

export type VisualPalette = 'cobalt-violet' | 'obsidian-cyan' | 'indigo-emerald' | 'slate-amber';

export interface GenerateVisualParams {
  prompt: string;
  theme: VisualTheme;
  aspectRatio: VisualAspectRatio;
  palette: VisualPalette;
  density: number; // 1 to 10
  seed?: number;
}

const DIMENSIONS: Record<VisualAspectRatio, { w: number; h: number }> = {
  '16:9': { w: 1280, h: 720 },
  '4:3': { w: 1200, h: 900 },
  '1:1': { w: 1024, h: 1024 },
};

const PALETTES: Record<
  VisualPalette,
  { bg1: string; bg2: string; primary: string; secondary: string; highlight: string; grid: string }
> = {
  'cobalt-violet': {
    bg1: '#060A14',
    bg2: '#0F172A',
    primary: '#3B82F6',
    secondary: '#7C3AED',
    highlight: '#93C5FD',
    grid: 'rgba(148,163,184,0.09)',
  },
  'obsidian-cyan': {
    bg1: '#050911',
    bg2: '#0B192C',
    primary: '#0EA5E9',
    secondary: '#2563EB',
    highlight: '#7DD3FC',
    grid: 'rgba(125,211,252,0.08)',
  },
  'indigo-emerald': {
    bg1: '#070C14',
    bg2: '#0E1C24',
    primary: '#6366F1',
    secondary: '#10B981',
    highlight: '#A5B4FC',
    grid: 'rgba(148,163,184,0.08)',
  },
  'slate-amber': {
    bg1: '#090B12',
    bg2: '#171824',
    primary: '#3B82F6',
    secondary: '#D97706',
    highlight: '#FCD34D',
    grid: 'rgba(203,213,225,0.08)',
  },
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hashPrompt(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function renderLegalTechSvg(params: GenerateVisualParams): {
  svg: string;
  width: number;
  height: number;
  seedUsed: number;
} {
  const { w, h } = DIMENSIONS[params.aspectRatio] || DIMENSIONS['16:9'];
  const pal = PALETTES[params.palette] || PALETTES['cobalt-violet'];
  const density = Math.max(1, Math.min(10, Math.round(params.density || 6)));
  const seedUsed =
    typeof params.seed === 'number' && Number.isFinite(params.seed)
      ? Math.floor(Math.abs(params.seed))
      : (hashPrompt(params.prompt || params.theme) + Math.floor(Math.random() * 9999)) % 999999;

  const rng = createSeededRng(seedUsed);
  const parts: string[] = [];

  // Subtle architectural grid background
  const step = 48;
  const gridLines: string[] = [];
  for (let x = step; x < w; x += step) {
    gridLines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="${pal.grid}" stroke-width="1"/>`);
  }
  for (let y = step; y < h; y += step) {
    gridLines.push(`<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${pal.grid}" stroke-width="1"/>`);
  }
  parts.push(`<g opacity="0.6">${gridLines.join('')}</g>`);

  if (params.theme === 'neural-network') {
    const layers = 4 + Math.floor(density / 3);
    const layerNodes: { x: number; y: number; r: number }[][] = [];
    const marginX = w * 0.14;
    const usableW = w - marginX * 2;

    for (let l = 0; l < layers; l++) {
      const count = 3 + Math.floor(rng() * (2 + Math.ceil(density / 2)));
      const x = marginX + (usableW * l) / Math.max(1, layers - 1);
      const nodes: { x: number; y: number; r: number }[] = [];
      for (let n = 0; n < count; n++) {
        const span = h * 0.68;
        const startY = (h - span) / 2;
        const y = startY + (span * (n + 0.5)) / count + (rng() - 0.5) * 34;
        nodes.push({ x, y, r: 4 + rng() * 5 });
      }
      layerNodes.push(nodes);
    }

    // Connections
    for (let l = 0; l < layerNodes.length - 1; l++) {
      for (const a of layerNodes[l]) {
        for (const b of layerNodes[l + 1]) {
          if (rng() < 0.58) {
            const strong = rng() < 0.22;
            const stroke = strong ? pal.primary : pal.secondary;
            const opacity = strong ? 0.55 : 0.2;
            const mx = (a.x + b.x) / 2;
            parts.push(
              `<path d="M ${a.x.toFixed(1)} ${a.y.toFixed(1)} C ${mx.toFixed(1)} ${a.y.toFixed(1)}, ${mx.toFixed(1)} ${b.y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${strong ? 1.8 : 1}"/>`
            );
          }
        }
      }
    }

    // Nodes
    for (const layer of layerNodes) {
      for (const node of layer) {
        parts.push(
          `<circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="${(node.r * 2.4).toFixed(1)}" fill="${pal.primary}" opacity="0.14"/>`
        );
        parts.push(
          `<circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="${node.r.toFixed(1)}" fill="${pal.bg2}" stroke="${pal.highlight}" stroke-width="1.6"/>`
        );
      }
    }
  } else if (params.theme === 'legal-documents') {
    const sheets = 5 + Math.floor(density * 0.8);
    const cx = w * 0.5;
    const cy = h * 0.5;

    for (let i = 0; i < sheets; i++) {
      const offset = (i - sheets / 2) * (Math.min(w, h) * 0.065);
      const sx = cx + offset * 1.15 - 110;
      const sy = cy + offset * 0.32 - 145;
      const sw = 220;
      const sh = 290;
      const isFocused = i === Math.floor(sheets / 2);

      parts.push(`<g transform="skewY(-12)">`);
      parts.push(
        `<rect x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" width="${sw}" height="${sh}" rx="10" fill="${pal.bg2}" fill-opacity="${isFocused ? '0.88' : '0.52'}" stroke="${isFocused ? pal.primary : pal.highlight}" stroke-opacity="${isFocused ? '0.85' : '0.28'}" stroke-width="${isFocused ? '2' : '1.1'}"/>`
      );
      // Structured metadata rows inside each glass folio
      const rowCount = 7;
      for (let r = 0; r < rowCount; r++) {
        const ry = sy + 36 + r * 30;
        const rw = 65 + rng() * 115;
        parts.push(
          `<rect x="${(sx + 22).toFixed(1)}" y="${ry.toFixed(1)}" width="${rw.toFixed(1)}" height="6" rx="3" fill="${r === 0 ? pal.primary : pal.highlight}" opacity="${r === 0 ? '0.7' : '0.22'}"/>`
        );
      }
      parts.push(`</g>`);
    }
  } else if (params.theme === 'data-intelligence') {
    const cx = w / 2;
    const cy = h / 2;
    const rings = 4 + Math.floor(density / 2);
    const maxR = Math.min(w, h) * 0.36;

    // Concentric diamond & hexagonal glass frames
    for (let i = 1; i <= rings; i++) {
      const r = (maxR * i) / rings;
      const pts = [
        `${cx},${cy - r}`,
        `${cx + r * 1.25},${cy}`,
        `${cx},${cy + r}`,
        `${cx - r * 1.25},${cy}`,
      ].join(' ');
      parts.push(
        `<polygon points="${pts}" fill="${i === 2 ? pal.primary : 'none'}" fill-opacity="0.06" stroke="${i % 2 === 0 ? pal.primary : pal.secondary}" stroke-opacity="${(0.18 + (i / rings) * 0.45).toFixed(2)}" stroke-width="1.4"/>`
      );
    }

    // Parallel refracted optical streams
    const beams = 6 + density * 2;
    for (let b = 0; b < beams; b++) {
      const y = cy - maxR * 0.65 + (maxR * 1.3 * b) / Math.max(1, beams - 1);
      const bend = (rng() - 0.5) * 40;
      const color = b % 2 === 0 ? pal.primary : pal.secondary;
      parts.push(
        `<path d="M 0 ${y.toFixed(1)} L ${(cx - 120).toFixed(1)} ${y.toFixed(1)} L ${(cx + 120).toFixed(1)} ${(y + bend).toFixed(1)} L ${w} ${(y + bend).toFixed(1)}" fill="none" stroke="${color}" stroke-opacity="0.48" stroke-width="${b % 3 === 0 ? 2 : 1.1}"/>`
      );
    }
  } else if (params.theme === 'document-pipeline') {
    const stages = 4;
    const plateXs = [w * 0.25, w * 0.42, w * 0.59, w * 0.76];

    // Unstructured particles on the left
    const particleCount = 60 + density * 14;
    for (let p = 0; p < particleCount; p++) {
      const px = 30 + rng() * (plateXs[0] - 55);
      const py = h * 0.16 + rng() * (h * 0.68);
      const r = 1.2 + rng() * 2.4;
      parts.push(
        `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r.toFixed(1)}" fill="${pal.highlight}" opacity="${(0.2 + rng() * 0.55).toFixed(2)}"/>`
      );
    }

    // Converging ordered beams across the 4 plates to the right
    const streams = 8 + density;
    for (let s = 0; s < streams; s++) {
      const y0 = h * 0.18 + rng() * (h * 0.64);
      const yTarget = h * 0.2 + (h * 0.6 * s) / Math.max(1, streams - 1);
      const y1 = y0 * 0.65 + yTarget * 0.35;
      const y2 = y0 * 0.25 + yTarget * 0.75;
      const color = s % 2 === 0 ? pal.primary : pal.secondary;
      parts.push(
        `<path d="M ${plateXs[0]} ${y0.toFixed(1)} L ${plateXs[1]} ${y1.toFixed(1)} L ${plateXs[2]} ${y2.toFixed(1)} L ${plateXs[3]} ${yTarget.toFixed(1)} L ${w} ${yTarget.toFixed(1)}" fill="none" stroke="${color}" stroke-opacity="0.55" stroke-width="1.5"/>`
      );
    }

    // Four vertical glass filter plates
    for (let i = 0; i < stages; i++) {
      const x = plateXs[i];
      parts.push(
        `<rect x="${(x - 8).toFixed(1)}" y="${(h * 0.12).toFixed(1)}" width="16" height="${(h * 0.76).toFixed(1)}" rx="4" fill="${pal.bg2}" fill-opacity="0.72" stroke="${i === stages - 1 ? pal.primary : pal.highlight}" stroke-opacity="0.6" stroke-width="1.5"/>`
      );
    }
  } else {
    // abstract-backdrop
    const count = 10 + density * 2;
    for (let i = 0; i < count; i++) {
      const x1 = rng() * w;
      const y1 = rng() * h;
      const rw = 120 + rng() * 340;
      const rh = 120 + rng() * 260;
      const rot = (rng() - 0.5) * 45;
      const stroke = i % 2 === 0 ? pal.primary : pal.secondary;
      parts.push(
        `<rect x="${x1.toFixed(1)}" y="${y1.toFixed(1)}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" rx="12" transform="rotate(${rot.toFixed(1)} ${(x1 + rw / 2).toFixed(1)} ${(y1 + rh / 2).toFixed(1)})" fill="${stroke}" fill-opacity="0.04" stroke="${stroke}" stroke-opacity="0.28" stroke-width="1.2"/>`
      );
    }
  }

  const safeTitle = escapeXml((params.prompt || params.theme).slice(0, 72));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${pal.bg1}" />
      <stop offset="100%" stop-color="${pal.bg2}" />
    </linearGradient>
    <radialGradient id="glow1" cx="30%" cy="30%" r="60%">
      <stop offset="0%" stop-color="${pal.primary}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${pal.bg1}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glow2" cx="75%" cy="72%" r="55%">
      <stop offset="0%" stop-color="${pal.secondary}" stop-opacity="0.20" />
      <stop offset="100%" stop-color="${pal.bg1}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <title>${safeTitle}</title>
  <rect width="${w}" height="${h}" fill="url(#bgGrad)" />
  <rect width="${w}" height="${h}" fill="url(#glow1)" />
  <rect width="${w}" height="${h}" fill="url(#glow2)" />
  ${parts.join('\n  ')}
</svg>`;

  return { svg, width: w, height: h, seedUsed };
}
