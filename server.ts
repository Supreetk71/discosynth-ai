import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  classifyDocumentMetadata,
  computeDatasetAnalytics,
  DOCUMENT_CATEGORIES,
  executeLiveValidationSuite,
  generateSyntheticDataset,
  recordsToCsv,
  validateRecordCount,
  type DocumentCategory,
  type LegalDocumentRecord,
} from './src/lib/legalEngine.ts';
import {
  renderLegalTechSvg,
  type VisualAspectRatio,
  type VisualPalette,
  type VisualTheme,
} from './src/lib/visualGenerator.ts';
import {
  generateAiImage,
  saveGeneratedVisualAsset,
  type ImageProviderId,
} from './src/lib/imageProviders.ts';
import { normalizeCustomRecord } from './src/lib/documentIntake.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data', 'generated');
const VISUALS_DIR = path.resolve(DATA_DIR, 'visuals');
const BUILTIN_IMAGES_DIR = path.resolve(__dirname, 'src', 'assets', 'images');

fs.mkdirSync(VISUALS_DIR, { recursive: true });

const app = express();
app.use(express.json({ limit: '6mb' }));

const VALID_CATEGORIES = new Set<string>(DOCUMENT_CATEGORIES.map((c) => c.name));
const VALID_THEMES = new Set<VisualTheme>([
  'neural-network',
  'legal-documents',
  'data-intelligence',
  'document-pipeline',
  'abstract-backdrop',
]);
const VALID_RATIOS = new Set<VisualAspectRatio>(['16:9', '4:3', '1:1']);
const VALID_PALETTES = new Set<VisualPalette>([
  'cobalt-violet',
  'obsidian-cyan',
  'indigo-emerald',
  'slate-amber',
]);

// Server-side stateful active dataset initialized with deterministic seed 2026
let activeDataset = generateSyntheticDataset({ count: 250, seed: 2026 });
const serverStartedAt = new Date().toISOString();

function persistDatasetArtifacts(records: LegalDocumentRecord[]) {
  try {
    fs.writeFileSync(path.join(DATA_DIR, 'latest_dataset.csv'), recordsToCsv(records), 'utf-8');
    fs.writeFileSync(
      path.join(DATA_DIR, 'latest_dataset.json'),
      JSON.stringify(records, null, 2),
      'utf-8'
    );
  } catch {
    // Non-fatal if filesystem is read-only
  }
}

persistDatasetArtifacts(activeDataset.records);

// GET /api/health — Live backend health and endpoint directory
app.get('/api/health', (_req, res) => {
  return res.json({
    status: 'ok',
    service: 'discosynth-ai-api',
    runtime: 'express-typescript',
    startedAt: serverStartedAt,
    uptimeSeconds: Math.round(process.uptime()),
    activeDatasetCount: activeDataset.records.length,
    activeSeed: activeDataset.seedUsed,
    geminiInsightsConfigured: Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ),
    stableDiffusionConfigured: Boolean(process.env.SD_API_URL),
    imageProviders: {
      pollinationsConfigured: Boolean(process.env.POLLINATIONS_API_KEY?.trim()),
      cloudflareConfigured: Boolean(
        process.env.CLOUDFLARE_ACCOUNT_ID?.trim() && process.env.CLOUDFLARE_API_TOKEN?.trim()
      ),
      huggingFaceConfigured: Boolean(process.env.HF_TOKEN?.trim()),
      stableDiffusionConfigured: Boolean(process.env.SD_API_URL?.trim()),
    },
    endpoints: [
      { method: 'GET', path: '/api/health', description: 'Server status, uptime, and configuration flags' },
      { method: 'POST', path: '/api/dataset/generate', description: 'Generate 1–1,000 synthetic legal metadata records' },
      { method: 'GET', path: '/api/dataset/current', description: 'Retrieve currently persisted dataset and analytics' },
      { method: 'GET', path: '/api/dataset/summary', description: 'Compute live aggregate statistics of active dataset' },
      { method: 'GET', path: '/api/dataset/records/:id', description: 'Fetch single document metadata & scoring trace by ID' },
      { method: 'POST', path: '/api/dataset/records', description: 'Add a single custom document record into the active dataset' },
      { method: 'POST', path: '/api/dataset/import', description: 'Batch import uploaded CSV/JSON/document records into the active dataset' },
      { method: 'DELETE', path: '/api/dataset/records/:id', description: 'Remove a document record from the active dataset by ID' },
      { method: 'POST', path: '/api/classify', description: 'Deterministic rule-based relevance classification' },
      { method: 'POST', path: '/api/dataset/export', description: 'Export supplied records as RFC-4180 CSV or JSON' },
      { method: 'GET', path: '/api/dataset/download/:format', description: 'Download persisted server dataset as CSV or JSON' },
      { method: 'POST', path: '/api/tests/run', description: 'Run live 12-case validation suite' },
      { method: 'GET', path: '/api/visuals/gallery', description: 'List built-in and generated legal-tech visuals' },
      { method: 'POST', path: '/api/visuals/generate', description: 'Generate & persist original legal-tech visual assets' },
      { method: 'POST', path: '/api/insights', description: 'Server-side Gemini natural-language dataset summary' },
    ],
  });
});

// GET /api/dataset/current
app.get('/api/dataset/current', (_req, res) => {
  const analytics = computeDatasetAnalytics(activeDataset.records);
  return res.json({
    ...activeDataset,
    analytics,
    runtime: 'express-api',
    notice: 'Synthetic dataset generated strictly for academic demonstration. Does not represent genuine legal records.',
  });
});

// GET /api/dataset/summary
app.get('/api/dataset/summary', (_req, res) => {
  const analytics = computeDatasetAnalytics(activeDataset.records);
  return res.json({
    seedUsed: activeDataset.seedUsed,
    generatedAt: activeDataset.generatedAt,
    analytics,
  });
});

// GET /api/dataset/records/:id
app.get('/api/dataset/records/:id', (req, res) => {
  const lookupId = String(req.params.id || '').trim().toUpperCase();
  const record = activeDataset.records.find((r) => r.Document_ID.toUpperCase() === lookupId);
  if (!record) {
    return res.status(404).json({
      error: `Document "${lookupId}" was not found in the active ${activeDataset.records.length}-record dataset.`,
    });
  }
  const scoring = classifyDocumentMetadata({
    Document_Type: record.Document_Type,
    Case_Related: record.Case_Related,
    Privilege_Flag: record.Privilege_Flag,
  });
  return res.json({ record, scoring });
});

// POST /api/dataset/generate
app.post('/api/dataset/generate', (req, res) => {
  try {
    const rawCount = Number(req.body?.count);
    const validation = validateRecordCount(rawCount);
    if (!validation.valid || !validation.value) {
      return res.status(400).json({ error: validation.error });
    }

    const rawSeed = req.body?.seed;
    const seed =
      rawSeed !== undefined && rawSeed !== null && rawSeed !== ''
        ? Number(rawSeed)
        : undefined;

    if (seed !== undefined && (!Number.isFinite(seed) || Number.isNaN(seed))) {
      return res.status(400).json({ error: 'Seed must be a valid numeric integer.' });
    }

    const generated = generateSyntheticDataset({ count: validation.value, seed });
    activeDataset = generated;
    persistDatasetArtifacts(generated.records);
    const analytics = computeDatasetAnalytics(generated.records);

    return res.json({
      ...generated,
      analytics,
      runtime: 'express-api',
      persistedTo: 'data/generated/latest_dataset.csv',
      notice: 'Synthetic dataset generated strictly for academic demonstration. Does not represent genuine legal records.',
    });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to generate synthetic dataset.',
    });
  }
});

// POST /api/dataset/records — Add a custom document record to the active dataset
app.post('/api/dataset/records', (req, res) => {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: 'Valid document metadata object is required.' });
    }
    const existingIds = new Set(activeDataset.records.map((r) => r.Document_ID.toUpperCase()));
    const added = normalizeCustomRecord(payload as Record<string, unknown>, existingIds);

    activeDataset = {
      ...activeDataset,
      records: [added, ...activeDataset.records],
      generatedAt: new Date().toISOString(),
    };
    persistDatasetArtifacts(activeDataset.records);
    const analytics = computeDatasetAnalytics(activeDataset.records);

    return res.status(201).json({
      added,
      records: activeDataset.records,
      analytics,
      totalDocuments: activeDataset.records.length,
    });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to add document record.',
    });
  }
});

// POST /api/dataset/import — Batch import custom/uploaded document records into the active dataset
app.post('/api/dataset/import', (req, res) => {
  try {
    const rawRecords = req.body?.records;
    if (!Array.isArray(rawRecords) || rawRecords.length === 0) {
      return res.status(400).json({ error: 'Provide a non-empty "records" array to import.' });
    }
    if (rawRecords.length > 500) {
      return res.status(400).json({ error: 'Maximum 500 documents can be imported per batch.' });
    }

    const replace = Boolean(req.body?.replace);
    const baseRecords = replace ? [] : activeDataset.records;
    const existingIds = new Set(baseRecords.map((r) => r.Document_ID.toUpperCase()));

    const addedRecords = rawRecords.map((item) =>
      normalizeCustomRecord((item && typeof item === 'object' ? item : {}) as Record<string, unknown>, existingIds)
    );

    activeDataset = {
      ...activeDataset,
      records: [...addedRecords, ...baseRecords],
      generatedAt: new Date().toISOString(),
    };
    persistDatasetArtifacts(activeDataset.records);
    const analytics = computeDatasetAnalytics(activeDataset.records);

    return res.status(201).json({
      importedCount: addedRecords.length,
      addedRecords,
      records: activeDataset.records,
      analytics,
      totalDocuments: activeDataset.records.length,
    });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to import document records.',
    });
  }
});

// DELETE /api/dataset/records/:id — Remove a single record from the active dataset
app.delete('/api/dataset/records/:id', (req, res) => {
  const lookupId = String(req.params.id || '').trim().toUpperCase();
  const idx = activeDataset.records.findIndex((r) => r.Document_ID.toUpperCase() === lookupId);
  if (idx === -1) {
    return res.status(404).json({ error: `Document "${lookupId}" was not found.` });
  }
  const nextRecords = activeDataset.records.filter((_, i) => i !== idx);
  activeDataset = {
    ...activeDataset,
    records: nextRecords,
    generatedAt: new Date().toISOString(),
  };
  persistDatasetArtifacts(nextRecords);
  const analytics = computeDatasetAnalytics(nextRecords);
  return res.json({
    deletedId: lookupId,
    records: nextRecords,
    analytics,
    totalDocuments: nextRecords.length,
  });
});

// POST /api/classify
app.post('/api/classify', (req, res) => {
  try {
    const docType = String(req.body?.Document_Type || '');
    if (!VALID_CATEGORIES.has(docType)) {
      return res.status(400).json({
        error: `Invalid Document_Type "${docType}". Expected one of: ${Array.from(VALID_CATEGORIES).join(', ')}.`,
      });
    }

    const caseRelated = Boolean(req.body?.Case_Related);
    const privilegeFlag = Boolean(req.body?.Privilege_Flag);

    const result = classifyDocumentMetadata({
      Document_Type: docType as DocumentCategory,
      Case_Related: caseRelated,
      Privilege_Flag: privilegeFlag,
    });

    return res.json({
      input: {
        Document_Type: docType,
        Case_Related: caseRelated,
        Privilege_Flag: privilegeFlag,
      },
      ...result,
      engineType: 'Deterministic Rule-Based Scoring Engine (Non-ML)',
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Classification failed.',
    });
  }
});

// POST /api/dataset/export
app.post('/api/dataset/export', (req, res) => {
  try {
    const records = req.body?.records as LegalDocumentRecord[] | undefined;
    const format = String(req.body?.format || 'csv').toLowerCase();

    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: 'Cannot export an empty dataset. Generate records first.' });
    }

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="discosynth_synthetic_legal_metadata.json"');
      return res.send(JSON.stringify(records, null, 2));
    }

    const csv = recordsToCsv(records);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="discosynth_synthetic_legal_metadata.csv"');
    return res.send(csv);
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Export failed.',
    });
  }
});

// GET /api/dataset/download/:format — Direct download of server's active dataset
app.get('/api/dataset/download/:format', (req, res) => {
  const format = String(req.params.format || 'csv').toLowerCase();
  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="discosynth_active_dataset.json"');
    return res.send(JSON.stringify(activeDataset.records, null, 2));
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="discosynth_active_dataset.csv"');
  return res.send(recordsToCsv(activeDataset.records));
});

// POST /api/tests/run — Executes the real 12-case validation suite live
app.post('/api/tests/run', (_req, res) => {
  try {
    const executedAt = new Date().toISOString();
    const results = executeLiveValidationSuite();
    const passed = results.filter((r) => r.status === 'passed').length;
    return res.json({
      executedAt,
      total: results.length,
      passed,
      failed: results.length - passed,
      results,
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to execute validation suite.',
    });
  }
});

// GET /api/visuals/gallery — Lists built-in AI assets and custom server-generated visuals
app.get('/api/visuals/gallery', (_req, res) => {
  try {
    const items: {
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
    }[] = [];

    // 1. Built-in generated platform assets
    const builtinLabels: Record<string, { title: string; theme: string; ratio: string }> = {
      hero_legal_neural: {
        title: 'Neural Legal Lattice Backdrop',
        theme: 'neural-network',
        ratio: '16:9',
      },
      visual_digital_documents: {
        title: 'Digital Legal Document Folios',
        theme: 'legal-documents',
        ratio: '4:3',
      },
      visual_data_intelligence: {
        title: 'Data Intelligence Optical Prism',
        theme: 'data-intelligence',
        ratio: '4:3',
      },
      visual_document_processing: {
        title: 'Four-Stage Document Processing Layers',
        theme: 'document-pipeline',
        ratio: '16:9',
      },
    };

    if (fs.existsSync(BUILTIN_IMAGES_DIR)) {
      const files = fs.readdirSync(BUILTIN_IMAGES_DIR).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f));
      for (const file of files) {
        const matchedKey = Object.keys(builtinLabels).find((k) => file.startsWith(k));
        const meta = matchedKey ? builtinLabels[matchedKey] : null;
        const stat = fs.statSync(path.join(BUILTIN_IMAGES_DIR, file));
        items.push({
          id: `builtin-${file}`,
          filename: file,
          title: meta?.title || file,
          theme: meta?.theme || 'abstract-backdrop',
          aspectRatio: meta?.ratio || '16:9',
          source: 'builtin-ai',
          url: `/src/assets/images/${file}`,
          createdAt: stat.mtime.toISOString(),
          deletable: false,
        });
      }
    }

    // 2. User-generated visuals persisted in data/generated/visuals/
    if (fs.existsSync(VISUALS_DIR)) {
      const metaFiles = fs
        .readdirSync(VISUALS_DIR)
        .filter((f) => f.endsWith('.meta.json'))
        .sort()
        .reverse();

      for (const mf of metaFiles) {
        try {
          const parsed = JSON.parse(fs.readFileSync(path.join(VISUALS_DIR, mf), 'utf-8'));
          if (parsed?.filename && fs.existsSync(path.join(VISUALS_DIR, parsed.filename))) {
            items.unshift({
              id: parsed.id || parsed.filename,
              filename: parsed.filename,
              title: parsed.prompt || parsed.theme,
              theme: parsed.theme || 'abstract-backdrop',
              aspectRatio: parsed.aspectRatio || '16:9',
              source: parsed.source || 'generated-procedural',
              url: `/api/visuals/file/${encodeURIComponent(parsed.filename)}`,
              createdAt: parsed.createdAt || new Date().toISOString(),
              seed: parsed.seedUsed,
              deletable: true,
            });
          }
        } catch {
          // Skip malformed metadata sidecar
        }
      }
    }

    return res.json({ items });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to list visual gallery.',
    });
  }
});

// Serve saved visual assets safely
app.get('/api/visuals/file/:filename', (req, res) => {
  const safeName = path.basename(String(req.params.filename || ''));
  const targetPath = path.join(VISUALS_DIR, safeName);
  if (!safeName || !fs.existsSync(targetPath)) {
    return res.status(404).json({ error: 'Visual asset not found.' });
  }
  if (safeName.endsWith('.svg')) {
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  } else if (safeName.endsWith('.png')) {
    res.setHeader('Content-Type', 'image/png');
  } else if (safeName.endsWith('.jpg') || safeName.endsWith('.jpeg')) {
    res.setHeader('Content-Type', 'image/jpeg');
  } else if (safeName.endsWith('.webp')) {
    res.setHeader('Content-Type', 'image/webp');
  }
  return res.sendFile(targetPath);
});

// POST /api/visuals/generate — Server-side AI image generation (Pollinations, Cloudflare Workers AI, Hugging Face, SD) + built-in Procedural SVG fallback
app.post('/api/visuals/generate', async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || '').trim();
    if (!prompt || prompt.length < 3) {
      return res.status(400).json({ error: 'Please provide a descriptive visual prompt (at least 3 characters).' });
    }
    if (prompt.length > 400) {
      return res.status(400).json({ error: 'Prompt must be 400 characters or fewer.' });
    }

    const theme = VALID_THEMES.has(req.body?.theme)
      ? (req.body.theme as VisualTheme)
      : 'neural-network';
    const aspectRatio = VALID_RATIOS.has(req.body?.aspectRatio)
      ? (req.body.aspectRatio as VisualAspectRatio)
      : '16:9';
    const palette = VALID_PALETTES.has(req.body?.palette)
      ? (req.body.palette as VisualPalette)
      : 'cobalt-violet';
    const density = Number.isFinite(Number(req.body?.density))
      ? Math.max(1, Math.min(10, Math.round(Number(req.body.density))))
      : 6;
    const rawSeed = req.body?.seed;
    const seed =
      rawSeed !== undefined && rawSeed !== null && rawSeed !== ''
        ? Number(rawSeed)
        : undefined;

    const requestedProvider = String(req.body?.provider || '').trim().toLowerCase();
    const validProviders = new Set<ImageProviderId>([
      'procedural',
      'pollinations',
      'cloudflare',
      'huggingface',
      'sd',
    ]);
    let provider: ImageProviderId = validProviders.has(requestedProvider as ImageProviderId)
      ? (requestedProvider as ImageProviderId)
      : 'procedural';

    if (provider === 'procedural' && req.body?.useStableDiffusion === true) {
      provider = 'sd';
    }

    const id = `vis_${Date.now()}`;
    const createdAt = new Date().toISOString();

    if (provider !== 'procedural') {
      try {
        const aiResult = await generateAiImage({
          prompt,
          aspectRatio,
          seed,
          provider,
          model: typeof req.body?.model === 'string' ? req.body.model : undefined,
          apiKey: typeof req.body?.apiKey === 'string' ? req.body.apiKey : undefined,
          accountId: typeof req.body?.accountId === 'string' ? req.body.accountId : undefined,
        });

        const { filename, meta } = saveGeneratedVisualAsset(VISUALS_DIR, id, aiResult, {
          prompt,
          theme,
          aspectRatio,
          palette,
          createdAt,
        });

        return res.json({
          ...meta,
          url: `/api/visuals/file/${encodeURIComponent(filename)}`,
        });
      } catch (aiErr) {
        const message = aiErr instanceof Error ? aiErr.message : 'AI image generation failed.';
        const status = /requires|configured|token|api key/i.test(message) ? 400 : 502;
        return res.status(status).json({ error: message });
      }
    }

    // Built-in deterministic server-side Procedural Legal-Tech Visual Engine (offline, zero keys)
    const rendered = renderLegalTechSvg({
      prompt,
      theme,
      aspectRatio,
      palette,
      density,
      seed,
    });

    const filename = `${id}.svg`;
    fs.writeFileSync(path.join(VISUALS_DIR, filename), rendered.svg, 'utf-8');
    const meta = {
      id,
      filename,
      prompt,
      theme,
      aspectRatio,
      palette,
      density,
      width: rendered.width,
      height: rendered.height,
      seedUsed: rendered.seedUsed,
      source: 'generated-procedural',
      createdAt,
    };
    fs.writeFileSync(path.join(VISUALS_DIR, `${id}.meta.json`), JSON.stringify(meta, null, 2));

    return res.json({
      ...meta,
      url: `/api/visuals/file/${encodeURIComponent(filename)}`,
      svgContent: rendered.svg,
      engine: 'Server-Side Procedural Legal-Tech Visual Engine',
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Visual generation failed.',
    });
  }
});

// DELETE /api/visuals/:filename
app.delete('/api/visuals/:filename', (req, res) => {
  const safeName = path.basename(String(req.params.filename || ''));
  const targetPath = path.join(VISUALS_DIR, safeName);
  if (!safeName || !fs.existsSync(targetPath)) {
    return res.status(404).json({ error: 'Visual asset not found.' });
  }
  try {
    fs.unlinkSync(targetPath);
    const metaFile = path.join(VISUALS_DIR, `${safeName.replace(/\.(svg|png|jpg|jpeg|webp)$/i, '')}.meta.json`);
    if (fs.existsSync(metaFile)) fs.unlinkSync(metaFile);
    return res.json({ deleted: safeName });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to delete visual.',
    });
  }
});

// GET /api/backend-files — Returns deployable Python/Flask backend & pytest files
app.get('/api/backend-files', (_req, res) => {
  try {
    const filePaths = [
      'backend/requirements.txt',
      'backend/classifier.py',
      'backend/generator.py',
      'backend/analytics.py',
      'backend/exporter.py',
      'backend/app.py',
      'tests/test_generator.py',
      'tests/test_classifier.py',
      'tests/test_export.py',
    ];

    const files = filePaths
      .map((relPath) => {
        const abs = path.resolve(__dirname, relPath);
        if (!fs.existsSync(abs)) return null;
        return {
          path: relPath,
          name: path.basename(relPath),
          content: fs.readFileSync(abs, 'utf-8'),
        };
      })
      .filter(Boolean);

    return res.json({ files });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Could not read Python backend source files.',
    });
  }
});

// POST /api/insights — Optional Gemini API natural-language summary of live synthetic stats (free-tier gemini-4-hydrogen)
app.post('/api/insights', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in environment secrets. Add a valid key in Settings > Secrets to enable AI dataset commentary.',
    });
  }

  try {
    const summary = req.body?.analytics;
    if (!summary || typeof summary.totalDocuments !== 'number') {
      return res.status(400).json({ error: 'Valid dataset analytics summary is required.' });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = [
      'Analyze the following live summary statistics from a SYNTHETIC academic legal metadata dataset generated by DiscoSynth AI:',
      JSON.stringify(summary, null, 2),
      '',
      'Provide a concise, objective academic analysis (max 180 words, 3 short paragraphs):',
      '1. Key distribution observations (relevance ratio, dominant categories, average file size).',
      '2. How the deterministic rule weights (+2 Case_Related, +2 high-priority categories, +1 supporting categories, -1 Privilege_Flag) explain the observed Relevant vs Not Relevant ratio.',
      '3. An explicit academic reminder that these records are synthetic and rule-labeled, not real legal determinations.',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You are an objective computer science academic reviewer evaluating synthetic legal metadata statistics. Be precise, concise, and never fabricate external facts or claim that rule-based labels represent real legal counsel.',
      },
    });

    return res.json({
      model: 'gemini-4-hydrogen',
      insight: response.text || 'No commentary was generated.',
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini API request failed.';
    return res.status(502).json({
      error: `Natural-language insight request failed: ${message}`,
    });
  }
});

async function startServer() {
  const PORT = 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DiscoSynth AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
