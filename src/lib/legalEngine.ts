export type DocumentCategory =
  | 'Contract'
  | 'Email'
  | 'Court Filing'
  | 'Financial Record'
  | 'Legal Notice'
  | 'Evidence';

export type ConfidentialityLevel = 'Low' | 'Medium' | 'High';

export type ClassificationLabel = 'Relevant' | 'Not Relevant';

export interface ScoreContribution {
  rule: string;
  condition: string;
  applied: boolean;
  delta: number;
  explanation: string;
}

export interface ClassificationResult {
  initialScore: number;
  contributions: ScoreContribution[];
  finalScore: number;
  threshold: number;
  classification: ClassificationLabel;
  explanation: string;
}

export interface LegalDocumentRecord {
  Document_ID: string;
  Document_Type: DocumentCategory;
  Sender: string;
  Recipient: string;
  Date: string;
  Confidentiality: ConfidentialityLevel;
  Keywords: string;
  File_Size_KB: number;
  Case_Related: boolean;
  Privilege_Flag: boolean;
  Classification: ClassificationLabel;
  // Derived metadata for UI breakdown (excluded from the strict 11-column CSV schema)
  Relevance_Score: number;
}

export interface CategoryConfig {
  name: DocumentCategory;
  caseProbability: number;
  scoreWeight: number;
  description: string;
  keywords: string[];
}

export const DOCUMENT_CATEGORIES: CategoryConfig[] = [
  {
    name: 'Contract',
    caseProbability: 0.85,
    scoreWeight: 1,
    description: 'Binding commercial agreements, NDAs, service terms, and vendor amendments.',
    keywords: [
      'indemnity',
      'termination',
      'liability',
      'breach',
      'non-disclosure',
      'arbitration',
      'consideration',
      'amendment',
      'covenant',
      'warranty',
    ],
  },
  {
    name: 'Email',
    caseProbability: 0.65,
    scoreWeight: 0,
    description: 'Internal and external electronic correspondence; the only category eligible for a Privilege_Flag (25% probability).',
    keywords: [
      'counsel',
      'privileged',
      'settlement',
      'compliance',
      'review',
      'escalation',
      'directive',
      'negotiation',
      'follow-up',
      'draft',
    ],
  },
  {
    name: 'Court Filing',
    caseProbability: 0.95,
    scoreWeight: 2,
    description: 'Pleadings, motions, affidavits, and formal submissions entered into judicial dockets.',
    keywords: [
      'motion',
      'subpoena',
      'docket',
      'affidavit',
      'injunction',
      'jurisdiction',
      'plaintiff',
      'defendant',
      'stipulation',
      'deposition',
    ],
  },
  {
    name: 'Financial Record',
    caseProbability: 0.75,
    scoreWeight: 1,
    description: 'Audited ledgers, disbursement logs, escrow reconciliations, and tax schedules.',
    keywords: [
      'audit',
      'ledger',
      'disbursement',
      'escrow',
      'invoice',
      'valuation',
      'reconciliation',
      'damages',
      'payroll',
      'statement',
    ],
  },
  {
    name: 'Legal Notice',
    caseProbability: 0.90,
    scoreWeight: 2,
    description: 'Formal statutory demands, cease-and-desist letters, and regulatory citations.',
    keywords: [
      'cease-and-desist',
      'demand',
      'default',
      'statutory',
      'cure-period',
      'compliance',
      'infringement',
      'violation',
      'remedy',
      'citation',
    ],
  },
  {
    name: 'Evidence',
    caseProbability: 0.95,
    scoreWeight: 2,
    description: 'Exhibits, forensic logs, witness statements, and chain-of-custody records.',
    keywords: [
      'exhibit',
      'forensic',
      'chain-of-custody',
      'transcript',
      'witness',
      'corroboration',
      'artifact',
      'timestamp',
      'verification',
      'record',
    ],
  },
];

export const CATEGORY_MAP: Record<DocumentCategory, CategoryConfig> = DOCUMENT_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.name] = item;
    return acc;
  },
  {} as Record<DocumentCategory, CategoryConfig>
);

export const CONFIDENTIALITY_LEVELS: ConfidentialityLevel[] = ['Low', 'Medium', 'High'];

export const CSV_COLUMNS = [
  'Document_ID',
  'Document_Type',
  'Sender',
  'Recipient',
  'Date',
  'Confidentiality',
  'Keywords',
  'File_Size_KB',
  'Case_Related',
  'Privilege_Flag',
  'Classification',
] as const;

// Deterministic PRNG (Mulberry32) for reproducible seeded dataset generation
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  'arjun', 'meera', 'rohan', 'ananya', 'vikram', 'divya', 'siddharth', 'kavya',
  'nikhil', 'priya', 'aditya', 'shreya', 'elena', 'marcus', 'claire', 'david',
  'hannah', 'daniel', 'sophia', 'lucas', 'rachel', 'thomas', 'maya', 'karthik',
];

const LAST_NAMES = [
  'sharma', 'reddy', 'nair', 'verma', 'patel', 'iyer', 'menon', 'rao',
  'kapoor', 'desai', 'choudhary', 'kulkarni', 'vance', 'mercer', 'sterling', 'hayes',
  'brooks', 'chen', 'foster', 'grant', 'bennett', 'morgan', 'sinha', 'bose',
];

const DOMAINS = [
  'lexcorp-synth.example',
  'meridian-legal.example',
  'veritas-counsel.example',
  'apex-holdings.example',
  'court-clerk.example',
  'audit-group.example',
  'compliance-office.example',
  'pacific-partners.example',
];

function pickRandom<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

function sampleUnique<T>(arr: readonly T[], count: number, rng: () => number): T[] {
  const pool = [...arr];
  const result: T[] = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length);
    result.push(pool.splice(idx, 1)[0]);
  }
  return result;
}

function generateSyntheticEmail(rng: () => number): string {
  const first = pickRandom(FIRST_NAMES, rng);
  const last = pickRandom(LAST_NAMES, rng);
  const domain = pickRandom(DOMAINS, rng);
  const num = Math.floor(rng() * 89) + 10;
  return `${first}.${last}${rng() > 0.65 ? num : ''}@${domain}`;
}

function generateDateWithinThreeYears(rng: () => number, referenceDate = new Date()): string {
  const endMs = referenceDate.getTime();
  const startDate = new Date(referenceDate);
  startDate.setFullYear(startDate.getFullYear() - 3);
  const startMs = startDate.getTime();
  const randomMs = startMs + Math.floor(rng() * (endMs - startMs + 1));
  const d = new Date(randomMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Exact academic deterministic rule-based relevance scoring engine.
 * Initial score = 0
 * Case_Related = True -> +2
 * Court Filing / Evidence / Legal Notice -> +2
 * Contract / Financial Record -> +1
 * Email -> +0
 * Privilege_Flag = True -> -1
 * Threshold: score >= 2 => Relevant; score < 2 => Not Relevant
 */
export function classifyDocumentMetadata(input: {
  Document_Type: DocumentCategory;
  Case_Related: boolean;
  Privilege_Flag: boolean;
}): ClassificationResult {
  const initialScore = 0;
  const contributions: ScoreContribution[] = [];

  // Rule 1: Case-Related status
  contributions.push({
    rule: 'Case-Related Association',
    condition: 'Case_Related = True',
    applied: input.Case_Related,
    delta: input.Case_Related ? 2 : 0,
    explanation: input.Case_Related
      ? 'Document is flagged as directly associated with the legal matter (+2).'
      : 'Document is not flagged as case-related (+0).',
  });

  // Rule 2: Document Type weight
  const highPriorityTypes: DocumentCategory[] = ['Court Filing', 'Evidence', 'Legal Notice'];
  const mediumPriorityTypes: DocumentCategory[] = ['Contract', 'Financial Record'];

  if (highPriorityTypes.includes(input.Document_Type)) {
    contributions.push({
      rule: 'High-Priority Document Category',
      condition: `Document_Type = ${input.Document_Type}`,
      applied: true,
      delta: 2,
      explanation: `${input.Document_Type} records carry direct evidentiary or procedural significance (+2).`,
    });
  } else if (mediumPriorityTypes.includes(input.Document_Type)) {
    contributions.push({
      rule: 'Supporting Document Category',
      condition: `Document_Type = ${input.Document_Type}`,
      applied: true,
      delta: 1,
      explanation: `${input.Document_Type} records provide contextual contractual or financial relevance (+1).`,
    });
  } else {
    contributions.push({
      rule: 'Standard Correspondence Category',
      condition: 'Document_Type = Email',
      applied: false,
      delta: 0,
      explanation: 'Email correspondence receives no baseline category bonus (+0).',
    });
  }

  // Rule 3: Privilege Penalty
  contributions.push({
    rule: 'Privilege Exclusion Penalty',
    condition: 'Privilege_Flag = True',
    applied: input.Privilege_Flag,
    delta: input.Privilege_Flag ? -1 : 0,
    explanation: input.Privilege_Flag
      ? 'Document carries a synthetic privilege flag, reducing discoverable relevance score (-1).'
      : 'No privilege flag present (+0).',
  });

  const finalScore = contributions.reduce((sum, item) => sum + item.delta, initialScore);
  const threshold = 2;
  const classification: ClassificationLabel = finalScore >= threshold ? 'Relevant' : 'Not Relevant';

  const appliedSummary = contributions
    .filter((c) => c.delta !== 0)
    .map((c) => `${c.condition} (${c.delta > 0 ? `+${c.delta}` : c.delta})`)
    .join(', ');

  const explanation =
    classification === 'Relevant'
      ? `Starting from an initial score of 0, the applied rules (${appliedSummary || 'none'}) yield a final score of ${finalScore}. Because ${finalScore} >= ${threshold}, the deterministic engine classifies this record as Relevant.`
      : `Starting from an initial score of 0, the applied rules (${appliedSummary || 'none'}) yield a final score of ${finalScore}. Because ${finalScore} < ${threshold}, the deterministic engine classifies this record as Not Relevant.`;

  return {
    initialScore,
    contributions,
    finalScore,
    threshold,
    classification,
    explanation,
  };
}

export interface GenerateDatasetParams {
  count: number;
  seed?: number;
}

export interface GenerateDatasetResponse {
  records: LegalDocumentRecord[];
  seedUsed: number;
  generatedAt: string;
  executionMs: number;
}

export function validateRecordCount(count: unknown): { valid: boolean; error?: string; value?: number } {
  if (typeof count !== 'number' || !Number.isInteger(count) || Number.isNaN(count)) {
    return { valid: false, error: 'Record count must be a valid whole integer between 1 and 1,000.' };
  }
  if (count < 1) {
    return { valid: false, error: 'Record count must be at least 1. Zero or negative values are rejected.' };
  }
  if (count > 1000) {
    return { valid: false, error: 'Record count cannot exceed 1,000 records per generation batch.' };
  }
  return { valid: true, value: count };
}

export function generateSyntheticDataset(params: GenerateDatasetParams): GenerateDatasetResponse {
  const validation = validateRecordCount(params.count);
  if (!validation.valid || !validation.value) {
    throw new Error(validation.error || 'Invalid record count.');
  }

  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const seedUsed =
    typeof params.seed === 'number' && Number.isFinite(params.seed)
      ? Math.floor(Math.abs(params.seed))
      : Math.floor(Math.random() * 900000) + 100000;

  const rng = createSeededRng(seedUsed);
  const now = new Date();
  const records: LegalDocumentRecord[] = [];

  for (let i = 1; i <= validation.value; i++) {
    const categoryConfig = pickRandom(DOCUMENT_CATEGORIES, rng);
    const sender = generateSyntheticEmail(rng);
    let recipient = generateSyntheticEmail(rng);
    let guard = 0;
    while (recipient === sender && guard < 5) {
      recipient = generateSyntheticEmail(rng);
      guard++;
    }

    const date = generateDateWithinThreeYears(rng, now);
    const confidentiality = pickRandom(CONFIDENTIALITY_LEVELS, rng);
    const keywords = sampleUnique(categoryConfig.keywords, 3, rng).join(', ');
    const fileSizeKb = Math.floor(rng() * (5000 - 50 + 1)) + 50;
    const caseRelated = rng() < categoryConfig.caseProbability;
    const privilegeFlag = categoryConfig.name === 'Email' ? rng() < 0.25 : false;

    const scored = classifyDocumentMetadata({
      Document_Type: categoryConfig.name,
      Case_Related: caseRelated,
      Privilege_Flag: privilegeFlag,
    });

    records.push({
      Document_ID: `DOC-${String(i).padStart(4, '0')}`,
      Document_Type: categoryConfig.name,
      Sender: sender,
      Recipient: recipient,
      Date: date,
      Confidentiality: confidentiality,
      Keywords: keywords,
      File_Size_KB: fileSizeKb,
      Case_Related: caseRelated,
      Privilege_Flag: privilegeFlag,
      Classification: scored.classification,
      Relevance_Score: scored.finalScore,
    });
  }

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    records,
    seedUsed,
    generatedAt: now.toISOString(),
    executionMs: Number((end - start).toFixed(2)),
  };
}

export interface DatasetAnalyticsSummary {
  totalDocuments: number;
  relevantCount: number;
  notRelevantCount: number;
  relevantPercentage: number;
  categoryCount: number;
  caseRelatedCount: number;
  nonCaseRelatedCount: number;
  privilegedEmailsCount: number;
  totalEmailsCount: number;
  averageFileSizeKb: number;
  minFileSizeKb: number;
  maxFileSizeKb: number;
  byCategory: {
    category: DocumentCategory;
    total: number;
    relevant: number;
    notRelevant: number;
    caseRelated: number;
    avgSizeKb: number;
  }[];
  byConfidentiality: {
    level: ConfidentialityLevel;
    count: number;
    percentage: number;
  }[];
  byRelevance: {
    name: ClassificationLabel;
    value: number;
    percentage: number;
  }[];
  byCaseStatus: {
    name: string;
    value: number;
  }[];
  bySizeBucket: {
    range: string;
    count: number;
  }[];
  byQuarter: {
    period: string;
    total: number;
    relevant: number;
    notRelevant: number;
  }[];
  topKeywords: {
    keyword: string;
    count: number;
  }[];
}

export function computeDatasetAnalytics(records: LegalDocumentRecord[]): DatasetAnalyticsSummary {
  const total = records.length;
  if (total === 0) {
    return {
      totalDocuments: 0,
      relevantCount: 0,
      notRelevantCount: 0,
      relevantPercentage: 0,
      categoryCount: 0,
      caseRelatedCount: 0,
      nonCaseRelatedCount: 0,
      privilegedEmailsCount: 0,
      totalEmailsCount: 0,
      averageFileSizeKb: 0,
      minFileSizeKb: 0,
      maxFileSizeKb: 0,
      byCategory: DOCUMENT_CATEGORIES.map((c) => ({
        category: c.name,
        total: 0,
        relevant: 0,
        notRelevant: 0,
        caseRelated: 0,
        avgSizeKb: 0,
      })),
      byConfidentiality: CONFIDENTIALITY_LEVELS.map((l) => ({ level: l, count: 0, percentage: 0 })),
      byRelevance: [
        { name: 'Relevant', value: 0, percentage: 0 },
        { name: 'Not Relevant', value: 0, percentage: 0 },
      ],
      byCaseStatus: [
        { name: 'Case-Related', value: 0 },
        { name: 'Non-Case-Related', value: 0 },
      ],
      bySizeBucket: [],
      byQuarter: [],
      topKeywords: [],
    };
  }

  let relevantCount = 0;
  let caseRelatedCount = 0;
  let privilegedEmailsCount = 0;
  let totalEmailsCount = 0;
  let totalSizeKb = 0;
  let minSize = Infinity;
  let maxSize = -Infinity;

  const categoryBuckets = new Map<
    DocumentCategory,
    { total: number; relevant: number; notRelevant: number; caseRelated: number; sizeSum: number }
  >();
  for (const cfg of DOCUMENT_CATEGORIES) {
    categoryBuckets.set(cfg.name, { total: 0, relevant: 0, notRelevant: 0, caseRelated: 0, sizeSum: 0 });
  }

  const confCounts: Record<ConfidentialityLevel, number> = { Low: 0, Medium: 0, High: 0 };
  const quarterCounts = new Map<string, { total: number; relevant: number; notRelevant: number }>();
  const keywordCounts = new Map<string, number>();

  const sizeRanges = [
    { label: '50–1,000 KB', min: 50, max: 1000, count: 0 },
    { label: '1,001–2,000 KB', min: 1001, max: 2000, count: 0 },
    { label: '2,001–3,000 KB', min: 2001, max: 3000, count: 0 },
    { label: '3,001–4,000 KB', min: 3001, max: 4000, count: 0 },
    { label: '4,001–5,000 KB', min: 4001, max: 5000, count: 0 },
  ];

  for (const r of records) {
    const isRel = r.Classification === 'Relevant';
    if (isRel) relevantCount++;
    if (r.Case_Related) caseRelatedCount++;
    if (r.Document_Type === 'Email') {
      totalEmailsCount++;
      if (r.Privilege_Flag) privilegedEmailsCount++;
    }

    totalSizeKb += r.File_Size_KB;
    if (r.File_Size_KB < minSize) minSize = r.File_Size_KB;
    if (r.File_Size_KB > maxSize) maxSize = r.File_Size_KB;

    const bucket = categoryBuckets.get(r.Document_Type);
    if (bucket) {
      bucket.total++;
      if (isRel) bucket.relevant++;
      else bucket.notRelevant++;
      if (r.Case_Related) bucket.caseRelated++;
      bucket.sizeSum += r.File_Size_KB;
    }

    confCounts[r.Confidentiality]++;

    for (const sr of sizeRanges) {
      if (r.File_Size_KB >= sr.min && r.File_Size_KB <= sr.max) {
        sr.count++;
        break;
      }
    }

    const [y, m] = r.Date.split('-');
    const q = Math.ceil(Number(m) / 3);
    const period = `${y} Q${q}`;
    const qEntry = quarterCounts.get(period) || { total: 0, relevant: 0, notRelevant: 0 };
    qEntry.total++;
    if (isRel) qEntry.relevant++;
    else qEntry.notRelevant++;
    quarterCounts.set(period, qEntry);

    for (const kw of r.Keywords.split(',').map((k) => k.trim()).filter(Boolean)) {
      keywordCounts.set(kw, (keywordCounts.get(kw) || 0) + 1);
    }
  }

  const notRelevantCount = total - relevantCount;
  const activeCategories = Array.from(categoryBuckets.values()).filter((b) => b.total > 0).length;

  return {
    totalDocuments: total,
    relevantCount,
    notRelevantCount,
    relevantPercentage: Number(((relevantCount / total) * 100).toFixed(1)),
    categoryCount: activeCategories,
    caseRelatedCount,
    nonCaseRelatedCount: total - caseRelatedCount,
    privilegedEmailsCount,
    totalEmailsCount,
    averageFileSizeKb: Math.round(totalSizeKb / total),
    minFileSizeKb: minSize === Infinity ? 0 : minSize,
    maxFileSizeKb: maxSize === -Infinity ? 0 : maxSize,
    byCategory: DOCUMENT_CATEGORIES.map((cfg) => {
      const b = categoryBuckets.get(cfg.name)!;
      return {
        category: cfg.name,
        total: b.total,
        relevant: b.relevant,
        notRelevant: b.notRelevant,
        caseRelated: b.caseRelated,
        avgSizeKb: b.total > 0 ? Math.round(b.sizeSum / b.total) : 0,
      };
    }),
    byConfidentiality: CONFIDENTIALITY_LEVELS.map((level) => ({
      level,
      count: confCounts[level],
      percentage: Number(((confCounts[level] / total) * 100).toFixed(1)),
    })),
    byRelevance: [
      { name: 'Relevant', value: relevantCount, percentage: Number(((relevantCount / total) * 100).toFixed(1)) },
      { name: 'Not Relevant', value: notRelevantCount, percentage: Number(((notRelevantCount / total) * 100).toFixed(1)) },
    ],
    byCaseStatus: [
      { name: 'Case-Related', value: caseRelatedCount },
      { name: 'Non-Case-Related', value: total - caseRelatedCount },
    ],
    bySizeBucket: sizeRanges.map((s) => ({ range: s.label, count: s.count })),
    byQuarter: Array.from(quarterCounts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, vals]) => ({ period, ...vals })),
    topKeywords: Array.from(keywordCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([keyword, count]) => ({ keyword, count })),
  };
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function recordsToCsv(records: LegalDocumentRecord[]): string {
  const header = CSV_COLUMNS.join(',');
  const rows = records.map((rec) =>
    CSV_COLUMNS.map((col) => escapeCsvCell(rec[col])).join(',')
  );
  return [header, ...rows].join('\n');
}

export interface LiveTestCaseResult {
  id: string;
  name: string;
  category: 'Input Validation' | 'Schema Integrity' | 'Business Rules' | 'Classification' | 'Export';
  expectedOutcome: string;
  status: 'passed' | 'failed';
  actualOutput: string;
  durationMs: number;
}

export function executeLiveValidationSuite(): LiveTestCaseResult[] {
  const validCategories = new Set(DOCUMENT_CATEGORIES.map((c) => c.name));
  const validConf = new Set(CONFIDENTIALITY_LEVELS);
  const results: LiveTestCaseResult[] = [];

  const runCase = (
    id: string,
    name: string,
    category: LiveTestCaseResult['category'],
    expectedOutcome: string,
    fn: () => string
  ) => {
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const actualOutput = fn();
      const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
      results.push({
        id,
        name,
        category,
        expectedOutcome,
        status: 'passed',
        actualOutput,
        durationMs: Number((end - start).toFixed(2)),
      });
    } catch (err) {
      const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
      results.push({
        id,
        name,
        category,
        expectedOutcome,
        status: 'failed',
        actualOutput: err instanceof Error ? err.message : String(err),
        durationMs: Number((end - start).toFixed(2)),
      });
    }
  };

  runCase('TC-01', 'Generate 1 record', 'Input Validation', 'Returns exactly 1 valid 11-field record with ID DOC-0001.', () => {
    const res = generateSyntheticDataset({ count: 1, seed: 42 });
    if (res.records.length !== 1 || res.records[0].Document_ID !== 'DOC-0001') {
      throw new Error(`Expected 1 record (DOC-0001), got ${res.records.length}`);
    }
    return `Generated 1 record: ${res.records[0].Document_ID} (${res.records[0].Document_Type}, ${res.records[0].Classification})`;
  });

  runCase('TC-02', 'Generate 100 records', 'Input Validation', 'Returns 100 unique records with sequential unique IDs.', () => {
    const res = generateSyntheticDataset({ count: 100, seed: 101 });
    const ids = new Set(res.records.map((r) => r.Document_ID));
    if (res.records.length !== 100 || ids.size !== 100) {
      throw new Error(`Expected 100 unique records, got ${res.records.length} (${ids.size} unique IDs)`);
    }
    return `Generated 100 unique records in ${res.executionMs}ms (seed 101).`;
  });

  runCase('TC-03', 'Generate 1,000 records', 'Input Validation', 'Returns 1,000 unique records within the maximum batch bound.', () => {
    const res = generateSyntheticDataset({ count: 1000, seed: 2026 });
    const ids = new Set(res.records.map((r) => r.Document_ID));
    if (res.records.length !== 1000 || ids.size !== 1000) {
      throw new Error(`Expected 1000 unique records, got ${res.records.length}`);
    }
    return `Generated 1,000 unique records in ${res.executionMs}ms (seed 2026).`;
  });

  runCase('TC-04', 'Reject zero (count = 0)', 'Input Validation', 'Validator rejects 0 with clear boundary error.', () => {
    const v = validateRecordCount(0);
    if (v.valid) throw new Error('Expected count=0 to be rejected, but validation succeeded.');
    return `Rejected cleanly: "${v.error}"`;
  });

  runCase('TC-05', 'Reject 1,001 (count = 1001)', 'Input Validation', 'Validator rejects counts exceeding 1,000.', () => {
    const v = validateRecordCount(1001);
    if (v.valid) throw new Error('Expected count=1001 to be rejected, but validation succeeded.');
    return `Rejected cleanly: "${v.error}"`;
  });

  const sampleBatch = generateSyntheticDataset({ count: 250, seed: 777 }).records;

  runCase('TC-06', 'Validate document categories', 'Schema Integrity', 'All generated records belong exclusively to the 6 defined categories.', () => {
    const invalid = sampleBatch.filter((r) => !validCategories.has(r.Document_Type));
    if (invalid.length > 0) throw new Error(`Found ${invalid.length} records with invalid category.`);
    const present = new Set(sampleBatch.map((r) => r.Document_Type));
    return `All 250 records verified; ${present.size}/6 categories represented.`;
  });

  runCase('TC-07', 'Validate confidentiality levels', 'Schema Integrity', 'Every record has Confidentiality in {Low, Medium, High}.', () => {
    const invalid = sampleBatch.filter((r) => !validConf.has(r.Confidentiality));
    if (invalid.length > 0) throw new Error(`Found ${invalid.length} invalid confidentiality values.`);
    return 'All 250 records contain valid Low, Medium, or High confidentiality labels.';
  });

  runCase('TC-08', 'Validate file size bounds', 'Schema Integrity', 'Every File_Size_KB lies strictly within [50, 5000] KB.', () => {
    const outOfRange = sampleBatch.filter((r) => r.File_Size_KB < 50 || r.File_Size_KB > 5000);
    if (outOfRange.length > 0) throw new Error(`Found ${outOfRange.length} out-of-range file sizes.`);
    const min = Math.min(...sampleBatch.map((r) => r.File_Size_KB));
    const max = Math.max(...sampleBatch.map((r) => r.File_Size_KB));
    return `Verified 250 records: observed range ${min} KB – ${max} KB (within 50–5,000 KB).`;
  });

  runCase('TC-09', 'Validate 3 unique category keywords', 'Schema Integrity', 'Every record has exactly 3 unique keywords belonging to its assigned category.', () => {
    for (const r of sampleBatch) {
      const kws = r.Keywords.split(',').map((k) => k.trim()).filter(Boolean);
      const unique = new Set(kws);
      const allowed = new Set(CATEGORY_MAP[r.Document_Type].keywords);
      if (kws.length !== 3 || unique.size !== 3 || kws.some((k) => !allowed.has(k))) {
        throw new Error(`Invalid keywords on ${r.Document_ID}: "${r.Keywords}"`);
      }
    }
    return 'All 250 records contain exactly 3 distinct, category-matched keywords.';
  });

  runCase('TC-10', 'Validate privilege flag constraint', 'Business Rules', 'Privilege_Flag may only be True when Document_Type is Email.', () => {
    const violations = sampleBatch.filter((r) => r.Document_Type !== 'Email' && r.Privilege_Flag === true);
    if (violations.length > 0) throw new Error(`Found ${violations.length} non-Email privileged records.`);
    const emails = sampleBatch.filter((r) => r.Document_Type === 'Email');
    const privEmails = emails.filter((r) => r.Privilege_Flag);
    return `0 non-Email violations. ${privEmails.length}/${emails.length} Emails flagged privileged (${emails.length ? ((privEmails.length / emails.length) * 100).toFixed(1) : 0}%).`;
  });

  runCase('TC-11', 'Validate deterministic classification', 'Classification', 'Every record classification matches exact academic scoring rules and Examples A/B/C.', () => {
    const exA = classifyDocumentMetadata({ Document_Type: 'Contract', Case_Related: true, Privilege_Flag: false });
    const exB = classifyDocumentMetadata({ Document_Type: 'Email', Case_Related: false, Privilege_Flag: true });
    const exC = classifyDocumentMetadata({ Document_Type: 'Financial Record', Case_Related: false, Privilege_Flag: false });
    if (exA.finalScore !== 3 || exA.classification !== 'Relevant') throw new Error('Example A mismatch');
    if (exB.finalScore !== -1 || exB.classification !== 'Not Relevant') throw new Error('Example B mismatch');
    if (exC.finalScore !== 1 || exC.classification !== 'Not Relevant') throw new Error('Example C mismatch');

    for (const r of sampleBatch) {
      const check = classifyDocumentMetadata({
        Document_Type: r.Document_Type,
        Case_Related: r.Case_Related,
        Privilege_Flag: r.Privilege_Flag,
      });
      if (check.classification !== r.Classification || check.finalScore !== r.Relevance_Score) {
        throw new Error(`Classification mismatch on ${r.Document_ID}`);
      }
    }
    return 'Examples A (+3), B (-1), C (+1) and all 250 generated records verified 100% consistent.';
  });

  runCase('TC-12', 'Validate 11-column CSV export', 'Export', 'CSV contains exact 11-column schema header and row count matching dataset.', () => {
    const csv = recordsToCsv(sampleBatch.slice(0, 20));
    const lines = csv.split('\n');
    const header = lines[0];
    const expectedHeader = CSV_COLUMNS.join(',');
    if (header !== expectedHeader) {
      throw new Error(`Header mismatch: got ${header}`);
    }
    if (lines.length !== 21) {
      throw new Error(`Expected 21 lines (header + 20 rows), got ${lines.length}`);
    }
    return `Verified RFC-4180 CSV output: 11 exact columns, ${lines.length - 1} data rows serialized.`;
  });

  return results;
}
