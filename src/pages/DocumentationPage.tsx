import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  Copy,
  Check,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { DOC_SECTIONS, type DocSectionId } from '../types/navigation';
import { DOCUMENT_CATEGORIES, generateSyntheticDataset, recordsToCsv } from '../lib/legalEngine';
import { InteractiveArchitectureDiagram, InteractiveFlowcharts } from '../components/InteractiveDiagrams';
import { OFFICIAL_REFERENCES } from '../data/documentationData';
import {
  apiFetchBackendFiles,
  apiRunValidationSuite,
  type BackendFileItem,
  type LiveTestSuiteResponse,
} from '../services/api';

const TEST_CASE_SPECS = [
  { id: 'TC-01', name: 'Generate 1 record', expected: 'Returns exactly 1 valid 11-field record (DOC-0001).' },
  { id: 'TC-02', name: 'Generate 100 records', expected: 'Returns 100 unique records with sequential IDs.' },
  { id: 'TC-03', name: 'Generate 1,000 records', expected: 'Returns 1,000 unique records at upper bound.' },
  { id: 'TC-04', name: 'Reject zero (count = 0)', expected: 'Validator rejects 0 with descriptive error.' },
  { id: 'TC-05', name: 'Reject 1,001 (count = 1001)', expected: 'Validator rejects 1,001 above max limit.' },
  { id: 'TC-06', name: 'Validate document categories', expected: 'All records belong strictly to the 6 defined categories.' },
  { id: 'TC-07', name: 'Validate confidentiality', expected: 'Every record uses Low, Medium, or High.' },
  { id: 'TC-08', name: 'Validate file size', expected: 'All File_Size_KB integers fall within [50, 5000].' },
  { id: 'TC-09', name: 'Validate keywords', expected: 'Every record has 3 unique category-matched keywords.' },
  { id: 'TC-10', name: 'Validate privilege flag', expected: 'Privilege_Flag is True only for Email records.' },
  { id: 'TC-11', name: 'Validate classification', expected: 'Every record matches additive rules & Examples A/B/C.' },
  { id: 'TC-12', name: 'Validate CSV export', expected: 'Exact 11-column RFC-4180 CSV header and matching row count.' },
];

const SAMPLE_DATASET_ROWS = generateSyntheticDataset({ count: 6, seed: 2026 }).records;

const FULL_METADATA_DICT = [
  {
    field: 'Document_ID',
    dtype: 'str',
    meaning: 'Unique sequential document identifier within the batch.',
    example: 'DOC-0001',
    generation: 'Zero-padded counter f"DOC-{idx:04d}"',
    purpose: 'Primary key for record indexing, inspection, and auditability.',
  },
  {
    field: 'Document_Type',
    dtype: 'str (categorical)',
    meaning: 'Legal classification category of the record.',
    example: 'Court Filing',
    generation: 'Uniform random.choice across 6 defined categories',
    purpose: 'Drives category probability, keyword pool, privilege eligibility, and score weight.',
  },
  {
    field: 'Sender',
    dtype: 'str (email)',
    meaning: 'Synthetic originator email address.',
    example: 'arjun.reddy@meridian-legal.example',
    generation: 'Faker fake.email() / synthetic domain generator',
    purpose: 'Models custodian attribution without exposing real PII.',
  },
  {
    field: 'Recipient',
    dtype: 'str (email)',
    meaning: 'Synthetic destination email address.',
    example: 'claire.vance@court-clerk.example',
    generation: 'Distinct synthetic email draw',
    purpose: 'Enables communication-pair filtering and explorer search.',
  },
  {
    field: 'Date',
    dtype: 'str (YYYY-MM-DD)',
    meaning: 'Synthetic creation or transmission date.',
    example: '2025-07-14',
    generation: 'Uniform date sampling between (Today - 3 years) and Today',
    purpose: 'Supports chronological discovery filtering and quarterly analytics.',
  },
  {
    field: 'Confidentiality',
    dtype: 'str (ordinal)',
    meaning: 'Sensitivity tier assigned to the document.',
    example: 'High',
    generation: 'random.choice(["Low", "Medium", "High"])',
    purpose: 'Demonstrates sensitivity distribution reporting and filtering.',
  },
  {
    field: 'Keywords',
    dtype: 'str (comma-delimited)',
    meaning: 'Three distinct domain terms relevant to the document category.',
    example: 'motion, subpoena, docket',
    generation: 'random.sample(CATEGORY_KEYWORDS[doc_type], 3)',
    purpose: 'Supports keyword search and frequency analysis.',
  },
  {
    field: 'File_Size_KB',
    dtype: 'int',
    meaning: 'Synthetic file size in kilobytes.',
    example: '2480',
    generation: 'random.randint(50, 5000)',
    purpose: 'Enables storage sizing estimates and size-bucket analytics.',
  },
  {
    field: 'Case_Related',
    dtype: 'bool',
    meaning: 'Indicates whether the record pertains to the active legal matter.',
    example: 'True',
    generation: 'NumPy Bernoulli draw using category probability (0.65–0.95)',
    purpose: 'Primary positive scoring signal (+2 points when True).',
  },
  {
    field: 'Privilege_Flag',
    dtype: 'bool',
    meaning: 'Synthetic indicator simulating privileged counsel correspondence.',
    example: 'False',
    generation: '25% probability True for Email only; strictly False for other types',
    purpose: 'Models privilege exclusion penalty (-1 point); not a real legal determination.',
  },
  {
    field: 'Classification',
    dtype: 'str (binary)',
    meaning: 'Final deterministic relevance label.',
    example: 'Relevant',
    generation: '"Relevant" if Score >= 2 else "Not Relevant"',
    purpose: 'Target output of the rule engine and historical evaluation baseline.',
  },
];

export function DocumentationPage() {
  const [activeId, setActiveId] = useState<DocSectionId>('introduction');
  const [testRun, setTestRun] = useState<LiveTestSuiteResponse | null>(null);
  const [testRunning, setTestRunning] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);

  const [backendFiles, setBackendFiles] = useState<BackendFileItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('backend/generator.py');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  useEffect(() => {
    apiFetchBackendFiles()
      .then((files) => {
        setBackendFiles(files);
        if (files.length > 0 && !files.some((f) => f.path === selectedFile)) {
          setSelectedFile(files[0].path);
        }
      })
      .catch(() => {
        // Silently ignore if endpoint unavailable; code snippets still display inline
      });
  }, []);

  const currentIndex = DOC_SECTIONS.findIndex((s) => s.id === activeId);
  const prevSection = currentIndex > 0 ? DOC_SECTIONS[currentIndex - 1] : null;
  const nextSection =
    currentIndex < DOC_SECTIONS.length - 1 ? DOC_SECTIONS[currentIndex + 1] : null;

  const handleRunLiveTests = async () => {
    setTestRunning(true);
    setTestError(null);
    try {
      const res = await apiRunValidationSuite();
      setTestRun(res);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Test execution failed.');
    } finally {
      setTestRunning(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    const sample50 = generateSyntheticDataset({ count: 50, seed: 2026 }).records;
    const csv = recordsToCsv(sample50);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'discosynth_sample_50_synthetic_records.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyCode = (file: BackendFileItem) => {
    navigator.clipboard?.writeText(file.content);
    setCopiedFile(file.path);
    window.setTimeout(() => setCopiedFile(null), 1500);
  };

  const activeBackendFile = backendFiles.find((f) => f.path === selectedFile) || backendFiles[0];

  const renderSection = () => {
    switch (activeId) {
      case 'introduction':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 01</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">Introduction</h1>
            </header>
            <p className="text-sm text-slate-300 leading-relaxed">
              <strong>Legal document management and electronic discovery (e-discovery)</strong>{' '}
              refer to the systematic identification, organization, preservation, and review of
              digital records relevant to litigation, regulatory audits, or corporate compliance.
              Even a single commercial dispute can generate tens of thousands of contracts, emails,
              court filings, financial ledgers, legal notices, and evidentiary exhibits.
            </p>
            <div className="grid md:grid-cols-2 gap-5">
              <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-2">
                <h2 className="text-sm font-semibold text-white">
                  Why Legal Collections Become Difficult to Organise
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Records arrive across incompatible formats, custodians, and timestamps without
                  consistent naming conventions. Determining which files matter to a case—and which
                  may be protected by privilege—cannot scale reliably through manual folder sorting.
                </p>
              </div>
              <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-2">
                <h2 className="text-sm font-semibold text-white">
                  What Metadata Is &amp; Why Structure Matters
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Metadata is structured descriptive information about each file: Document ID,
                  category, sender, recipient, date, confidentiality, keywords, and size. Structured
                  metadata enables instant filtering, reproducible scoring, and quantitative audit
                  trails before full-text manual review begins.
                </p>
              </div>
            </div>
            <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-3">
              <h2 className="text-sm font-semibold text-white">
                Practical Example: The Significance of Structured Metadata
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Suppose a compliance team receives 800 unsorted files from four departments. Without
                metadata, an analyst must open every file individually. With structured metadata, a
                single query—such as{' '}
                <code className="text-blue-300 font-mono">
                  Document_Type == &quot;Court Filing&quot; AND Confidentiality == &quot;High&quot;
                </code>
                —isolates critical procedural filings in milliseconds.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-blue-500/8 border border-blue-500/25 space-y-2 text-xs text-blue-100/90">
              <p className="font-semibold text-blue-300">
                How Synthetic Data Helps Academic Experimentation
              </p>
              <p className="leading-relaxed">
                Real legal files are bound by strict confidentiality and privacy mandates.
                DiscoSynth AI demonstrates how privacy-safe synthetic metadata can replicate the
                11-column structural schema, category probabilities, and deterministic relevance
                workflows of legal discovery for transparent classroom study and faculty review.
              </p>
            </div>
          </div>
        );

      case 'problem-statement':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 02 · Section 2.1</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">Problem Statement</h1>
            </header>
            <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-3">
              <p className="text-xs font-semibold text-blue-400">Formal Academic Problem Statement</p>
              <p className="text-base text-slate-100 leading-relaxed font-medium">
                &ldquo;Legal workflows routinely manage large, heterogeneous collections of
                documents whose manual organization and relevance triage are time-consuming,
                inconsistent, and difficult to audit. At the same time, strict confidentiality and
                attorney-client privilege prevent students and researchers from freely using
                authentic legal records to build and evaluate structured metadata pipelines. There
                is a need for a transparent, reproducible academic platform that generates
                schema-compliant synthetic legal metadata, classifies document relevance using
                explicit deterministic rules, computes live analytical summaries, and critically
                evaluates downstream machine-learning behavior.&rdquo;
              </p>
            </div>
            <div className="grid sm:grid-cols-3 gap-4 text-xs">
              {[
                {
                  title: 'Data Access Barrier',
                  desc: 'Authentic litigation files contain PII and privileged strategy, preventing open educational experimentation.',
                },
                {
                  title: 'Unstructured Triage',
                  desc: 'Manual folder inspection lacks repeatable scoring criteria, auditability, or structured CSV outputs.',
                },
                {
                  title: 'Uncritical ML Claims',
                  desc: 'Students often report high accuracy on synthetic datasets without analyzing target leakage or rule mirroring.',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="p-4 rounded-xl bg-[#0E1420] border border-slate-800/80"
                >
                  <h2 className="font-semibold text-white">{card.title}</h2>
                  <p className="mt-1.5 text-slate-400 leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'aim-objectives':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 02 · Section 2.2</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">Aim and Objectives</h1>
            </header>
            <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80">
              <h2 className="text-sm font-semibold text-white">Project Aim</h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                To design and implement DiscoSynth AI, a reproducible academic prototype that
                synthesizes structured 11-field legal document metadata, performs transparent
                rule-based relevance classification, computes live dataset analytics, and serves as
                a complete self-contained interactive technical documentation portal.
              </p>
            </div>
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-white">Core Engineering Objectives</h2>
              <ol className="space-y-2.5 text-xs text-slate-300">
                {[
                  'Validate user-specified record counts strictly between 1 and 1,000 records, supporting optional numeric seeds for deterministic reproducibility.',
                  'Model six distinct legal document categories (Contract, Email, Court Filing, Financial Record, Legal Notice, Evidence) with domain-calibrated Case_Related probabilities (0.65 to 0.95).',
                  'Enforce the domain constraint that Privilege_Flag is sampled exclusively for Email records at 25% probability and strictly False for all other categories.',
                  'Implement an exact, auditable deterministic rule-based relevance scoring engine (initial score 0, additive weights +2/+1/-1, binary threshold >= 2).',
                  'Represent datasets in a strict 11-column Pandas DataFrame schema with live statistical aggregation and RFC-4180 CSV/JSON export.',
                  'Present the supplied historical 800/200 model evaluation metrics transparently while critically documenting target leakage and synthetic limitations.',
                ].map((obj, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 p-3.5 rounded-lg bg-[#0E1420] border border-slate-800/80"
                  >
                    <span className="font-mono font-semibold text-blue-400 shrink-0">
                      0{idx + 1}.
                    </span>
                    <span className="leading-relaxed">{obj}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="grid md:grid-cols-2 gap-4 text-xs">
              <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80">
                <h3 className="font-semibold text-white">Expected Outputs</h3>
                <ul className="mt-2 space-y-1.5 text-slate-400 list-disc pl-4">
                  <li>Validated synthetic legal metadata datasets (CSV and JSON).</li>
                  <li>Real-time workspace statistics and Recharts visualisations.</li>
                  <li>Interactive single-record deterministic relevance classifier.</li>
                  <li>Executable 12-case validation suite and deployable Python/Flask source code.</li>
                </ul>
              </div>
              <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80">
                <h3 className="font-semibold text-white">Academic Prototype Scope</h3>
                <p className="mt-2 text-slate-400 leading-relaxed">
                  Scoped deliberately to structured metadata generation, transparent rule scoring,
                  exploratory analytics, and academic evaluation. Real document parsing (OCR,
                  PDF/DOCX ingestion) and production legal counsel are outside the prototype scope.
                </p>
              </div>
            </div>
          </div>
        );

      case 'background-study':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 03</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Background Study and Existing Approaches
              </h1>
            </header>
            <div className="grid md:grid-cols-2 gap-4 text-xs">
              {[
                {
                  title: 'Manual Document Organisation',
                  body: 'Paralegals and reviewers open files one by one, tagging spreadsheets manually. While human judgment captures nuanced meaning, manual review is slow, expensive, and prone to fatigue-induced inconsistency.',
                },
                {
                  title: 'Metadata-Based Organisation',
                  body: 'Indexes structured attributes (category, custodian, timestamp, confidentiality, keywords) before content review. Dramatically accelerates triage and enforces consistent schema validation.',
                },
                {
                  title: 'Rule-Based Classification',
                  body: 'Applies explicit, human-authored arithmetic or logical conditions. 100% explainable and deterministic, making it ideal for baseline prioritization and academic verification, though unable to interpret free-form prose.',
                },
                {
                  title: 'Machine-Learning Classification',
                  body: 'Learns statistical decision boundaries from labeled training examples (e.g., Scikit-learn classifiers or NLP models). Powerful on real annotated text, but vulnerable to target leakage when trained on synthetic rule-labeled tables.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-2"
                >
                  <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                  <p className="text-slate-400 leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>

            {/* Comparison Table */}
            <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800/80">
                <h2 className="text-sm font-semibold text-white">
                  Comparison: Manual vs. Metadata-Based Legal Workflows
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0B101B] border-b border-slate-800/80 text-slate-400">
                      <th className="py-2.5 px-4 font-medium">Dimension</th>
                      <th className="py-2.5 px-4 font-medium">Manual Document Workflow</th>
                      <th className="py-2.5 px-4 font-medium">Metadata-Based Workflow (DiscoSynth AI)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {[
                      ['Throughput', 'Slow; linear in human reading hours', 'High; processes 1,000 records in milliseconds'],
                      ['Consistency', 'Varies across reviewers and fatigue levels', '100% deterministic and reproducible with seeds'],
                      ['Auditability', 'Subjective notes; difficult to trace scoring', 'Every +2, +1, and -1 contribution is explicitly logged'],
                      ['Filtering & Sorting', 'Manual folder traversal', 'Instant multi-facet queries across 11 columns'],
                      ['Contextual Nuance', 'High (human attorney comprehension)', 'Low (metadata-only; requires human verification)'],
                      ['Academic Privacy', 'Blocked by real client confidentiality', 'Zero privacy risk via synthetic metadata generation'],
                    ].map(([dim, manual, meta]) => (
                      <tr key={dim}>
                        <td className="py-2.5 px-4 font-semibold text-white">{dim}</td>
                        <td className="py-2.5 px-4 text-slate-400">{manual}</td>
                        <td className="py-2.5 px-4 text-blue-200">{meta}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'proposed-system':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 04</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">Proposed System</h1>
            </header>
            <p className="text-sm text-slate-300 leading-relaxed">
              DiscoSynth AI proposes a modular synthetic metadata generation and deterministic
              relevance classification workflow designed specifically for transparent academic
              engineering. To uphold strict scientific accuracy, implemented capabilities are
              explicitly separated from unimplemented future proposals.
            </p>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="p-6 rounded-xl bg-emerald-500/6 border border-emerald-500/25 space-y-3">
                <h2 className="text-sm font-semibold text-emerald-300">
                  Implemented in Supplied Prototype
                </h2>
                <ul className="space-y-2 text-xs text-slate-200 list-disc pl-4">
                  <li>Validated synthetic metadata generation (1–1,000 records, reproducible seeds).</li>
                  <li>Six legal categories with exact Case_Related probabilities (0.65–0.95) and email-only 25% Privilege_Flag.</li>
                  <li>Deterministic rule-based relevance scoring engine (threshold &gt;= 2) with full decision traces.</li>
                  <li>11-column structured Pandas DataFrame schema and live dynamic summary statistics.</li>
                  <li>RFC-4180 CSV and JSON export plus deployable Python/Flask source code in <code className="font-mono">/backend</code>.</li>
                  <li>Live executable 12-case validation test suite.</li>
                </ul>
              </div>
              <div className="p-6 rounded-xl bg-amber-500/6 border border-amber-500/25 space-y-3">
                <h2 className="text-sm font-semibold text-amber-300">
                  Not Demonstrated in Supplied Implementation (Future Scope)
                </h2>
                <ul className="space-y-2 text-xs text-slate-300 list-disc pl-4">
                  <li>Optical Character Recognition (OCR) for scanned paper filings or image exhibits.</li>
                  <li>Real PDF, DOCX, or MSG file ingestion and binary document parsing.</li>
                  <li>Automatic metadata extraction from raw unstructured legal prose.</li>
                  <li>Production-deployed standalone Flask cloud cluster with persistent SQL/NoSQL storage.</li>
                  <li>Production legal classification or legally binding privilege review.</li>
                </ul>
              </div>
            </div>
          </div>
        );

      case 'requirements-analysis':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 05</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Requirements Analysis
              </h1>
            </header>
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-4">
                <h2 className="text-base font-semibold text-white">Functional Requirements</h2>
                <div className="space-y-3 text-xs">
                  {[
                    ['FR-01 Record Count Input', 'Accept integer batch size from 1 to 1,000 plus optional random seed.'],
                    ['FR-02 Input Validation', 'Reject zero, negative values, non-integers, and counts > 1,000 cleanly.'],
                    ['FR-03 Category Selection', 'Sample uniformly across all six defined legal document categories.'],
                    ['FR-04 Metadata Generation', 'Synthesize ID, Sender, Recipient, 3-year Date, Confidentiality, 3 unique Keywords, and File_Size_KB (50–5,000).'],
                    ['FR-05 Case-Related Flag', 'Assign boolean Case_Related according to exact category probability (0.65–0.95).'],
                    ['FR-06 Privilege Flag', 'Evaluate 25% privilege probability exclusively for Email records; False otherwise.'],
                    ['FR-07 Rule Classification', 'Calculate deterministic additive score and classify Relevant (>= 2) vs Not Relevant (< 2).'],
                    ['FR-08 Live Summary Analytics', 'Dynamically compute counts, percentages, category breakdowns, and mean file size.'],
                    ['FR-09 Structured Export', 'Export exact 11-column datasets to CSV and JSON files.'],
                  ].map(([title, desc]) => (
                    <div key={title} className="pb-2.5 border-b border-slate-800/60 last:border-0">
                      <p className="font-mono font-semibold text-blue-300">{title}</p>
                      <p className="text-slate-400 mt-0.5">{desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-4">
                <h2 className="text-base font-semibold text-white">Non-Functional Requirements</h2>
                <div className="space-y-3 text-xs">
                  {[
                    ['NFR-01 Usability', 'Clean, responsive interface with accessible focus rings, clear labels, and zero-latency interactive feedback.'],
                    ['NFR-02 Reliability', 'Strict input validation and deterministic scoring guarantee consistent outputs with zero crashes on edge inputs.'],
                    ['NFR-03 Maintainability', 'Modular separation of core generation logic, classifier rules, REST API endpoints, and UI components.'],
                    ['NFR-04 Portability', 'Standard Python 3 + Pandas/Flask backend and browser-standard React/TypeScript frontend run cross-platform.'],
                    ['NFR-05 Privacy', 'Zero real personal data or authentic legal records are ingested, stored, or transmitted.'],
                    ['NFR-06 Reproducibility', 'Explicit numeric random seeds allow faculty and students to regenerate identical datasets on demand.'],
                  ].map(([title, desc]) => (
                    <div key={title} className="pb-2.5 border-b border-slate-800/60 last:border-0">
                      <p className="font-mono font-semibold text-violet-300">{title}</p>
                      <p className="text-slate-400 mt-0.5">{desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 'system-architecture':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 06</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Interactive System Architecture
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Click any component in the 10-stage pipeline or the distinct downstream ML
                evaluation workflow to inspect its exact inputs, outputs, and responsibilities.
              </p>
            </header>
            <InteractiveArchitectureDiagram />
          </div>
        );

      case 'dataset-design':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 07</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">Dataset Design</h1>
            </header>

            <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800/80">
                <h2 className="text-sm font-semibold text-white">
                  Six Legal Document Categories, Probabilities &amp; Keyword Pools
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0B101B] border-b border-slate-800/80 text-slate-400">
                      <th className="py-2.5 px-4 font-medium">Category</th>
                      <th className="py-2.5 px-4 font-medium text-right">Case Prob.</th>
                      <th className="py-2.5 px-4 font-medium">Domain Keyword Bank (3 sampled uniquely)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {DOCUMENT_CATEGORIES.map((c) => (
                      <tr key={c.name}>
                        <td className="py-2.5 px-4 font-semibold text-white whitespace-nowrap">
                          {c.name}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-right text-blue-300">
                          {c.caseProbability.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-slate-400">
                          {c.keywords.join(', ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800/80">
                <h2 className="text-sm font-semibold text-white">
                  Complete 11-Column Interactive Metadata Dictionary
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0B101B] border-b border-slate-800/80 text-slate-400">
                      <th className="py-2.5 px-3 font-medium">Field</th>
                      <th className="py-2.5 px-3 font-medium">Type</th>
                      <th className="py-2.5 px-3 font-medium">Example</th>
                      <th className="py-2.5 px-3 font-medium">Generation Mechanism</th>
                      <th className="py-2.5 px-3 font-medium">Why Required</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {FULL_METADATA_DICT.map((row) => (
                      <tr key={row.field}>
                        <td className="py-2.5 px-3 font-mono text-blue-300 whitespace-nowrap">
                          {row.field}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-400 whitespace-nowrap">
                          {row.dtype}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-200">{row.example}</td>
                        <td className="py-2.5 px-3 text-slate-300">{row.generation}</td>
                        <td className="py-2.5 px-3 text-slate-400">{row.purpose}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Sample Synthetic Table */}
            <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">
                  Sample Synthetic Dataset Table (Seed 2026 · Clearly Labelled Synthetic)
                </h2>
                <span className="text-[11px] text-amber-300">Synthetic Examples Only</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-[#0B101B] border-b border-slate-800/80 text-slate-400">
                      <th className="py-2 px-3">Document_ID</th>
                      <th className="py-2 px-3">Document_Type</th>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Conf.</th>
                      <th className="py-2 px-3">Keywords</th>
                      <th className="py-2 px-3 text-right">KB</th>
                      <th className="py-2 px-3">Case</th>
                      <th className="py-2 px-3">Priv.</th>
                      <th className="py-2 px-3">Class</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {SAMPLE_DATASET_ROWS.map((r) => (
                      <tr key={r.Document_ID}>
                        <td className="py-2 px-3 text-blue-300">{r.Document_ID}</td>
                        <td className="py-2 px-3 font-sans text-slate-200">{r.Document_Type}</td>
                        <td className="py-2 px-3 text-slate-400">{r.Date}</td>
                        <td className="py-2 px-3 font-sans text-slate-300">{r.Confidentiality}</td>
                        <td className="py-2 px-3 font-sans text-slate-400">{r.Keywords}</td>
                        <td className="py-2 px-3 text-right text-slate-300">{r.File_Size_KB}</td>
                        <td className="py-2 px-3 text-slate-300">{String(r.Case_Related)}</td>
                        <td className="py-2 px-3 text-slate-300">{String(r.Privilege_Flag)}</td>
                        <td
                          className={`py-2 px-3 font-sans font-semibold ${
                            r.Classification === 'Relevant' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {r.Classification}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'methodology':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 08</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">Methodology</h1>
            </header>
            <p className="text-sm text-slate-300 leading-relaxed">
              The DiscoSynth AI pipeline follows a ten-phase deterministic construction methodology
              guaranteeing schema conformance, statistical calibration, and full traceability.
            </p>
            <div className="grid md:grid-cols-2 gap-3 text-xs">
              {[
                ['1. Input Validation', 'Verify integer count n satisfies 1 <= n <= 1000; initialize optional random seed.'],
                ['2. Category Selection', 'Draw Document_Type uniformly from the six legal categories.'],
                ['3. Probability-Based Sampling', 'Sample Case_Related via Bernoulli trial with category-specific probability p.'],
                ['4. Privilege Evaluation', 'If Document_Type is Email, draw Privilege_Flag with p = 0.25; else False.'],
                ['5. Keyword Selection', 'Sample 3 unique domain keywords without replacement from the category pool.'],
                ['6. Metadata Construction', 'Generate Document_ID, synthetic Sender/Recipient emails, 3-year Date, Confidentiality, and File_Size_KB.'],
                ['7. Deterministic Scoring', 'Compute additive integer score starting at 0 using explicit weights (+2, +1, -1).'],
                ['8. Binary Classification', 'Map score >= 2 to "Relevant" and score < 2 to "Not Relevant".'],
                ['9. DataFrame Assembly & Summary', 'Construct n × 11 Pandas DataFrame and compute live aggregate counts/means.'],
                ['10. Export Serialization', 'Write RFC-4180 CSV (index=False) or structured JSON download.'],
              ].map(([step, desc]) => (
                <div key={step} className="p-4 rounded-lg bg-[#0E1420] border border-slate-800/80">
                  <p className="font-semibold text-white">{step}</p>
                  <p className="mt-1 text-slate-400 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>

            <div>
              <h2 className="text-sm font-semibold text-white mb-2.5">
                Structured Algorithm Pseudocode
              </h2>
              <pre className="p-5 rounded-xl bg-[#080B12] border border-slate-800/80 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">{`ALGORITHM GenerateAndClassifyLegalMetadata(n, seed):
  INPUT:  n (integer record count), seed (optional integer)
  OUTPUT: DataFrame D with 11 columns, Summary S, CSV Artifact

  1. IF NOT IsInteger(n) OR n < 1 OR n > 1000 THEN
       RAISE ValidationError("Record count must be between 1 and 1,000")
  2. IF seed IS NOT NULL THEN
       SeedGenerators(random, numpy, faker, seed)
  3. Initialize Records ← EmptyList()
  4. FOR i ← 1 TO n DO
       cat  ← UniformChoice(CATEGORIES)
       p    ← CASE_PROBABILITY[cat]
       case ← BernoulliDraw(p)
       priv ← (UniformFloat(0, 1) < 0.25) IF cat == "Email" ELSE FALSE
       kws  ← SampleWithoutReplacement(KEYWORD_BANK[cat], 3)
       size ← UniformInt(50, 5000)
       dt   ← UniformDate(Today - 3 years, Today)
       conf ← UniformChoice(["Low", "Medium", "High"])

       score ← 0
       IF case == TRUE THEN score ← score + 2
       IF cat IN {"Court Filing", "Evidence", "Legal Notice"} THEN score ← score + 2
       ELSE IF cat IN {"Contract", "Financial Record"} THEN score ← score + 1
       IF priv == TRUE THEN score ← score - 1

       label ← "Relevant" IF score >= 2 ELSE "Not Relevant"
       Append(Records, {DOC-i, cat, sender, recipient, dt, conf, kws, size, case, priv, label})
  5. D ← BuildDataFrame(Records, columns=SCHEMA_11)
  6. S ← ComputeSummaryMetrics(D)
  7. RETURN (D, S)`}</pre>
            </div>
          </div>
        );

      case 'algorithms':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 09 · Section 9.1</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Core Algorithms &amp; Complexity Analysis
              </h1>
            </header>
            <div className="grid md:grid-cols-2 gap-5 text-xs">
              <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-2">
                <h2 className="text-sm font-semibold text-white">
                  1. Synthetic Metadata Synthesis — O(n) Time
                </h2>
                <p className="text-slate-400 leading-relaxed">
                  Each of the <code className="font-mono text-blue-300">n</code> rows performs a
                  constant number of O(1) dictionary lookups, Bernoulli draws, and 3-element keyword
                  sampling from fixed 10-term banks. Total generation complexity is strictly linear:
                  <code className="font-mono text-blue-300"> O(n)</code> time and{' '}
                  <code className="font-mono text-blue-300">O(n)</code> memory.
                </p>
              </div>
              <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-2">
                <h2 className="text-sm font-semibold text-white">
                  2. Deterministic Relevance Scoring — O(1) Per Record
                </h2>
                <p className="text-slate-400 leading-relaxed">
                  Evaluates three constant-time membership/boolean checks and compares the sum
                  against threshold <code className="font-mono text-blue-300">2</code>:
                </p>
                <p className="font-mono text-blue-300 pt-1">
                  Score = 2·I(Case) + W(Type) - 1·I(Privilege)
                </p>
              </div>
            </div>
            <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80">
              <h2 className="text-sm font-semibold text-white mb-3">
                Complete State Space Truth Table (Every Possible Input Combination)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-sans">
                      <th className="py-2 pr-3">Category Tier</th>
                      <th className="py-2 px-3">Case_Related</th>
                      <th className="py-2 px-3">Privilege_Flag</th>
                      <th className="py-2 px-3 text-right">Score</th>
                      <th className="py-2 pl-3">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {[
                      ['Court Filing / Evidence / Legal Notice (+2)', 'True', 'False', '+4', 'Relevant'],
                      ['Court Filing / Evidence / Legal Notice (+2)', 'False', 'False', '+2', 'Relevant'],
                      ['Contract / Financial Record (+1)', 'True', 'False', '+3', 'Relevant'],
                      ['Contract / Financial Record (+1)', 'False', 'False', '+1', 'Not Relevant'],
                      ['Email (+0)', 'True', 'False', '+2', 'Relevant'],
                      ['Email (+0)', 'True', 'True', '+1', 'Not Relevant'],
                      ['Email (+0)', 'False', 'False', '0', 'Not Relevant'],
                      ['Email (+0)', 'False', 'True', '-1', 'Not Relevant'],
                    ].map(([tier, c, p, sc, out], i) => (
                      <tr key={i}>
                        <td className="py-2 pr-3 font-sans text-slate-200">{tier}</td>
                        <td className="py-2 px-3 text-slate-300">{c}</td>
                        <td className="py-2 px-3 text-slate-300">{p}</td>
                        <td className="py-2 px-3 text-right text-white font-semibold">{sc}</td>
                        <td
                          className={`py-2 pl-3 font-sans font-medium ${
                            out === 'Relevant' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {out}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'flowcharts':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 09 · Section 9.2</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Interactive System Flowcharts (All 7 Processes)
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Select any of the seven algorithmic workflows below to inspect its structured
                decision paths and accompanying explanation.
              </p>
            </header>
            <InteractiveFlowcharts />
          </div>
        );

      case 'implementation':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 10</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Implementation Details &amp; Technology Roles
              </h1>
            </header>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                ['Python', 'Core implementation language powering modular generator, classifier, analytics, and exporter scripts.'],
                ['Pandas', 'Constructs the structured 11-column DataFrame, computes frequency/mean summaries, and serializes RFC-4180 CSV files.'],
                ['NumPy', 'Executes probability-weighted Bernoulli draws via np.random.choice([True, False], p=[prob, 1-prob]).'],
                ['Random', 'Standard library PRNG driving uniform category selection, confidentiality, file sizes (50–5,000 KB), privilege rolls, and unique keyword sampling.'],
                ['Faker', 'Generates privacy-safe synthetic email addresses and random dates within the 3-year lookback horizon.'],
                ['Scikit-learn', 'Listed dependency for the separate downstream model evaluation stage (train/test split & metrics). No unverified training code is fabricated.'],
                ['Flask', 'Listed backend dependency provided as a deployable REST API component in /backend/app.py for standalone Python hosting.'],
                ['Joblib', 'Listed dependency for serializing and persisting trained ML models when downstream modeling is deployed.'],
                ['Gunicorn', 'Listed production WSGI HTTP server dependency for serving the Flask application cleanly across worker processes.'],
              ].map(([name, role]) => (
                <div key={name} className="p-4 rounded-xl bg-[#0E1420] border border-slate-800/80">
                  <p className="font-semibold text-white text-sm">{name}</p>
                  <p className="mt-1.5 text-slate-400 leading-relaxed">{role}</p>
                </div>
              ))}
            </div>

            {/* Live Deployable Python/Flask Source Code Inspector */}
            <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Deployable Python / Flask Backend &amp; Pytest Source Viewer
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Actual source files bundled in <code className="font-mono">/backend</code> and{' '}
                    <code className="font-mono">/tests</code>
                  </p>
                </div>
                {activeBackendFile && (
                  <button
                    type="button"
                    onClick={() => handleCopyCode(activeBackendFile)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#151E30] hover:bg-[#1C2840] border border-slate-700/80 rounded-lg cursor-pointer self-start"
                  >
                    {copiedFile === activeBackendFile.path ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Source</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {backendFiles.length > 0 && (
                <div className="px-5 py-2.5 bg-[#0B101B] border-b border-slate-800/80 flex flex-wrap gap-1.5">
                  {backendFiles.map((file) => (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedFile(file.path)}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded-md transition-colors cursor-pointer ${
                        selectedFile === file.path
                          ? 'bg-blue-600 text-white'
                          : 'bg-[#131B2B] text-slate-400 hover:text-white'
                      }`}
                    >
                      {file.path}
                    </button>
                  ))}
                </div>
              )}

              <pre className="p-5 bg-[#080B12] text-xs font-mono text-slate-200 overflow-x-auto max-h-[440px] leading-relaxed">
                {activeBackendFile
                  ? activeBackendFile.content
                  : 'Loading Python backend source files...'}
              </pre>
            </div>
          </div>
        );

      case 'dataset-generation':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-blue-400">Chapter 11</p>
                <h1 className="mt-1 font-display text-3xl font-bold text-white">
                  Dataset Generation and Output
                </h1>
              </div>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer self-start"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download 50-Row Sample CSV (Seed 2026)</span>
              </button>
            </header>

            <div className="grid md:grid-cols-2 gap-4 text-xs">
              {[
                ['Dataset Shape', 'Configurable n × 11 tabular structure where n in [1, 1000]. Every row contains all 11 non-null schema attributes.'],
                ['Summary Function', 'Computes live counts of Relevant vs Not Relevant records, category breakdown, confidentiality shares, privileged email counts, and mean File_Size_KB.'],
                ['CSV Export Format', 'Standard UTF-8 RFC-4180 CSV with index=False; comma-separated Keywords values are automatically quoted so Excel and Pandas parse cleanly.'],
                ['Seed Reproducibility', 'Supplying a numeric seed (e.g., 2026) guarantees identical records across repeated academic demonstrations and grading checks.'],
              ].map(([t, d]) => (
                <div key={t} className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80">
                  <h2 className="text-sm font-semibold text-white">{t}</h2>
                  <p className="mt-1.5 text-slate-400 leading-relaxed">{d}</p>
                </div>
              ))}
            </div>

            <pre className="p-5 rounded-xl bg-[#080B12] border border-slate-800/80 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">{`# Example Pandas Output Verification
>>> df = generate_dataset(record_count=1000, seed=2026)
>>> df.shape
(1000, 11)
>>> list(df.columns)
['Document_ID', 'Document_Type', 'Sender', 'Recipient', 'Date',
 'Confidentiality', 'Keywords', 'File_Size_KB', 'Case_Related',
 'Privilege_Flag', 'Classification']
>>> df.to_csv("discosynth_legal_metadata.csv", index=False)`}</pre>
          </div>
        );

      case 'classification':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 12 · Section 12.1</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Rule-Based vs. Machine-Learning Classification
              </h1>
            </header>
            <div className="grid md:grid-cols-2 gap-6 text-xs">
              <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-2.5">
                <h2 className="text-base font-semibold text-blue-300">
                  A. Rule-Based Classification (Implemented Live)
                </h2>
                <p className="text-slate-300 leading-relaxed">
                  Uses deterministic arithmetic rules defined ahead of time by domain logic: initial
                  score 0, +2 for Case_Related, +2 for Court Filing/Evidence/Legal Notice, +1 for
                  Contract/Financial Record, -1 for Privilege_Flag, with threshold Score &gt;= 2.
                </p>
                <p className="text-slate-400">
                  Strengths: 100% transparent, zero training data needed, instant auditability.
                </p>
              </div>
              <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-2.5">
                <h2 className="text-base font-semibold text-violet-300">
                  B. Machine-Learning Classification (Separate Evaluation Stage)
                </h2>
                <p className="text-slate-300 leading-relaxed">
                  Induces statistical decision boundaries from training data (800 records) and tests
                  generalization on unseen holdout records (200 records). Evaluated using Accuracy,
                  Precision, Recall, F1-Score, Support, and a Confusion Matrix.
                </p>
                <p className="text-slate-400">
                  Strengths: Scales to complex unstructured patterns when trained on genuine human
                  annotations.
                </p>
              </div>
            </div>
          </div>
        );

      case 'model-evaluation':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 12 · Section 12.2</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Model Evaluation Metrics &amp; Supplied Historical Results
              </h1>
            </header>
            <div className="p-4 rounded-xl bg-amber-500/8 border border-amber-500/25 text-xs text-amber-200/90 flex items-start gap-3">
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p>
                These figures represent the <strong>supplied historical experiment results</strong>{' '}
                (1,000 records: 800 training, 200 testing). No model name or unprovided training
                pipeline is invented.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {[
                ['Accuracy', '(TP + TN) / N', '200 / 200 = 100%'],
                ['Precision', 'TP / (TP + FP)', '169 / 169 = 1.00'],
                ['Recall', 'TP / (TP + FN)', '169 / 169 = 1.00'],
                ['F1-Score', '2·P·R / (P + R)', '1.00 (Support: 169 / 31)'],
              ].map(([m, f, v]) => (
                <div key={m} className="p-4 rounded-xl bg-[#0E1420] border border-slate-800/80">
                  <p className="font-semibold text-white">{m}</p>
                  <p className="mt-1 font-mono text-blue-300">{f}</p>
                  <p className="mt-1 font-mono text-emerald-400">{v}</p>
                </div>
              ))}
            </div>
            <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 text-xs font-mono space-y-2">
              <p className="font-sans text-sm font-semibold text-white">
                Supplied Confusion Matrix (n_test = 200)
              </p>
              <pre className="p-4 rounded-lg bg-[#080B12] text-slate-200">{`                Predicted Relevant   Predicted Not Relevant
Actual Relevant         169                     0
Actual Not Relevant       0                    31`}</pre>
            </div>
          </div>
        );

      case 'results-discussion':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 13</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Results and Critical Discussion
              </h1>
            </header>
            <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
              <p>
                The supplied historical evaluation reports <strong>100% test accuracy</strong> on
                200 holdout records (169 Relevant, 31 Not Relevant) with zero false positives and
                zero false negatives. While visually clean as a pipeline verification milestone, a
                rigorous engineering review requires interpreting this result with caution.
              </p>
              <div className="grid md:grid-cols-2 gap-4 text-xs">
                <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-2">
                  <h2 className="text-sm font-semibold text-white">
                    Impact of Rule-Generated Labels &amp; Target Leakage
                  </h2>
                  <p className="text-slate-400 leading-relaxed">
                    Because <code className="font-mono text-blue-300">Classification</code> is a
                    deterministic function of <code className="font-mono text-blue-300">Document_Type</code>,{' '}
                    <code className="font-mono text-blue-300">Case_Related</code>, and{' '}
                    <code className="font-mono text-blue-300">Privilege_Flag</code>, a classifier
                    trained on those same columns merely memorizes the exact linear rule boundary.
                    A model learning the same rules used to create the labels does <strong>not</strong>{' '}
                    prove real-world legal understanding.
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-2">
                  <h2 className="text-sm font-semibold text-white">
                    Synthetic vs. Real-World E-Discovery Performance
                  </h2>
                  <p className="text-slate-400 leading-relaxed">
                    In genuine litigation, Case_Related is unknown prior to review, text contains
                    ambiguity and OCR noise, and legal experts sometimes disagree on borderline
                    relevance. Real-world legal ML benchmarks typically exhibit F1 scores well below
                    1.00 and require human-reviewed ground truth.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      case 'testing':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-blue-400">Chapter 14</p>
                <h1 className="mt-1 font-display text-3xl font-bold text-white">
                  Testing and Live Validation Suite
                </h1>
                <p className="mt-1.5 text-xs text-slate-400">
                  Tests remain marked &ldquo;Not Executed&rdquo; until you run the live validation
                  suite against the actual backend generator, classifier, and CSV exporter.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunLiveTests}
                disabled={testRunning}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 self-start"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{testRunning ? 'Executing 12 Test Cases...' : 'Run Live Validation Suite'}</span>
              </button>
            </header>

            {testError && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {testError}
              </div>
            )}

            {testRun && (
              <div className="p-4 rounded-xl bg-[#0E1420] border border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-4 font-mono tabular-nums">
                  <span className="text-emerald-400 font-semibold">
                    Passed: {testRun.passed} / {testRun.total}
                  </span>
                  <span className={testRun.failed > 0 ? 'text-rose-400 font-semibold' : 'text-slate-400'}>
                    Failed: {testRun.failed}
                  </span>
                </div>
                <span className="text-slate-400 font-mono">
                  Executed live at {new Date(testRun.executedAt).toLocaleTimeString()}
                </span>
              </div>
            )}

            <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0B101B] border-b border-slate-800/80 text-slate-400">
                      <th className="py-3 px-4 font-medium">ID</th>
                      <th className="py-3 px-4 font-medium">Test Case</th>
                      <th className="py-3 px-4 font-medium">Expected Outcome</th>
                      <th className="py-3 px-4 font-medium">Live Status</th>
                      <th className="py-3 px-4 font-medium">Measured Output</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {TEST_CASE_SPECS.map((spec) => {
                      const live = testRun?.results.find((r) => r.id === spec.id);
                      return (
                        <tr key={spec.id}>
                          <td className="py-3 px-4 font-mono text-blue-300 whitespace-nowrap">
                            {spec.id}
                          </td>
                          <td className="py-3 px-4 font-medium text-white whitespace-nowrap">
                            {spec.name}
                          </td>
                          <td className="py-3 px-4 text-slate-400">{spec.expected}</td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {!live ? (
                              <span className="inline-flex items-center gap-1.5 text-slate-500">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Not Executed</span>
                              </span>
                            ) : live.status === 'passed' ? (
                              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Passed ({live.durationMs}ms)</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-rose-400 font-semibold">
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Failed</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">
                            {live ? live.actualOutput : '— Run suite to verify'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'security-ethics':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 15 · Section 15.1</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Security, Privacy and Legal Ethics
              </h1>
            </header>
            <div className="p-5 rounded-xl bg-amber-500/8 border border-amber-500/25 flex items-start gap-3 text-xs text-amber-100/90">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="text-amber-300">Mandatory Legal Ethics Statement:</strong> A
                randomly generated <code className="font-mono">Privilege_Flag</code> in DiscoSynth
                AI is strictly a synthetic experimental variable—it is <strong>never</strong> a
                genuine attorney-client privilege determination or legal advice.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-4 text-xs">
              {[
                ['Zero Real PII Exposure', 'All email addresses, dates, keywords, and identifiers are fabricated programmatically to eliminate personal data risk.'],
                ['Confidentiality Metadata Governance', 'Confidentiality tiers (Low, Medium, High) illustrate classification labeling; real deployments require encryption at rest and in transit.'],
                ['Risk of False Negatives', 'In real discovery, falsely marking a Relevant document as Not Relevant can lead to withholding critical evidence and judicial sanctions.'],
                ['Risk of False Positives & Privilege Waiver', 'Falsely releasing a privileged communication to opposing counsel can legally waive privilege; qualified human attorneys must verify all triage outputs.'],
              ].map(([title, body]) => (
                <div key={title} className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80">
                  <h2 className="text-sm font-semibold text-white">{title}</h2>
                  <p className="mt-1.5 text-slate-400 leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'limitations':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 15 · Section 15.2</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                System Limitations
              </h1>
            </header>
            <div className="space-y-3 text-xs">
              {[
                ['Metadata-Only Representation', 'The system evaluates structured metadata fields and does not read full-text legal clauses, exhibits, or embedded attachments.'],
                ['Rigid Deterministic Rules', 'Additive rule weights cannot adapt to jurisdiction-specific nuances, sarcasm, implicit agreements, or unusual case facts.'],
                ['Synthetic Distribution Assumptions', 'Uniform category sampling and fixed Case_Related probabilities approximate—but do not capture—complex real-world litigation distributions.'],
                ['No OCR or Native File Parsing', 'Scanned PDFs, DOCX contracts, and PST/MBOX email archives are not ingested in the current prototype.'],
                ['Historical ML Target Leakage', 'Training supervised classifiers directly on rule-generated labels demonstrates feature consistency rather than genuine legal reasoning.'],
              ].map(([title, body], idx) => (
                <div
                  key={title}
                  className="p-4 rounded-xl bg-[#0E1420] border border-slate-800/80 flex items-start gap-3"
                >
                  <span className="font-mono text-amber-400 font-semibold">0{idx + 1}.</span>
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="mt-1 text-slate-400 leading-relaxed">{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'future-enhancements':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 16 · Section 16.1</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Future Enhancements
              </h1>
            </header>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                ['Production Flask API', 'Deploy the bundled Flask + Gunicorn service behind HTTPS with rate limiting and OpenAPI specifications.'],
                ['Database Integration', 'Persist datasets, matter workspaces, and classification histories in PostgreSQL or MongoDB.'],
                ['PDF / DOCX Ingestion', 'Parse real document headers, bodies, and embedded metadata via PyPDF2, python-docx, and Tika.'],
                ['OCR Pipeline', 'Integrate Tesseract or cloud vision OCR to digitize scanned exhibits and signed paper filings.'],
                ['Text-Based ML Classification', 'Train legal NLP models on attorney-annotated full-text corpora without synthetic target leakage.'],
                ['Model Versioning & Registry', 'Track model artifacts via MLflow or Joblib with reproducible evaluation benchmarks.'],
                ['Authentication & RBAC', 'Enforce role-based permissions for Legal Reviewers, Matter Admins, and External Auditors.'],
                ['Immutable Audit Trails', 'Record cryptographic logs of every document review, privilege override, and dataset export.'],
                ['Real Metadata Extraction', 'Automatically extract email MIME headers, PDF authors, and cryptographic SHA-256 hashes.'],
              ].map(([t, d]) => (
                <div key={t} className="p-4 rounded-xl bg-[#0E1420] border border-slate-800/80">
                  <p className="text-sm font-semibold text-white">{t}</p>
                  <p className="mt-1.5 text-slate-400 leading-relaxed">{d}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'conclusion':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Chapter 16 · Section 16.2</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">Conclusion</h1>
            </header>
            <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-4 text-sm text-slate-300 leading-relaxed">
              <p>
                DiscoSynth AI achieves its academic engineering objectives by delivering a complete,
                reproducible synthetic legal metadata generator (1–1,000 records across 11 strict
                columns), an auditable deterministic rule-based relevance classifier, live dynamic
                analytics, structured CSV/JSON export, and an interactive 16-chapter technical
                documentation centre.
              </p>
              <p>
                Equally important, the project upholds rigorous computer science transparency: it
                clearly distinguishes deterministic rules from machine learning, isolates supplied
                historical evaluation outputs ([[169, 0], [0, 31]]) from live generated statistics,
                openly examines target leakage, and maps a realistic engineering path toward future
                OCR, full-text NLP, and human-verified legal discovery systems.
              </p>
            </div>
          </div>
        );

      case 'references':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">References</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Official Technical Documentation References
              </h1>
            </header>
            <div className="space-y-3">
              {OFFICIAL_REFERENCES.map((ref, idx) => (
                <a
                  key={ref.url}
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[#0E1420] border border-slate-800/80 hover:border-blue-500/50 transition-colors group"
                >
                  <div>
                    <p className="text-sm font-semibold text-white group-hover:text-blue-300 transition-colors">
                      [{idx + 1}] {ref.title}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">{ref.description}</p>
                    <p className="text-xs font-mono text-blue-400 mt-1.5">{ref.url}</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-blue-400 shrink-0 mt-1" />
                </a>
              ))}
            </div>
          </div>
        );

      case 'appendix':
        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-slate-800/80">
              <p className="text-xs font-mono text-blue-400">Appendix</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white">
                Appendix: Repository Layout &amp; Local Python/Flask Deployment Guide
              </h1>
            </header>
            <pre className="p-5 rounded-xl bg-[#080B12] border border-slate-800/80 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">{`DiscoSynth AI Project Structure
├── server.ts                  # Live Express API & Vite full-stack server (Port 3000)
├── src/
│   ├── lib/legalEngine.ts     # Shared deterministic generator, rule scorer & live test runner
│   ├── services/api.ts        # Frontend REST integration layer
│   ├── components/            # Interactive Architecture, 7 Flowcharts, Record Inspector
│   ├── pages/                 # Overview, Workspace, Generator, Explorer, Classifier,
│   │                          # Analytics, Model Evaluation, Documentation, Learn, Presentation, About
│   └── data/                  # Learning Cards, 14 Slides + Speaker Notes, Viva Q&A
├── backend/                   # Standalone Deployable Python / Flask Backend
│   ├── app.py                 # Flask REST endpoints (/api/dataset/generate, /api/classify, /api/dataset/export)
│   ├── generator.py           # Pandas / NumPy / Faker synthetic metadata generator
│   ├── classifier.py          # Deterministic rule-based scoring engine
│   ├── analytics.py           # Pandas dataset summary aggregations
│   ├── exporter.py            # RFC-4180 CSV exporter
│   └── requirements.txt       # Python dependencies (flask, pandas, numpy, faker, scikit-learn, joblib, gunicorn)
└── tests/
    ├── test_generator.py      # Pytest validation for counts, bounds, keywords & privilege rule
    ├── test_classifier.py     # Pytest verification for Examples A, B, C & boundary scores
    └── test_export.py         # Pytest verification for 11-column CSV export

# Running the Deployable Python/Flask Backend Locally:
cd backend
pip install -r requirements.txt
gunicorn -w 2 -b 0.0.0.0:5000 app:app

# Running the Python Unit Tests:
pytest tests/`}</pre>
          </div>
        );
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row min-h-[calc(100vh-4rem)]">
      {/* Structured 23-Item Documentation Sidebar */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#0A0E17] p-4 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto">
        <p className="text-xs font-semibold text-white px-2 mb-3">
          Project Documentation (23 Topics)
        </p>
        <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0">
          {DOC_SECTIONS.map((sec) => {
            const isActive = sec.id === activeId;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveId(sec.id)}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-blue-600/20 text-blue-300 font-semibold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                }`}
              >
                <span className="font-mono text-[10px] text-slate-500 w-6 shrink-0">
                  {sec.chapter}
                </span>
                <span className="truncate">{sec.title}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Documentation Content Viewport */}
      <article className="flex-1 p-6 lg:p-10 max-w-4xl">
        {renderSection()}

        {/* Prev / Next Chapter Navigation */}
        <div className="mt-12 pt-6 border-t border-slate-800/80 flex items-center justify-between gap-4">
          {prevSection ? (
            <button
              type="button"
              onClick={() => setActiveId(prevSection.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E1420] hover:bg-[#151E30] border border-slate-800/80 text-xs text-slate-200 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-slate-400" />
              <div className="text-left">
                <span className="block text-[10px] text-slate-500">Previous</span>
                <span className="font-medium">{prevSection.title}</span>
              </div>
            </button>
          ) : (
            <div />
          )}

          {nextSection && (
            <button
              type="button"
              onClick={() => setActiveId(nextSection.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E1420] hover:bg-[#151E30] border border-slate-800/80 text-xs text-slate-200 cursor-pointer"
            >
              <div className="text-right">
                <span className="block text-[10px] text-slate-500">Next</span>
                <span className="font-medium">{nextSection.title}</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          )}
        </div>
      </article>
    </div>
  );
}
