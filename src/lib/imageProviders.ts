import fs from 'fs';
import path from 'path';
import type { VisualAspectRatio } from './visualGenerator.ts';

export type ImageProviderId =
  | 'procedural'
  | 'pollinations'
  | 'cloudflare'
  | 'huggingface'
  | 'sd';

export interface AiImageGenerationInput {
  prompt: string;
  aspectRatio: VisualAspectRatio;
  seed?: number;
  provider: Exclude<ImageProviderId, 'procedural'>;
  model?: string;
  apiKey?: string;
  accountId?: string;
}

export interface AiImageGenerationResult {
  buffer: Buffer;
  extension: 'jpg' | 'png' | 'webp';
  seedUsed: number;
  width: number;
  height: number;
  engine: string;
  source: 'generated-ai' | 'generated-sd';
}

const AI_DIMENSIONS: Record<VisualAspectRatio, { width: number; height: number }> = {
  '16:9': { width: 1280, height: 720 },
  '4:3': { width: 1024, height: 768 },
  '1:1': { width: 1024, height: 1024 },
};

const SD_DIMENSIONS: Record<VisualAspectRatio, { width: number; height: number }> = {
  '16:9': { width: 1024, height: 576 },
  '4:3': { width: 896, height: 672 },
  '1:1': { width: 768, height: 768 },
};

function extensionFromContentType(contentType: string | null): 'jpg' | 'png' | 'webp' {
  const ct = (contentType || '').toLowerCase();
  if (ct.includes('png')) return 'png';
  if (ct.includes('webp')) return 'webp';
  return 'jpg';
}

function resolveSeed(seed?: number): number {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return Math.floor(Math.abs(seed));
  }
  return Math.floor(Math.random() * 999999) + 1;
}

async function generateWithPollinations(
  input: AiImageGenerationInput
): Promise<AiImageGenerationResult> {
  const { width, height } = AI_DIMENSIONS[input.aspectRatio] || AI_DIMENSIONS['16:9'];
  const seedUsed = resolveSeed(input.seed);
  const model = (input.model || 'flux').trim();
  const apiKey = (input.apiKey || process.env.POLLINATIONS_API_KEY || '').trim();

  const url =
    `https://gen.pollinations.ai/image/${encodeURIComponent(input.prompt)}` +
    `?width=${width}&height=${height}&seed=${seedUsed}&model=${encodeURIComponent(model)}&nologo=true`;

  const headers: Record<string, string> = {};
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const resp = await fetch(url, { headers });
  if (!resp.ok) {
    const bodyText = await resp.text().catch(() => '');
    if (resp.status === 401 || resp.status === 403) {
      throw new Error(
        'Pollinations.ai requires a free API key. Sign in at https://enter.pollinations.ai/keys (no credit card), copy your key, and paste it in the API Key field or set POLLINATIONS_API_KEY in .env.'
      );
    }
    throw new Error(`Pollinations.ai returned HTTP ${resp.status}${bodyText ? `: ${bodyText.slice(0, 180)}` : ''}`);
  }

  const contentType = resp.headers.get('content-type');
  if (contentType && !contentType.toLowerCase().startsWith('image/')) {
    throw new Error(`Pollinations.ai returned unexpected content-type "${contentType}".`);
  }

  const buffer = Buffer.from(await resp.arrayBuffer());
  return {
    buffer,
    extension: extensionFromContentType(contentType),
    seedUsed,
    width,
    height,
    engine: `Pollinations.ai (${model})`,
    source: 'generated-ai',
  };
}

async function generateWithCloudflare(
  input: AiImageGenerationInput
): Promise<AiImageGenerationResult> {
  const { width, height } = AI_DIMENSIONS[input.aspectRatio] || AI_DIMENSIONS['16:9'];
  const seedUsed = resolveSeed(input.seed);
  const accountId = (input.accountId || process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
  const apiToken = (input.apiKey || process.env.CLOUDFLARE_API_TOKEN || '').trim();

  if (!accountId || !apiToken) {
    throw new Error(
      'Cloudflare Workers AI requires both Account ID and API Token (10,000 free Neurons/day at https://dash.cloudflare.com). Enter them above or set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .env.'
    );
  }

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt: input.prompt,
      steps: 4,
      seed: seedUsed,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Cloudflare Workers AI returned HTTP ${resp.status}${errText ? `: ${errText.slice(0, 200)}` : ''}`);
  }

  const contentType = (resp.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('application/json')) {
    const json = (await resp.json()) as {
      success?: boolean;
      result?: { image?: string };
      errors?: { message?: string }[];
    };
    const b64 = json.result?.image;
    if (!b64) {
      const msg = json.errors?.[0]?.message || 'No image payload returned by Cloudflare Workers AI.';
      throw new Error(msg);
    }
    return {
      buffer: Buffer.from(b64, 'base64'),
      extension: 'jpg',
      seedUsed,
      width,
      height,
      engine: 'Cloudflare Workers AI (FLUX.1-schnell)',
      source: 'generated-ai',
    };
  }

  const buffer = Buffer.from(await resp.arrayBuffer());
  return {
    buffer,
    extension: extensionFromContentType(contentType),
    seedUsed,
    width,
    height,
    engine: 'Cloudflare Workers AI (FLUX.1-schnell)',
    source: 'generated-ai',
  };
}

async function generateWithHuggingFace(
  input: AiImageGenerationInput
): Promise<AiImageGenerationResult> {
  const { width, height } = AI_DIMENSIONS[input.aspectRatio] || AI_DIMENSIONS['16:9'];
  const seedUsed = resolveSeed(input.seed);
  const hfToken = (input.apiKey || process.env.HF_TOKEN || '').trim();

  if (!hfToken) {
    throw new Error(
      'Hugging Face Inference requires a free access token from https://huggingface.co/settings/tokens. Paste it in the API Key field or set HF_TOKEN in .env.'
    );
  }

  const model = (input.model || 'black-forest-labs/FLUX.1-schnell').trim();
  const resp = await fetch(`https://router.huggingface.co/hf-inference/models/${model}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${hfToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs: input.prompt,
      parameters: { width, height, seed: seedUsed },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Hugging Face returned HTTP ${resp.status}${errText ? `: ${errText.slice(0, 200)}` : ''}`);
  }

  const contentType = resp.headers.get('content-type');
  if (contentType && !contentType.toLowerCase().startsWith('image/')) {
    throw new Error(`Hugging Face returned unexpected content-type "${contentType}".`);
  }

  return {
    buffer: Buffer.from(await resp.arrayBuffer()),
    extension: extensionFromContentType(contentType),
    seedUsed,
    width,
    height,
    engine: `Hugging Face (${model})`,
    source: 'generated-ai',
  };
}

async function generateWithStableDiffusion(
  input: AiImageGenerationInput
): Promise<AiImageGenerationResult> {
  const sdApiUrl = process.env.SD_API_URL?.trim();
  if (!sdApiUrl) {
    throw new Error('SD_API_URL is not configured in .env.');
  }
  const dims = SD_DIMENSIONS[input.aspectRatio] || SD_DIMENSIONS['16:9'];
  const seedUsed = resolveSeed(input.seed);

  const sdResp = await fetch(`${sdApiUrl.replace(/\/$/, '')}/sdapi/v1/txt2img`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: input.prompt,
      negative_prompt: 'text, watermark, blurry, low quality',
      steps: 24,
      seed: input.seed ?? -1,
      ...dims,
    }),
  });
  if (!sdResp.ok) {
    throw new Error(`Configured Stable Diffusion endpoint returned HTTP ${sdResp.status}.`);
  }
  const sdJson = (await sdResp.json()) as { images?: string[] };
  const b64 = sdJson.images?.[0];
  if (!b64) {
    throw new Error('Stable Diffusion response contained no image data.');
  }
  return {
    buffer: Buffer.from(b64, 'base64'),
    extension: 'png',
    seedUsed,
    width: dims.width,
    height: dims.height,
    engine: 'Stable Diffusion Compatible API',
    source: 'generated-sd',
  };
}

export async function generateAiImage(
  input: AiImageGenerationInput
): Promise<AiImageGenerationResult> {
  switch (input.provider) {
    case 'pollinations':
      return generateWithPollinations(input);
    case 'cloudflare':
      return generateWithCloudflare(input);
    case 'huggingface':
      return generateWithHuggingFace(input);
    case 'sd':
      return generateWithStableDiffusion(input);
  }
}

export function saveGeneratedVisualAsset(
  visualsDir: string,
  id: string,
  result: AiImageGenerationResult,
  metaFields: Record<string, unknown>
) {
  const filename = `${id}.${result.extension}`;
  fs.writeFileSync(path.join(visualsDir, filename), result.buffer);
  const meta = {
    id,
    filename,
    ...metaFields,
    width: result.width,
    height: result.height,
    seedUsed: result.seedUsed,
    source: result.source,
    engine: result.engine,
  };
  fs.writeFileSync(path.join(visualsDir, `${id}.meta.json`), JSON.stringify(meta, null, 2));
  return { filename, meta };
}
