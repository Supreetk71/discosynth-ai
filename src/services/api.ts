import type {
  ClassificationResult,
  DatasetAnalyticsSummary,
  DocumentCategory,
  LegalDocumentRecord,
  LiveTestCaseResult,
} from '../lib/legalEngine';
import type {
  VisualAspectRatio,
  VisualPalette,
  VisualTheme,
} from '../lib/visualGenerator';
import type { ImageProviderId } from '../lib/imageProviders';
import type { CustomDocumentInput } from '../lib/documentIntake';

export interface GenerateApiResponse {
  records: LegalDocumentRecord[];
  seedUsed: number;
  generatedAt: string;
  executionMs: number;
  analytics: DatasetAnalyticsSummary;
  runtime: string;
  persistedTo?: string;
  notice: string;
}

export interface ApiEndpointDoc {
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  description: string;
}

export interface BackendHealthResponse {
  status: string;
  service: string;
  runtime: string;
  startedAt: string;
  uptimeSeconds: number;
  activeDatasetCount: number;
  activeSeed: number;
  geminiInsightsConfigured: boolean;
  stableDiffusionConfigured: boolean;
  imageProviders?: {
    pollinationsConfigured: boolean;
    cloudflareConfigured: boolean;
    huggingFaceConfigured: boolean;
    stableDiffusionConfigured: boolean;
  };
  endpoints: ApiEndpointDoc[];
}

export interface VisualGalleryItem {
  id: string;
  filename: string;
  title: string;
  theme: string;
  aspectRatio: string;
  source: 'builtin-ai' | 'generated-procedural' | 'generated-ai' | 'generated-sd';
  url: string;
  createdAt: string;
  seed?: number;
  deletable: boolean;
}

export interface GenerateVisualResponse {
  id: string;
  filename: string;
  prompt: string;
  theme: VisualTheme;
  aspectRatio: VisualAspectRatio;
  palette: VisualPalette;
  density?: number;
  width?: number;
  height?: number;
  seedUsed: number;
  source: 'generated-procedural' | 'generated-ai' | 'generated-sd';
  createdAt: string;
  url: string;
  svgContent?: string;
  engine: string;
}

export interface BackendFileItem {
  path: string;
  name: string;
  content: string;
}

export interface LiveTestSuiteResponse {
  executedAt: string;
  total: number;
  passed: number;
  failed: number;
  results: LiveTestCaseResult[];
}

export interface InsightApiResponse {
  model: string;
  insight: string;
  generatedAt: string;
}

export async function apiGetHealth(): Promise<{ data: BackendHealthResponse; latencyMs: number }> {
  const start = performance.now();
  const res = await fetch('/api/health');
  const data = await res.json();
  const latencyMs = Number((performance.now() - start).toFixed(1));
  if (!res.ok) throw new Error(data.error || 'Health check failed.');
  return { data, latencyMs };
}

export async function apiGenerateDataset(
  count: number,
  seed?: number
): Promise<GenerateApiResponse> {
  const res = await fetch('/api/dataset/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ count, seed }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Dataset generation failed.');
  }
  return data;
}

export async function apiAddDocumentRecord(
  payload: CustomDocumentInput
): Promise<{
  added: LegalDocumentRecord;
  records: LegalDocumentRecord[];
  analytics: DatasetAnalyticsSummary;
  totalDocuments: number;
}> {
  const res = await fetch('/api/dataset/records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to add document record.');
  }
  return data;
}

export async function apiImportDocumentRecords(
  records: Partial<CustomDocumentInput>[],
  replace = false
): Promise<{
  importedCount: number;
  addedRecords: LegalDocumentRecord[];
  records: LegalDocumentRecord[];
  analytics: DatasetAnalyticsSummary;
  totalDocuments: number;
}> {
  const res = await fetch('/api/dataset/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ records, replace }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to import document records.');
  }
  return data;
}

export async function apiDeleteDocumentRecord(documentId: string): Promise<{
  deletedId: string;
  records: LegalDocumentRecord[];
  analytics: DatasetAnalyticsSummary;
  totalDocuments: number;
}> {
  const res = await fetch(`/api/dataset/records/${encodeURIComponent(documentId)}`, {
    method: 'DELETE',
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to delete document record.');
  }
  return data;
}

export async function apiClassifyDocument(payload: {
  Document_Type: DocumentCategory;
  Case_Related: boolean;
  Privilege_Flag: boolean;
}): Promise<ClassificationResult & { engineType: string }> {
  const res = await fetch('/api/classify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Classification request failed.');
  }
  return data;
}

export async function apiExportDataset(
  records: LegalDocumentRecord[],
  format: 'csv' | 'json'
): Promise<void> {
  const res = await fetch('/api/dataset/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ records, format }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Export failed.' }));
    throw new Error(err.error || 'Export failed.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download =
    format === 'csv'
      ? 'discosynth_synthetic_legal_metadata.csv'
      : 'discosynth_synthetic_legal_metadata.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function apiRunValidationSuite(): Promise<LiveTestSuiteResponse> {
  const res = await fetch('/api/tests/run', { method: 'POST' });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Validation suite execution failed.');
  }
  return data;
}

export async function apiFetchBackendFiles(): Promise<BackendFileItem[]> {
  const res = await fetch('/api/backend-files');
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Could not load backend source files.');
  }
  return data.files || [];
}

export async function apiGenerateInsights(
  analytics: DatasetAnalyticsSummary
): Promise<InsightApiResponse> {
  const res = await fetch('/api/insights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ analytics }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'AI insight generation failed.');
  }
  return data;
}

export async function apiFetchVisualGallery(): Promise<VisualGalleryItem[]> {
  const res = await fetch('/api/visuals/gallery');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not fetch visual gallery.');
  return data.items || [];
}

export async function apiGenerateVisual(payload: {
  prompt: string;
  theme: VisualTheme;
  aspectRatio: VisualAspectRatio;
  palette: VisualPalette;
  density: number;
  seed?: number;
  provider?: ImageProviderId;
  model?: string;
  apiKey?: string;
  accountId?: string;
  useStableDiffusion?: boolean;
}): Promise<GenerateVisualResponse> {
  const res = await fetch('/api/visuals/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Visual generation failed.');
  return data;
}

export async function apiDeleteVisual(filename: string): Promise<void> {
  const res = await fetch(`/api/visuals/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: 'Delete failed.' }));
    throw new Error(data.error || 'Delete failed.');
  }
}

export async function apiExecuteRawRequest(params: {
  method: 'GET' | 'POST';
  path: string;
  bodyText?: string;
}): Promise<{
  status: number;
  ok: boolean;
  latencyMs: number;
  contentType: string;
  body: string;
}> {
  const start = performance.now();
  const options: RequestInit = { method: params.method };
  if (params.method === 'POST') {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = params.bodyText || '{}';
  }
  const res = await fetch(params.path, options);
  const latencyMs = Number((performance.now() - start).toFixed(1));
  const contentType = res.headers.get('content-type') || 'text/plain';
  const rawText = await res.text();
  let formatted = rawText;
  if (contentType.includes('application/json')) {
    try {
      formatted = JSON.stringify(JSON.parse(rawText), null, 2);
    } catch {
      formatted = rawText;
    }
  }
  return {
    status: res.status,
    ok: res.ok,
    latencyMs,
    contentType,
    body: formatted,
  };
}
