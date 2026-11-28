import { useCallback, useEffect, useState } from 'react';
import {
  Play,
  RefreshCw,
  Copy,
  Check,
  Download,
  Terminal,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  apiExecuteRawRequest,
  apiGetHealth,
  type BackendHealthResponse,
} from '../services/api';

interface ApiPreset {
  id: string;
  label: string;
  method: 'GET' | 'POST';
  path: string;
  body: string;
  summary: string;
}

const API_PRESETS: ApiPreset[] = [
  {
    id: 'health',
    label: 'GET /api/health',
    method: 'GET',
    path: '/api/health',
    body: '',
    summary: 'Verify live Express server uptime, dataset state, and available routes.',
  },
  {
    id: 'generate',
    label: 'POST /api/dataset/generate',
    method: 'POST',
    path: '/api/dataset/generate',
    body: JSON.stringify({ count: 50, seed: 2026 }, null, 2),
    summary: 'Generate 1–1,000 synthetic legal metadata records and persist them on the server.',
  },
  {
    id: 'summary',
    label: 'GET /api/dataset/summary',
    method: 'GET',
    path: '/api/dataset/summary',
    body: '',
    summary: 'Return dynamically computed statistics of the active persisted dataset.',
  },
  {
    id: 'record',
    label: 'GET /api/dataset/records/DOC-0001',
    method: 'GET',
    path: '/api/dataset/records/DOC-0001',
    body: '',
    summary: 'Retrieve a specific synthetic document by Document_ID with full scoring trace.',
  },
  {
    id: 'classify',
    label: 'POST /api/classify',
    method: 'POST',
    path: '/api/classify',
    body: JSON.stringify(
      { Document_Type: 'Contract', Case_Related: true, Privilege_Flag: false },
      null,
      2
    ),
    summary: 'Run deterministic rule-based relevance classification (+2/+1/-1, threshold >= 2).',
  },
  {
    id: 'tests',
    label: 'POST /api/tests/run',
    method: 'POST',
    path: '/api/tests/run',
    body: '{}',
    summary: 'Execute all 12 Chapter-14 validation test cases live on the backend.',
  },
  {
    id: 'visual-gen',
    label: 'POST /api/visuals/generate',
    method: 'POST',
    path: '/api/visuals/generate',
    body: JSON.stringify(
      {
        prompt: 'Legal discovery neural lattice',
        theme: 'neural-network',
        aspectRatio: '16:9',
        palette: 'cobalt-violet',
        density: 7,
        seed: 42,
      },
      null,
      2
    ),
    summary: 'Generate and persist an original high-resolution legal-tech visual on the server.',
  },
  {
    id: 'visual-gallery',
    label: 'GET /api/visuals/gallery',
    method: 'GET',
    path: '/api/visuals/gallery',
    body: '',
    summary: 'List all platform visuals and user-generated assets persisted on the backend.',
  },
];

interface ApiConsolePageProps {
  onDatasetMutated: () => void;
}

export function ApiConsolePage({ onDatasetMutated }: ApiConsolePageProps) {
  const [health, setHealth] = useState<BackendHealthResponse | null>(null);
  const [healthLatency, setHealthLatency] = useState<number | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [loadingHealth, setLoadingHealth] = useState(false);

  const [selectedPreset, setSelectedPreset] = useState<ApiPreset>(API_PRESETS[0]);
  const [method, setMethod] = useState<'GET' | 'POST'>(API_PRESETS[0].method);
  const [path, setPath] = useState<string>(API_PRESETS[0].path);
  const [bodyText, setBodyText] = useState<string>(API_PRESETS[0].body);

  const [sending, setSending] = useState(false);
  const [response, setResponse] = useState<{
    status: number;
    ok: boolean;
    latencyMs: number;
    contentType: string;
    body: string;
  } | null>(null);
  const [reqError, setReqError] = useState<string | null>(null);
  const [snippetTab, setSnippetTab] = useState<'curl' | 'python'>('curl');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const refreshHealth = useCallback(async () => {
    setLoadingHealth(true);
    setHealthError(null);
    try {
      const res = await apiGetHealth();
      setHealth(res.data);
      setHealthLatency(res.latencyMs);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : 'Backend unreachable.');
    } finally {
      setLoadingHealth(false);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const choosePreset = (preset: ApiPreset) => {
    setSelectedPreset(preset);
    setMethod(preset.method);
    setPath(preset.path);
    setBodyText(preset.body);
    setReqError(null);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError(null);

    if (!path.startsWith('/api/')) {
      setReqError('Endpoint path must begin with /api/ for security.');
      return;
    }

    if (method === 'POST' && bodyText.trim()) {
      try {
        JSON.parse(bodyText);
      } catch {
        setReqError('Request body must be valid JSON.');
        return;
      }
    }

    setSending(true);
    try {
      const result = await apiExecuteRawRequest({
        method,
        path,
        bodyText: method === 'POST' ? bodyText : undefined,
      });
      setResponse(result);
      if (path.startsWith('/api/dataset/generate') && result.ok) {
        onDatasetMutated();
      }
      refreshHealth();
    } catch (err) {
      setReqError(err instanceof Error ? err.message : 'Request execution failed.');
    } finally {
      setSending(false);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const curlSnippet =
    method === 'GET'
      ? `curl -s "${origin}${path}" | jq .`
      : `curl -s -X POST "${origin}${path}" \\\n  -H "Content-Type: application/json" \\\n  -d '${bodyText.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim()}'`;

  const pythonSnippet =
    method === 'GET'
      ? `import requests\n\nresp = requests.get("${origin}${path}")\nprint(resp.status_code, resp.json())`
      : `import requests\n\npayload = ${bodyText || '{}'}\nresp = requests.post("${origin}${path}", json=payload)\nprint(resp.status_code, resp.json())`;

  const activeSnippet = snippetTab === 'curl' ? curlSnippet : pythonSnippet;

  const copySnippet = () => {
    navigator.clipboard?.writeText(activeSnippet);
    setCopiedSnippet(true);
    window.setTimeout(() => setCopiedSnippet(false), 1500);
  };

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-[1440px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <p className="text-xs text-blue-400 font-medium">
            Live Interactive REST API Console · Express Runtime + Deployable Flask Parity
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
            Backend API Console &amp; Live Endpoint Tester
          </h1>
          <p className="mt-2 text-sm text-slate-400 max-w-3xl">
            Invoke every live backend endpoint directly, inspect real HTTP status codes and JSON
            payloads, download persisted server datasets, and copy ready-to-run cURL or Python
            client snippets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/api/dataset/download/csv"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-[#131B2B] hover:bg-[#1C2840] border border-slate-700/80 rounded-lg whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>GET Active CSV</span>
          </a>
          <a
            href="/api/dataset/download/json"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-[#131B2B] hover:bg-[#1C2840] border border-slate-700/80 rounded-lg whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>GET Active JSON</span>
          </a>
        </div>
      </div>

      {/* Live Measured Backend Health Summary */}
      <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {healthError ? (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="text-sm font-semibold text-white">
              {healthError
                ? 'Backend API Check Failed'
                : health
                ? `Backend API Operational (${health.service})`
                : 'Checking Backend API...'}
            </p>
            {health ? (
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
                <span>HTTP 200</span>
                <span>·</span>
                <span>Measured ping: {healthLatency} ms</span>
                <span>·</span>
                <span>Active dataset: {health.activeDatasetCount} records (Seed {health.activeSeed})</span>
                <span>·</span>
                <span>Uptime: {health.uptimeSeconds}s</span>
                <span>·</span>
                <span>Routes: {health.endpoints.length}</span>
              </div>
            ) : (
              healthError && <p className="text-xs text-rose-300 mt-1">{healthError}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={refreshHealth}
          disabled={loadingHealth}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#151E30] hover:bg-[#1C2840] border border-slate-700/80 rounded-lg cursor-pointer self-start lg:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingHealth ? 'animate-spin' : ''}`} />
          <span>Ping /api/health</span>
        </button>
      </div>

      {/* Interactive Endpoint Explorer */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Endpoint Preset List */}
        <div className="lg:col-span-4 space-y-2">
          <p className="text-xs font-semibold text-slate-400 px-1 mb-2">Live API Endpoints</p>
          {API_PRESETS.map((preset) => {
            const isActive = selectedPreset.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => choosePreset(preset)}
                className={`w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-600/18 border-blue-500 text-white'
                    : 'bg-[#0E1420] border-slate-800/80 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span
                    className={`font-semibold ${
                      preset.method === 'GET' ? 'text-emerald-400' : 'text-blue-400'
                    }`}
                  >
                    {preset.method}
                  </span>
                  <span className="truncate">{preset.path}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 leading-snug">{preset.summary}</p>
              </button>
            );
          })}
        </div>

        {/* Right: Request Builder + Live Response + Snippets */}
        <div className="lg:col-span-8 space-y-6">
          <form
            onSubmit={handleSend}
            className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-4"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as 'GET' | 'POST')}
                aria-label="HTTP method"
                className="px-3.5 py-2.5 text-xs font-mono font-semibold bg-[#080B12] border border-slate-700/80 rounded-lg text-blue-300 focus:outline-none focus:border-blue-500 sm:w-28"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
              </select>

              <input
                type="text"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                aria-label="Endpoint path"
                className="flex-1 px-3.5 py-2.5 text-xs font-mono bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />

              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{sending ? 'Sending...' : 'Send Live Request'}</span>
              </button>
            </div>

            {method === 'POST' && (
              <div>
                <label htmlFor="api-body" className="block text-xs text-slate-400 mb-1.5">
                  JSON Request Body
                </label>
                <textarea
                  id="api-body"
                  rows={6}
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  className="w-full p-3.5 text-xs font-mono bg-[#080B12] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            )}

            {reqError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {reqError}
              </div>
            )}
          </form>

          {/* Live Response Output */}
          <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-blue-400" />
                <span className="font-semibold text-white">Live HTTP Response</span>
              </div>
              {response && (
                <div className="flex items-center gap-3 font-mono tabular-nums">
                  <span
                    className={
                      response.ok ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'
                    }
                  >
                    Status {response.status}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-300">{response.latencyMs} ms</span>
                </div>
              )}
            </div>
            <pre className="p-5 bg-[#080B12] text-xs font-mono text-slate-200 overflow-x-auto max-h-[360px] leading-relaxed">
              {response
                ? response.body
                : '// Click "Send Live Request" to inspect the real HTTP response from the backend server.'}
            </pre>
          </div>

          {/* Client Code Snippets */}
          <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-800/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSnippetTab('curl')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    snippetTab === 'curl'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  cURL
                </button>
                <button
                  type="button"
                  onClick={() => setSnippetTab('python')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    snippetTab === 'python'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Python requests
                </button>
              </div>
              <button
                type="button"
                onClick={copySnippet}
                className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                {copiedSnippet ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-[#080B12] text-xs font-mono text-blue-200 overflow-x-auto leading-relaxed">
              {activeSnippet}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
