import { useState } from 'react';
import { Scale, CheckCircle2, MinusCircle, Info, Play, Plus } from 'lucide-react';
import {
  classifyDocumentMetadata,
  CONFIDENTIALITY_LEVELS,
  DOCUMENT_CATEGORIES,
  type ClassificationResult,
  type ConfidentialityLevel,
  type DocumentCategory,
} from '../lib/legalEngine';
import type { CustomDocumentInput } from '../lib/documentIntake';
import { apiClassifyDocument } from '../services/api';

interface TutorialExampleState {
  id: string;
  label: string;
  docType: DocumentCategory;
  caseRelated: boolean;
  privilegeFlag: boolean;
}

const INITIAL_EXAMPLES: TutorialExampleState[] = [
  { id: 'A', label: 'Example A', docType: 'Contract', caseRelated: true, privilegeFlag: false },
  { id: 'B', label: 'Example B', docType: 'Email', caseRelated: false, privilegeFlag: true },
  { id: 'C', label: 'Example C', docType: 'Financial Record', caseRelated: false, privilegeFlag: false },
];

const SCORING_RULES = [
  { condition: 'Initial Score', score: '0', note: 'Baseline starting score for every document' },
  { condition: 'Case_Related = True', score: '+2', note: 'Direct matter association weight' },
  { condition: 'Court Filing', score: '+2', note: 'High-priority procedural legal record' },
  { condition: 'Evidence', score: '+2', note: 'High-priority evidentiary artifact' },
  { condition: 'Legal Notice', score: '+2', note: 'High-priority formal legal demand' },
  { condition: 'Contract', score: '+1', note: 'Supporting commercial agreement weight' },
  { condition: 'Financial Record', score: '+1', note: 'Supporting financial ledger weight' },
  { condition: 'Email', score: '+0', note: 'No automatic category bonus' },
  { condition: 'Privilege_Flag = True', score: '-1', note: 'Synthetic privilege exclusion penalty' },
];

interface ClassifierPageProps {
  onAddClassifiedDocument?: (doc: CustomDocumentInput) => Promise<void>;
}

export function ClassifierPage({ onAddClassifiedDocument }: ClassifierPageProps) {
  const [docType, setDocType] = useState<DocumentCategory>('Contract');
  const [caseRelated, setCaseRelated] = useState<boolean>(true);
  const [privilegeFlag, setPrivilegeFlag] = useState<boolean>(false);
  const [confidentiality, setConfidentiality] = useState<ConfidentialityLevel>('High');
  const [sender, setSender] = useState<string>('counsel.reddy@meridian-legal.example');
  const [keywords, setKeywords] = useState<string>('indemnity, arbitration, liability');

  const [isClassifying, setIsClassifying] = useState(false);
  const [isSavingToDataset, setIsSavingToDataset] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ClassificationResult>(() =>
    classifyDocumentMetadata({ Document_Type: 'Contract', Case_Related: true, Privilege_Flag: false })
  );
  const [submittedSnapshot, setSubmittedSnapshot] = useState({
    Document_Type: 'Contract' as DocumentCategory,
    Case_Related: true,
    Privilege_Flag: false,
    Confidentiality: 'High' as ConfidentialityLevel,
    Sender: 'counsel.reddy@meridian-legal.example',
    Keywords: 'indemnity, arbitration, liability',
  });

  // Interactive tutorial state for Examples A, B, C
  const [examples, setExamples] = useState<TutorialExampleState[]>(INITIAL_EXAMPLES);

  const handleClassify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsClassifying(true);
    try {
      const apiRes = await apiClassifyDocument({
        Document_Type: docType,
        Case_Related: caseRelated,
        Privilege_Flag: privilegeFlag,
      });
      setResult(apiRes);
      setSubmittedSnapshot({
        Document_Type: docType,
        Case_Related: caseRelated,
        Privilege_Flag: privilegeFlag,
        Confidentiality: confidentiality,
        Sender: sender,
        Keywords: keywords,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Classification failed.');
    } finally {
      setIsClassifying(false);
    }
  };

  const updateExample = (
    id: string,
    patch: Partial<Pick<TutorialExampleState, 'docType' | 'caseRelated' | 'privilegeFlag'>>
  ) => {
    setExamples((prev) => prev.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)));
  };

  const resetExamples = () => setExamples(INITIAL_EXAMPLES);

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-[1440px] mx-auto">
      <div className="pb-6 border-b border-slate-800/80">
        <p className="text-xs text-slate-400">
          Deterministic Rule-Based Scoring Engine · Threshold Score &gt;= 2
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
          Document Relevance Classification Engine
        </h1>
        <p className="mt-2 text-sm text-slate-400 max-w-3xl">
          Enter document metadata manually to compute exact additive rule contributions and inspect
          the transparent decision trace.
        </p>
      </div>

      {/* Explicit Deterministic Disclosure */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-500/8 border border-blue-500/25 text-xs text-blue-100/90">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-blue-300">Algorithmic Transparency Notice:</strong> This
          classification engine is a <strong>deterministic rule-based scoring mechanism</strong>. It
          evaluates explicit academic scoring weights (<span className="font-mono">+2</span>,{' '}
          <span className="font-mono">+1</span>, <span className="font-mono">-1</span>) against a
          fixed threshold of <span className="font-mono">&gt;= 2</span>. It is not a trained machine
          learning model or neural network.
        </p>
      </div>

      {/* Manual Classifier + Live Decision Breakdown */}
      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleClassify}
          className="lg:col-span-5 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-5"
        >
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-white">Manual Document Metadata Input</h2>
          </div>

          <div>
            <label htmlFor="cls-type" className="block text-xs font-medium text-slate-300 mb-1.5">
              Document Type
            </label>
            <select
              id="cls-type"
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentCategory)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} (Rule Weight: +{c.scoreWeight})
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-lg bg-[#080B12] border border-slate-800/80">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200">Case_Related</span>
                <span className="font-mono text-[11px] text-blue-400">
                  {caseRelated ? '+2' : '+0'}
                </span>
              </div>
              <div className="mt-2.5 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setCaseRelated(true)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    caseRelated
                      ? 'bg-blue-600 text-white'
                      : 'bg-[#131B2B] text-slate-400 hover:text-white'
                  }`}
                >
                  True
                </button>
                <button
                  type="button"
                  onClick={() => setCaseRelated(false)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    !caseRelated
                      ? 'bg-slate-700 text-white'
                      : 'bg-[#131B2B] text-slate-400 hover:text-white'
                  }`}
                >
                  False
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#080B12] border border-slate-800/80">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200">Privilege_Flag</span>
                <span className="font-mono text-[11px] text-rose-400">
                  {privilegeFlag ? '-1' : '+0'}
                </span>
              </div>
              <div className="mt-2.5 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPrivilegeFlag(true)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    privilegeFlag
                      ? 'bg-amber-600 text-white'
                      : 'bg-[#131B2B] text-slate-400 hover:text-white'
                  }`}
                >
                  True
                </button>
                <button
                  type="button"
                  onClick={() => setPrivilegeFlag(false)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    !privilegeFlag
                      ? 'bg-slate-700 text-white'
                      : 'bg-[#131B2B] text-slate-400 hover:text-white'
                  }`}
                >
                  False
                </button>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/70 space-y-3">
            <p className="text-[11px] text-slate-500">
              Contextual Metadata (informational record fields — do not alter deterministic score)
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Confidentiality</label>
                <select
                  value={confidentiality}
                  onChange={(e) => setConfidentiality(e.target.value as ConfidentialityLevel)}
                  className="w-full px-3 py-2 text-xs bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  {CONFIDENTIALITY_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Sender Email</label>
                <input
                  type="text"
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Keywords</label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isClassifying}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            <span>{isClassifying ? 'Calculating Score...' : 'Classify Document'}</span>
          </button>
        </form>

        {/* Result Breakdown Panel */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 flex flex-col justify-between space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
            <div>
              <p className="text-xs text-slate-400">Classification Result</p>
              <div className="mt-1.5 flex items-center gap-2.5">
                {result.classification === 'Relevant' ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                ) : (
                  <MinusCircle className="w-6 h-6 text-rose-400" />
                )}
                <span
                  className={`font-display text-2xl font-bold ${
                    result.classification === 'Relevant' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {result.classification}
                </span>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-xs text-slate-400">Final Relevance Score</p>
              <p className="font-mono tabular-nums text-3xl font-bold text-white mt-0.5">
                {result.finalScore >= 0 ? `+${result.finalScore}` : result.finalScore}
              </p>
              <p className="text-xs font-mono text-slate-500">
                Threshold: Score &gt;= {result.threshold}
              </p>
            </div>
          </div>

          {/* Input Metadata Echo */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs p-4 rounded-lg bg-[#080B12] border border-slate-800/70">
            <div>
              <span className="text-slate-500">Document_Type</span>
              <p className="font-medium text-slate-100 mt-0.5">{submittedSnapshot.Document_Type}</p>
            </div>
            <div>
              <span className="text-slate-500">Case_Related</span>
              <p className="font-mono text-slate-100 mt-0.5">
                {submittedSnapshot.Case_Related ? 'True' : 'False'}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Privilege_Flag</span>
              <p className="font-mono text-slate-100 mt-0.5">
                {submittedSnapshot.Privilege_Flag ? 'True' : 'False'}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Confidentiality</span>
              <p className="text-slate-200 mt-0.5">{submittedSnapshot.Confidentiality}</p>
            </div>
            <div className="col-span-2">
              <span className="text-slate-500">Keywords</span>
              <p className="text-slate-300 mt-0.5 truncate">{submittedSnapshot.Keywords || '—'}</p>
            </div>
          </div>

          {/* Step-by-Step Contribution Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-[#0B101B]">
              <span className="text-slate-300 font-medium">Initial Baseline Score</span>
              <span className="font-mono tabular-nums text-slate-200 font-semibold">
                {result.initialScore}
              </span>
            </div>
            {result.contributions.map((c) => (
              <div
                key={c.rule}
                className="flex items-start justify-between gap-4 text-xs py-2.5 px-3 rounded-lg border border-slate-800/70 bg-[#080B12]"
              >
                <div>
                  <p className="font-semibold text-slate-100">{c.condition}</p>
                  <p className="text-slate-400 mt-0.5">{c.explanation}</p>
                </div>
                <span
                  className={`font-mono tabular-nums text-sm font-bold shrink-0 ${
                    c.delta > 0
                      ? 'text-emerald-400'
                      : c.delta < 0
                      ? 'text-rose-400'
                      : 'text-slate-500'
                  }`}
                >
                  {c.delta > 0 ? `+${c.delta}` : c.delta}
                </span>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-lg bg-[#111827] border border-slate-800/80 text-xs text-slate-200 leading-relaxed">
            <span className="font-semibold text-white">Decision Explanation: </span>
            {result.explanation}
          </div>

          {onAddClassifiedDocument && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/70">
              <span className="text-xs text-slate-400">
                {savedNotice ? (
                  <span className="text-emerald-400 font-medium">{savedNotice}</span>
                ) : (
                  'Save this classified record directly into the active dataset.'
                )}
              </span>
              <button
                type="button"
                disabled={isSavingToDataset}
                onClick={async () => {
                  setIsSavingToDataset(true);
                  setSavedNotice(null);
                  try {
                    await onAddClassifiedDocument({
                      Document_Type: submittedSnapshot.Document_Type,
                      Case_Related: submittedSnapshot.Case_Related,
                      Privilege_Flag:
                        submittedSnapshot.Document_Type === 'Email' &&
                        submittedSnapshot.Privilege_Flag,
                      Confidentiality: submittedSnapshot.Confidentiality,
                      Sender: submittedSnapshot.Sender,
                      Recipient: 'legal.review@discosynth.local',
                      Keywords: submittedSnapshot.Keywords,
                      File_Size_KB: 320,
                    });
                    setSavedNotice('Added to active dataset! View it in Document Explorer.');
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Failed to save record.');
                  } finally {
                    setIsSavingToDataset(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isSavingToDataset ? 'Saving...' : 'Add Classified Document to Dataset'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Understand the Classification Algorithm + Interactive Examples A, B, C */}
      <div className="space-y-6 pt-4 border-t border-slate-800/80">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-blue-400 font-medium">Interactive Scoring Tutorial</p>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              Understand the Classification Algorithm
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Every document begins at 0. Modify the values on Examples A, B, or C below to see the
              additive formula and final classification recalculate instantaneously.
            </p>
          </div>
          <button
            type="button"
            onClick={resetExamples}
            className="px-3.5 py-2 text-xs font-medium text-slate-300 bg-[#131B2B] hover:bg-[#1B263B] border border-slate-700/80 rounded-lg whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            Reset Textbook Examples
          </button>
        </div>

        {/* Rule Reference Table */}
        <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0B101B] border-b border-slate-800/80 text-slate-400">
                  <th className="py-2.5 px-4 font-medium">Rule Condition</th>
                  <th className="py-2.5 px-4 font-medium text-right">Score Contribution</th>
                  <th className="py-2.5 px-4 font-medium">Plain-Language Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {SCORING_RULES.map((rule) => (
                  <tr key={rule.condition}>
                    <td className="py-2.5 px-4 font-mono text-slate-100">{rule.condition}</td>
                    <td
                      className={`py-2.5 px-4 font-mono tabular-nums text-right font-semibold ${
                        rule.score.startsWith('+') && rule.score !== '+0'
                          ? 'text-emerald-400'
                          : rule.score.startsWith('-')
                          ? 'text-rose-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {rule.score}
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">{rule.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Interactive Examples A, B, C */}
        <div className="grid lg:grid-cols-3 gap-6">
          {examples.map((ex) => {
            const live = classifyDocumentMetadata({
              Document_Type: ex.docType,
              Case_Related: ex.caseRelated,
              Privilege_Flag: ex.privilegeFlag,
            });
            const exprParts = [
              '0',
              ...live.contributions.map((c) =>
                c.delta >= 0 ? `+ ${c.delta}` : `- ${Math.abs(c.delta)}`
              ),
            ].join(' ');

            return (
              <div
                key={ex.id}
                className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold text-white">{ex.label}</h3>
                    <span
                      className={`text-xs font-semibold ${
                        live.classification === 'Relevant' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {live.classification}
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Document Type</label>
                      <select
                        value={ex.docType}
                        onChange={(e) =>
                          updateExample(ex.id, { docType: e.target.value as DocumentCategory })
                        }
                        className="w-full px-3 py-2 bg-[#080B12] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
                      >
                        {DOCUMENT_CATEGORIES.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-[#080B12] border border-slate-800/70">
                      <span className="text-slate-300">Case Related</span>
                      <button
                        type="button"
                        onClick={() => updateExample(ex.id, { caseRelated: !ex.caseRelated })}
                        className={`px-3 py-1 rounded text-xs font-mono font-medium cursor-pointer transition-colors ${
                          ex.caseRelated
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {ex.caseRelated ? 'True (+2)' : 'False (+0)'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-[#080B12] border border-slate-800/70">
                      <span className="text-slate-300">Privilege Flag</span>
                      <button
                        type="button"
                        onClick={() => updateExample(ex.id, { privilegeFlag: !ex.privilegeFlag })}
                        className={`px-3 py-1 rounded text-xs font-mono font-medium cursor-pointer transition-colors ${
                          ex.privilegeFlag
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {ex.privilegeFlag ? 'True (-1)' : 'False (+0)'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800/80 space-y-1.5">
                  <p className="text-[11px] text-slate-500">Live Calculation</p>
                  <p className="font-mono tabular-nums text-sm text-white font-semibold">
                    {exprParts} ={' '}
                    <span className="text-blue-400">
                      {live.finalScore >= 0 ? `+${live.finalScore}` : live.finalScore}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">
                    {live.finalScore >= 2
                      ? `Score (${live.finalScore}) >= 2 → Relevant`
                      : `Score (${live.finalScore}) < 2 → Not Relevant`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
