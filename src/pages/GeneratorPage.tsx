import { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Download,
  Play,
  FileJson,
  Eye,
  Shuffle,
} from 'lucide-react';
import {
  DOCUMENT_CATEGORIES,
  type LegalDocumentRecord,
} from '../lib/legalEngine';

interface GeneratorPageProps {
  records: LegalDocumentRecord[];
  seedUsed: number | null;
  executionMs: number | null;
  isGenerating: boolean;
  errorMessage: string | null;
  onGenerate: (count: number, seed?: number) => Promise<void>;
  onExport: (format: 'csv' | 'json') => void;
  onInspectRecord: (record: LegalDocumentRecord) => void;
}

const GENERATION_STEPS = [
  'The user provides the requested record count (validated between 1 and 1,000 inclusive).',
  'The system validates the integer count and rejects boundary violations such as 0 or 1,001.',
  'A document category is selected uniformly at random from the 6 legal categories.',
  'Associated metadata fields are generated: sequential unique Document_ID, synthetic Sender/Recipient emails, a date within the preceding 3 years, confidentiality level (Low/Medium/High), and file size (50–5,000 KB).',
  'Case_Related boolean status is sampled using the category-specific probability (0.65 for Email up to 0.95 for Court Filing and Evidence).',
  'Privilege_Flag is evaluated exclusively for Email records with a 25% probability; all other document types receive False.',
  'Three unique domain keywords are sampled without replacement from the selected category keyword bank.',
  'The deterministic relevance score is calculated starting at 0, adding category and case weights, subtracting 1 if privileged, and comparing against threshold >= 2.',
  'The completed 11-field record is appended to the in-memory dataset collection.',
  'The final dataset is structured into a tabular DataFrame schema (11 columns) ready for live summary analytics and RFC-4180 CSV export.',
];

const METADATA_DICTIONARY = [
  { field: 'Document_ID', type: 'String', range: 'DOC-0001 .. DOC-1000', rule: 'Sequential unique identifier per batch' },
  { field: 'Document_Type', type: 'Categorical', range: '6 legal classes', rule: 'Uniform random selection across categories' },
  { field: 'Sender', type: 'String (Email)', range: 'Synthetic address', rule: 'Faker / synthetic legal domain address' },
  { field: 'Recipient', type: 'String (Email)', range: 'Synthetic address', rule: 'Distinct synthetic email address' },
  { field: 'Date', type: 'ISO Date', range: 'Today - 3 years .. Today', rule: 'Uniform date sampling within 3-year window' },
  { field: 'Confidentiality', type: 'Categorical', range: 'Low, Medium, High', rule: 'Random sensitivity assignment' },
  { field: 'Keywords', type: 'String (CSV)', range: '3 unique terms', rule: '3 distinct category-matched terms without replacement' },
  { field: 'File_Size_KB', type: 'Integer', range: '50 – 5,000', rule: 'Uniform integer sampling in kilobytes' },
  { field: 'Case_Related', type: 'Boolean', range: 'True / False', rule: 'Bernoulli draw using category probability (0.65–0.95)' },
  { field: 'Privilege_Flag', type: 'Boolean', range: 'True / False', rule: '25% True for Email only; strictly False otherwise' },
  { field: 'Classification', type: 'Categorical', range: 'Relevant / Not Relevant', rule: 'Deterministic rule score >= 2 => Relevant' },
];

export function GeneratorPage({
  records,
  seedUsed,
  executionMs,
  isGenerating,
  errorMessage,
  onGenerate,
  onExport,
  onInspectRecord,
}: GeneratorPageProps) {
  const [countInput, setCountInput] = useState<string>('250');
  const [seedInput, setSeedInput] = useState<string>('2026');
  const [localError, setLocalError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [showHowGenerated, setShowHowGenerated] = useState<boolean>(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const parsedCount = Number(countInput);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 1000) {
      setLocalError('Record count must be a whole integer between 1 and 1,000 (e.g., 100 or 500).');
      return;
    }

    const parsedSeed = seedInput.trim() === '' ? undefined : Number(seedInput);
    if (parsedSeed !== undefined && (!Number.isFinite(parsedSeed) || Number.isNaN(parsedSeed))) {
      setLocalError('Optional random seed must be a valid integer.');
      return;
    }

    setProgress(28);
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev < 88 ? prev + 15 : prev));
    }, 80);

    try {
      await onGenerate(parsedCount, parsedSeed);
      setProgress(100);
    } finally {
      window.clearInterval(timer);
      window.setTimeout(() => setProgress(0), 600);
    }
  };

  const sampleRecord = records[0] || null;

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-[1440px] mx-auto">
      <div className="pb-6 border-b border-slate-800/80">
        <p className="text-xs text-slate-400">Synthetic Legal Metadata Engine · 11-Column Schema</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
          Synthetic Dataset Generator
        </h1>
        <p className="mt-2 text-sm text-slate-400 max-w-3xl">
          Generate reproducible synthetic legal metadata batches from 1 to 1,000 records using exact
          category case probabilities, email-only privilege sampling, and deterministic relevance
          scoring.
        </p>
      </div>

      {/* Synthetic Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/8 border border-amber-500/25 text-xs text-amber-200/90">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-amber-300">Academic Synthetic Data Disclosure:</strong> Every
          record generated by DiscoSynth AI is entirely synthetic and produced algorithmically for
          academic experimentation. This dataset does not represent real legal matters, authentic
          email addresses, or genuine legal privilege determinations.
        </p>
      </div>

      {/* Controls + Category Probability Reference */}
      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-5"
        >
          <div>
            <h2 className="text-sm font-semibold text-white">Generation Parameters</h2>
            <p className="text-xs text-slate-400 mt-1">
              Select batch size (1–1,000) and optional numeric seed for deterministic reproduction.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="record-count" className="text-xs font-medium text-slate-300">
                Record Count (1 – 1,000)
              </label>
              <span className="text-xs font-mono tabular-nums text-blue-400">{countInput || '0'} rows</span>
            </div>
            <input
              id="record-count"
              type="number"
              min={1}
              max={1000}
              value={countInput}
              onChange={(e) => setCountInput(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
            />
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[25, 100, 250, 500, 1000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCountInput(String(preset))}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md border transition-colors cursor-pointer ${
                    Number(countInput) === preset
                      ? 'bg-blue-600/20 border-blue-500/50 text-blue-300'
                      : 'bg-[#080B12] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="random-seed" className="text-xs font-medium text-slate-300">
                Optional Random Seed
              </label>
              <button
                type="button"
                onClick={() => setSeedInput(String(Math.floor(Math.random() * 899999) + 100000))}
                className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                <Shuffle className="w-3 h-3" />
                <span>Randomize Seed</span>
              </button>
            </div>
            <input
              id="random-seed"
              type="number"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              placeholder="Leave blank for random seed"
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#080B12] border border-slate-700/80 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {(localError || errorMessage) && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300"
            >
              {localError || errorMessage}
            </div>
          )}

          {progress > 0 && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                <span>Generating structured legal records...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              <span>{isGenerating ? 'Generating...' : 'Generate Dataset'}</span>
            </button>

            <button
              type="button"
              onClick={() => onExport('csv')}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-200 bg-[#151E30] hover:bg-[#1C2840] border border-slate-700/80 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </button>

            <button
              type="button"
              onClick={() => onExport('json')}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-200 bg-[#151E30] hover:bg-[#1C2840] border border-slate-700/80 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>Download JSON</span>
            </button>
          </div>

          {seedUsed !== null && (
            <div className="pt-3 border-t border-slate-800/70 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
              <span>Active batch: {records.length.toLocaleString()} rows</span>
              <span>·</span>
              <span>Seed: {seedUsed}</span>
              {executionMs !== null && (
                <>
                  <span>·</span>
                  <span>Runtime: {executionMs} ms</span>
                </>
              )}
            </div>
          )}
        </form>

        {/* Document Categories & Probabilities Table */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
          <h2 className="text-sm font-semibold text-white">
            Document Categories &amp; Sampling Probabilities
          </h2>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Exact academic specification governing category selection, Case_Related Bernoulli
            probabilities, and baseline classification weights.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800/80 text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Category</th>
                  <th className="py-2.5 px-3 font-medium text-right">Case Probability</th>
                  <th className="py-2.5 px-3 font-medium text-right">Rule Weight</th>
                  <th className="py-2.5 px-3 font-medium">Privilege Rule</th>
                  <th className="py-2.5 pl-3 font-medium">Sample Keywords</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <tr key={cat.name} className="hover:bg-slate-800/25">
                    <td className="py-3 pr-4 font-semibold text-slate-100 whitespace-nowrap">
                      {cat.name}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-right text-blue-300">
                      {cat.caseProbability.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-right text-slate-200">
                      +{cat.scoreWeight}
                    </td>
                    <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                      {cat.name === 'Email' ? '25% probability' : 'Always False'}
                    </td>
                    <td className="py-3 pl-3 text-slate-400 font-mono text-[11px]">
                      {cat.keywords.slice(0, 4).join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Dataset Preview Table */}
      <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Generated Dataset Preview</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              First 12 records of the current synthetic batch ({records.length.toLocaleString()}{' '}
              total rows · 11 columns)
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono">Click row to inspect</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800/80 bg-[#0B101B] text-slate-400">
                <th className="py-3 px-3 font-medium">Document_ID</th>
                <th className="py-3 px-3 font-medium">Document_Type</th>
                <th className="py-3 px-3 font-medium">Sender</th>
                <th className="py-3 px-3 font-medium">Date</th>
                <th className="py-3 px-3 font-medium">Confidentiality</th>
                <th className="py-3 px-3 font-medium">Keywords</th>
                <th className="py-3 px-3 font-medium text-right">Size KB</th>
                <th className="py-3 px-3 font-medium">Case</th>
                <th className="py-3 px-3 font-medium">Privilege</th>
                <th className="py-3 px-3 font-medium">Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {records.slice(0, 12).map((r) => (
                <tr
                  key={r.Document_ID}
                  onClick={() => onInspectRecord(r)}
                  className="hover:bg-slate-800/35 cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-3 font-mono tabular-nums text-blue-300">{r.Document_ID}</td>
                  <td className="py-2.5 px-3 text-slate-100 whitespace-nowrap">{r.Document_Type}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-400 max-w-[160px] truncate">{r.Sender}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">{r.Date}</td>
                  <td className="py-2.5 px-3 text-slate-300">{r.Confidentiality}</td>
                  <td className="py-2.5 px-3 text-slate-400 max-w-[180px] truncate">{r.Keywords}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-300">
                    {r.File_Size_KB.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-300">{r.Case_Related ? 'True' : 'False'}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-300">{r.Privilege_Flag ? 'True' : 'False'}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span
                      className={`font-medium ${
                        r.Classification === 'Relevant' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {r.Classification}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expandable Section: How is this dataset generated? */}
      <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowHowGenerated((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-800/25 transition-colors cursor-pointer"
        >
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              How is this dataset generated?
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              10-step algorithmic pipeline, live generated record example, and complete 11-field
              metadata dictionary
            </p>
          </div>
          {showHowGenerated ? (
            <ChevronUp className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          )}
        </button>

        {showHowGenerated && (
          <div className="px-6 pb-6 pt-2 border-t border-slate-800/70 space-y-8">
            {/* 10-Step Process */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-4">
                10-Step Synthetic Generation Workflow
              </h3>
              <ol className="grid md:grid-cols-2 gap-3 text-xs">
                {GENERATION_STEPS.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 p-3.5 rounded-lg bg-[#080B12] border border-slate-800/70"
                  >
                    <span className="font-mono font-semibold text-blue-400 tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span className="text-slate-300 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Live Example of a Generated Record */}
            {sampleRecord && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-white">
                    Live Example of a Generated Record ({sampleRecord.Document_ID})
                  </h3>
                  <button
                    type="button"
                    onClick={() => onInspectRecord(sampleRecord)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect Score Breakdown</span>
                  </button>
                </div>
                <pre className="p-4 rounded-lg bg-[#080B12] border border-slate-800/80 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
{JSON.stringify(
  {
    Document_ID: sampleRecord.Document_ID,
    Document_Type: sampleRecord.Document_Type,
    Sender: sampleRecord.Sender,
    Recipient: sampleRecord.Recipient,
    Date: sampleRecord.Date,
    Confidentiality: sampleRecord.Confidentiality,
    Keywords: sampleRecord.Keywords,
    File_Size_KB: sampleRecord.File_Size_KB,
    Case_Related: sampleRecord.Case_Related,
    Privilege_Flag: sampleRecord.Privilege_Flag,
    Classification: sampleRecord.Classification,
  },
  null,
  2
)}
                </pre>
              </div>
            )}

            {/* Metadata Dictionary Table */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">
                11-Field Metadata Dictionary
              </h3>
              <div className="overflow-x-auto border border-slate-800/80 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0B101B] border-b border-slate-800/80 text-slate-400">
                      <th className="py-2.5 px-4 font-medium">Field Name</th>
                      <th className="py-2.5 px-4 font-medium">Data Type</th>
                      <th className="py-2.5 px-4 font-medium">Allowed Values / Range</th>
                      <th className="py-2.5 px-4 font-medium">Generation Rule</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 bg-[#080B12]">
                    {METADATA_DICTIONARY.map((row) => (
                      <tr key={row.field}>
                        <td className="py-2.5 px-4 font-mono text-blue-300">{row.field}</td>
                        <td className="py-2.5 px-4 text-slate-300">{row.type}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-400">{row.range}</td>
                        <td className="py-2.5 px-4 text-slate-300">{row.rule}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
