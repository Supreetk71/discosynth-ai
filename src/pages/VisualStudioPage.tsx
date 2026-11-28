import { useCallback, useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Download,
  Shuffle,
  Trash2,
  Sparkles,
  Info,
  RefreshCw,
  KeyRound,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import {
  apiDeleteVisual,
  apiFetchVisualGallery,
  apiGenerateVisual,
  apiGetHealth,
  type BackendHealthResponse,
  type GenerateVisualResponse,
  type VisualGalleryItem,
} from '../services/api';
import type {
  VisualAspectRatio,
  VisualPalette,
  VisualTheme,
} from '../lib/visualGenerator';
import type { ImageProviderId } from '../lib/imageProviders';
import { ResilientImage } from '../components/ResilientImage';

interface VisualStudioPageProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const PROMPT_PRESETS: {
  label: string;
  theme: VisualTheme;
  palette: VisualPalette;
  ratio: VisualAspectRatio;
  prompt: string;
}[] = [
  {
    label: 'Abstract AI Neural Network',
    theme: 'neural-network',
    palette: 'cobalt-violet',
    ratio: '16:9',
    prompt: 'Layered legal intelligence neural graph mapping document metadata streams across dark obsidian planes',
  },
  {
    label: 'Digital Legal Documents',
    theme: 'legal-documents',
    palette: 'obsidian-cyan',
    ratio: '4:3',
    prompt: 'Structured smoked-glass legal contract folios aligned on an isometric e-discovery metadata grid',
  },
  {
    label: 'Data Intelligence Lattice',
    theme: 'data-intelligence',
    palette: 'indigo-emerald',
    ratio: '4:3',
    prompt: 'Refracted optical data prism sorting unstructured legal signals into structured classification paths',
  },
  {
    label: 'Document Processing Pipeline',
    theme: 'document-pipeline',
    palette: 'cobalt-violet',
    ratio: '16:9',
    prompt: 'Four-stage sequential document filter transforming scattered metadata points into ordered legal records',
  },
  {
    label: 'Abstract Legal-Tech Backdrop',
    theme: 'abstract-backdrop',
    palette: 'slate-amber',
    ratio: '1:1',
    prompt: 'Minimalist architectural dark charcoal and blue geometric planes for academic presentation slides',
  },
];

const THEME_OPTIONS: { value: VisualTheme; label: string }[] = [
  { value: 'neural-network', label: 'Abstract AI Neural Network' },
  { value: 'legal-documents', label: 'Digital Legal Document Folios' },
  { value: 'data-intelligence', label: 'Data Intelligence Lattice' },
  { value: 'document-pipeline', label: 'Document-Processing Pipeline' },
  { value: 'abstract-backdrop', label: 'Abstract Legal-Tech Backdrop' },
];

const PALETTE_OPTIONS: { value: VisualPalette; label: string }[] = [
  { value: 'cobalt-violet', label: 'Cobalt & Violet' },
  { value: 'obsidian-cyan', label: 'Obsidian & Cyan' },
  { value: 'indigo-emerald', label: 'Indigo & Emerald' },
  { value: 'slate-amber', label: 'Slate & Amber' },
];

const PROVIDER_OPTIONS: {
  id: ImageProviderId;
  label: string;
  badge: string;
  signupUrl?: string;
  keyHint?: string;
  envVar?: string;
}[] = [
  {
    id: 'pollinations',
    label: 'AI Image — Pollinations.ai (FLUX / Z-Image)',
    badge: 'Free Key · No Card',
    signupUrl: 'https://enter.pollinations.ai/keys',
    keyHint: 'Sign in with GitHub/Google at enter.pollinations.ai/keys, create a free key (sk_...), and paste it below or set POLLINATIONS_API_KEY in .env.',
    envVar: 'POLLINATIONS_API_KEY',
  },
  {
    id: 'cloudflare',
    label: 'AI Image — Cloudflare Workers AI (FLUX.1-schnell)',
    badge: '10k Free Neurons/day',
    signupUrl: 'https://dash.cloudflare.com',
    keyHint: 'Free forever (no card, ~30-40 images/day). Copy your Account ID + create a Workers AI API Token in Cloudflare Dashboard, or set CLOUDFLARE_ACCOUNT_ID & CLOUDFLARE_API_TOKEN in .env.',
    envVar: 'CLOUDFLARE_API_TOKEN',
  },
  {
    id: 'huggingface',
    label: 'AI Image — Hugging Face (FLUX.1-schnell)',
    badge: 'Free HF Token',
    signupUrl: 'https://huggingface.co/settings/tokens',
    keyHint: 'Create a free Read/Inference token at huggingface.co/settings/tokens and paste it below or set HF_TOKEN in .env.',
    envVar: 'HF_TOKEN',
  },
  {
    id: 'procedural',
    label: 'Built-in Procedural SVG Engine',
    badge: 'Offline · Zero Key',
  },
];

const POLLINATIONS_MODELS = [
  { value: 'flux', label: 'FLUX (High Quality)' },
  { value: 'zimage', label: 'Z-Image (Fast)' },
  { value: 'turbo', label: 'Turbo (Ultra Fast)' },
];

export function VisualStudioPage({ onNotify }: VisualStudioPageProps) {
  const [provider, setProvider] = useState<ImageProviderId>('pollinations');
  const [aiModel, setAiModel] = useState<string>('flux');
  const [apiKeyInput, setApiKeyInput] = useState<string>('');
  const [accountIdInput, setAccountIdInput] = useState<string>('');
  const [envStatus, setEnvStatus] = useState<BackendHealthResponse['imageProviders']>();

  const [prompt, setPrompt] = useState(PROMPT_PRESETS[0].prompt);
  const [theme, setTheme] = useState<VisualTheme>('neural-network');
  const [aspectRatio, setAspectRatio] = useState<VisualAspectRatio>('16:9');
  const [palette, setPalette] = useState<VisualPalette>('cobalt-violet');
  const [density, setDensity] = useState<number>(7);
  const [seedInput, setSeedInput] = useState<string>('2026');

  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestGenerated, setLatestGenerated] = useState<GenerateVisualResponse | null>(null);
  const [gallery, setGallery] = useState<VisualGalleryItem[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(true);
  const [activePreview, setActivePreview] = useState<VisualGalleryItem | null>(null);

  const loadGallery = useCallback(async () => {
    setLoadingGallery(true);
    try {
      const [items, healthRes] = await Promise.all([
        apiFetchVisualGallery(),
        apiGetHealth().catch(() => null),
      ]);
      setGallery(items);
      if (healthRes?.data?.imageProviders) {
        setEnvStatus(healthRes.data.imageProviders);
      }
      if (items.length > 0) {
        setActivePreview((prev) => prev ?? items[0]);
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not load visual gallery.');
    } finally {
      setLoadingGallery(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (prompt.trim().length < 3) {
      setError('Enter a descriptive prompt of at least 3 characters.');
      return;
    }

    const parsedSeed = seedInput.trim() === '' ? undefined : Number(seedInput);
    if (parsedSeed !== undefined && (!Number.isFinite(parsedSeed) || Number.isNaN(parsedSeed))) {
      setError('Seed must be a valid integer.');
      return;
    }

    setIsGenerating(true);
    try {
      const res = await apiGenerateVisual({
        prompt: prompt.trim(),
        theme,
        aspectRatio,
        palette,
        density,
        seed: parsedSeed,
        provider,
        model: provider === 'pollinations' ? aiModel : undefined,
        apiKey: provider !== 'procedural' && apiKeyInput.trim() ? apiKeyInput.trim() : undefined,
        accountId: provider === 'cloudflare' && accountIdInput.trim() ? accountIdInput.trim() : undefined,
      });
      setLatestGenerated(res);
      const newItem: VisualGalleryItem = {
        id: res.id,
        filename: res.filename,
        title: res.prompt,
        theme: res.theme,
        aspectRatio: res.aspectRatio,
        source: res.source,
        url: res.url,
        createdAt: res.createdAt,
        seed: res.seedUsed,
        deletable: true,
      };
      setActivePreview(newItem);
      setGallery((prev) => [newItem, ...prev.filter((i) => i.filename !== newItem.filename)]);
      onNotify('success', `Generated visual asset "${res.filename}" (Seed ${res.seedUsed}).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Visual generation failed.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPng = async (item: VisualGalleryItem) => {
    try {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image could not be loaded for PNG export.'));
        img.src = item.url;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 1280;
      canvas.height = img.naturalHeight || 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable.');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = item.filename.replace(/\.(svg|jpg|jpeg)$/i, '') + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      onNotify('success', `Downloaded PNG (${canvas.width}×${canvas.height}).`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'PNG download failed.');
    }
  };

  const handleDownloadOriginal = (item: VisualGalleryItem) => {
    const a = document.createElement('a');
    a.href = item.url;
    a.download = item.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onNotify('success', `Downloaded ${item.filename}.`);
  };

  const handleDelete = async (item: VisualGalleryItem) => {
    try {
      await apiDeleteVisual(item.filename);
      setGallery((prev) => {
        const next = prev.filter((g) => g.filename !== item.filename);
        if (activePreview?.filename === item.filename) {
          setActivePreview(next[0] || null);
        }
        return next;
      });
      onNotify('success', `Removed ${item.filename} from gallery.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-[1440px] mx-auto">
      <div className="pb-6 border-b border-slate-800/80">
        <p className="text-xs text-blue-400 font-medium">
          Server-Side Visual Asset Generator · POST /api/visuals/generate
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
          Visual Asset Studio
        </h1>
        <p className="mt-2 text-sm text-slate-400 max-w-3xl">
          Generate custom high-resolution legal-tech visuals directly on the backend for
          presentations, hero backdrops, and project documentation, and export them as crisp PNG or
          SVG files.
        </p>
      </div>

      {/* Transparency Note */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-500/8 border border-blue-500/25 text-xs text-blue-100/90">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-blue-300">Visual Generation Engines:</strong> Supports real AI
          text-to-image generation via free providers (Pollinations.ai, Cloudflare Workers AI, or
          Hugging Face) as well as the built-in offline Procedural SVG Engine. Outputs are persisted
          in <code className="font-mono">data/generated/visuals/</code>. Generated visuals are
          strictly decorative and never represent actual dataset charts or architecture diagrams.
        </p>
      </div>

      {/* Generator Form + Live Preview */}
      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-5"
        >
          <div>
            <h2 className="text-sm font-semibold text-white">Visual Specification</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose an AI image generator (with a free API key) or the offline procedural engine.
            </p>
          </div>

          {/* Engine / Provider Selector */}
          {(() => {
            const activeMeta = PROVIDER_OPTIONS.find((p) => p.id === provider) || PROVIDER_OPTIONS[0];
            const envConfigured =
              (provider === 'pollinations' && envStatus?.pollinationsConfigured) ||
              (provider === 'cloudflare' && envStatus?.cloudflareConfigured) ||
              (provider === 'huggingface' && envStatus?.huggingFaceConfigured);

            return (
              <div className="space-y-3 p-3.5 rounded-lg bg-[#080B12] border border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="vis-provider" className="text-xs font-medium text-slate-300">
                    Generation Engine
                  </label>
                  <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-500/15 text-blue-300 border border-blue-500/25">
                    {activeMeta.badge}
                  </span>
                </div>
                <select
                  id="vis-provider"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as ImageProviderId)}
                  className="w-full px-3 py-2 text-xs bg-[#0E1420] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  {PROVIDER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {provider === 'pollinations' && (
                  <div>
                    <label htmlFor="vis-model" className="block text-[11px] font-medium text-slate-400 mb-1">
                      AI Model
                    </label>
                    <select
                      id="vis-model"
                      value={aiModel}
                      onChange={(e) => setAiModel(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-[#0E1420] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    >
                      {POLLINATIONS_MODELS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {provider !== 'procedural' && (
                  <div className="space-y-2 pt-1 border-t border-slate-800/80">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-300 font-medium">
                        <KeyRound className="w-3 h-3 text-blue-400" />
                        <span>
                          {provider === 'cloudflare' ? 'Cloudflare Credentials' : 'Free API Key'}
                        </span>
                      </span>
                      {envConfigured && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Loaded from .env</span>
                        </span>
                      )}
                    </div>

                    {provider === 'cloudflare' && (
                      <input
                        type="text"
                        value={accountIdInput}
                        onChange={(e) => setAccountIdInput(e.target.value)}
                        placeholder={
                          envConfigured
                            ? 'Account ID loaded from .env (or override here)'
                            : 'Cloudflare Account ID'
                        }
                        className="w-full px-3 py-1.5 text-xs font-mono bg-[#0E1420] border border-slate-700/80 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                      />
                    )}

                    <input
                      type="password"
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder={
                        envConfigured
                          ? `Using ${activeMeta.envVar} from .env (or paste override)`
                          : `Paste your free ${activeMeta.envVar || 'API key'} here`
                      }
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#0E1420] border border-slate-700/80 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                    />

                    {activeMeta.keyHint && (
                      <div className="text-[11px] text-slate-400 leading-relaxed space-y-1">
                        <p>{activeMeta.keyHint}</p>
                        {activeMeta.signupUrl && (
                          <a
                            href={activeMeta.signupUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-medium"
                          >
                            <span>Get free key</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Quick Legal-Tech Presets */}
          <div className="space-y-1.5">
            <span className="text-xs text-slate-400 block">Quick Legal-Tech Presets</span>
            <div className="flex flex-wrap gap-1.5">
              {PROMPT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setPrompt(preset.prompt);
                    setTheme(preset.theme);
                    setPalette(preset.palette);
                    setAspectRatio(preset.ratio);
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-[#080B12] hover:bg-[#162033] border border-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="vis-prompt" className="block text-xs font-medium text-slate-300 mb-1.5">
              Visual Prompt / Description
            </label>
            <textarea
              id="vis-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the abstract legal-tech visual..."
              className="w-full px-3.5 py-2.5 text-xs bg-[#080B12] border border-slate-700/80 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          {provider === 'procedural' && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="vis-theme" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Composition Theme
                  </label>
                  <select
                    id="vis-theme"
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as VisualTheme)}
                    className="w-full px-3 py-2 text-xs bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  >
                    {THEME_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="vis-palette" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Color Palette
                  </label>
                  <select
                    id="vis-palette"
                    value={palette}
                    onChange={(e) => setPalette(e.target.value as VisualPalette)}
                    className="w-full px-3 py-2 text-xs bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  >
                    {PALETTE_OPTIONS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-slate-300 mb-1.5">Aspect Ratio</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['16:9', '4:3', '1:1'] as VisualAspectRatio[]).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`py-2 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                      aspectRatio === ratio
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-[#080B12] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="vis-seed" className="text-xs font-medium text-slate-300">
                  Seed
                </label>
                <button
                  type="button"
                  onClick={() => setSeedInput(String(Math.floor(Math.random() * 899999) + 100000))}
                  className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" />
                  <span>Random</span>
                </button>
              </div>
              <input
                id="vis-seed"
                type="number"
                value={seedInput}
                onChange={(e) => setSeedInput(e.target.value)}
                placeholder="Auto"
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {provider === 'procedural' && (
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="vis-density" className="font-medium text-slate-300">
                  Geometric Complexity
                </label>
                <span className="font-mono text-blue-400 tabular-nums">{density} / 10</span>
              </div>
              <input
                id="vis-density"
                type="range"
                min={1}
                max={10}
                value={density}
                onChange={(e) => setDensity(Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isGenerating}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isGenerating ? 'Generating Visual...' : 'Generate Visual Asset'}</span>
          </button>
        </form>

        {/* Live Visual Preview Canvas */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                {activePreview ? activePreview.title : 'Visual Asset Preview'}
              </h2>
              {activePreview && (
                <p className="text-xs text-slate-400 mt-0.5 font-mono">
                  {activePreview.filename} · {activePreview.aspectRatio}
                  {activePreview.seed !== undefined ? ` · Seed ${activePreview.seed}` : ''}
                </p>
              )}
            </div>
            {activePreview && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPng(activePreview)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadOriginal(activePreview)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#151E30] hover:bg-[#1C2840] border border-slate-700/80 rounded-lg cursor-pointer"
                >
                  <span>Original File</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-[320px] rounded-xl overflow-hidden bg-[#080B12] border border-slate-800/80 flex items-center justify-center p-2">
            {activePreview ? (
              <ResilientImage
                src={activePreview.url}
                alt={activePreview.title}
                fallbackTitle={activePreview.title}
                className="max-h-[420px] w-full object-contain rounded-lg"
              />
            ) : (
              <div className="text-center text-slate-500 text-xs">
                <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-60" />
                <p>Generate a visual or select an asset from the gallery below.</p>
              </div>
            )}
          </div>

          {latestGenerated && (
            <div className="pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>Engine: {latestGenerated.engine}</span>
              <span className="font-mono text-emerald-400">Saved to server gallery</span>
            </div>
          )}
        </div>
      </div>

      {/* Persisted Asset Gallery */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Platform &amp; Generated Asset Gallery ({gallery.length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Includes the 4 original platform visuals plus every custom visual persisted via{' '}
              <code className="font-mono">POST /api/visuals/generate</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={loadGallery}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-[#131B2B] hover:bg-[#1C2840] border border-slate-800 rounded-lg cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingGallery ? 'animate-spin' : ''}`} />
            <span>Refresh Gallery</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {gallery.map((item) => {
            const isSelected = activePreview?.filename === item.filename;
            return (
              <div
                key={item.id}
                className={`rounded-xl bg-[#0E1420] border overflow-hidden flex flex-col transition-colors ${
                  isSelected ? 'border-blue-500' : 'border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActivePreview(item)}
                  className="block w-full h-40 bg-[#080B12] overflow-hidden cursor-pointer"
                >
                  <ResilientImage
                    src={item.url}
                    alt={item.title}
                    fallbackTitle={item.title}
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-white line-clamp-2">{item.title}</p>
                    <p className="mt-1 text-[11px] text-slate-400 font-mono">
                      {item.source === 'builtin-ai'
                        ? 'Platform AI Asset'
                        : item.source === 'generated-ai'
                        ? 'AI Generated Image'
                        : item.source === 'generated-sd'
                        ? 'Stable Diffusion'
                        : 'Procedural SVG'}{' '}
                      · {item.aspectRatio}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/70">
                    <button
                      type="button"
                      onClick={() => handleDownloadPng(item)}
                      className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
                    >
                      Download PNG
                    </button>
                    {item.deletable && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label={`Delete ${item.filename}`}
                        className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
