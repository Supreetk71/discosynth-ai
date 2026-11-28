import { useEffect, useMemo, useState } from 'react';
import {
  X,
  Plus,
  Upload,
  FileText,
  CheckCircle2,
  MinusCircle,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import {
  classifyDocumentMetadata,
  CONFIDENTIALITY_LEVELS,
  DOCUMENT_CATEGORIES,
  type ConfidentialityLevel,
  type DocumentCategory,
} from '../lib/legalEngine';
import {
  extractMetadataFromUploadedFile,
  parseCsvDatasetText,
  parseJsonDatasetText,
  type CustomDocumentInput,
} from '../lib/documentIntake';

interface AddDocumentsModalProps {
  open: boolean;
  onClose: () => void;
  onAddSingle: (doc: CustomDocumentInput) => Promise<void>;
  onImportBatch: (docs: Partial<CustomDocumentInput>[], replace: boolean) => Promise<void>;
}

type IntakeTab = 'manual' | 'upload';

interface StagedUploadRow extends CustomDocumentInput {
  _rowKey: string;
  _sourceLabel: string;
}

const TEXT_READABLE_EXTS = /\.(txt|md|eml|log|csv|json|xml|html|rtf)$/i;

export function AddDocumentsModal({
  open,
  onClose,
  onAddSingle,
  onImportBatch,
}: AddDocumentsModalProps) {
  const [tab, setTab] = useState<IntakeTab>('manual');

  // Manual entry state
  const [docId, setDocId] = useState('');
  const [docType, setDocType] = useState<DocumentCategory>('Court Filing');
  const [sender, setSender] = useState('counsel.mehta@meridian-legal.example');
  const [recipient, setRecipient] = useState('discovery.clerk@court-docket.example');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [confidentiality, setConfidentiality] = useState<ConfidentialityLevel>('High');
  const [keywords, setKeywords] = useState('motion, injunction, docket');
  const [fileSizeKb, setFileSizeKb] = useState('420');
  const [caseRelated, setCaseRelated] = useState(true);
  const [privilegeFlag, setPrivilegeFlag] = useState(false);

  // Batch / file upload state
  const [stagedRows, setStagedRows] = useState<StagedUploadRow[]>([]);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
    }
  }, [open]);

  const livePreviewScore = useMemo(
    () =>
      classifyDocumentMetadata({
        Document_Type: docType,
        Case_Related: caseRelated,
        Privilege_Flag: docType === 'Email' ? privilegeFlag : false,
      }),
    [docType, caseRelated, privilegeFlag]
  );

  if (!open) return null;

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedSize = Number(fileSizeKb);
    if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
      setError('File Size (KB) must be a positive number.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddSingle({
        Document_ID: docId.trim() || undefined,
        Document_Type: docType,
        Sender: sender.trim(),
        Recipient: recipient.trim(),
        Date: date,
        Confidentiality: confidentiality,
        Keywords: keywords.trim(),
        File_Size_KB: Math.round(parsedSize),
        Case_Related: caseRelated,
        Privilege_Flag: docType === 'Email' ? privilegeFlag : false,
      });
      setDocId('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add document.');
    } finally {
      setSubmitting(false);
    }
  };

  const processFiles = async (files: FileList | File[]) => {
    setError(null);
    const list = Array.from(files);
    if (list.length === 0) return;

    try {
      const nextRows: StagedUploadRow[] = [];

      for (const file of list) {
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.csv')) {
          const text = await file.text();
          const parsed = parseCsvDatasetText(text);
          parsed.forEach((row, idx) => {
            const type = (row.Document_Type as DocumentCategory) || 'Contract';
            nextRows.push({
              _rowKey: `${file.name}-${idx}-${Date.now()}`,
              _sourceLabel: `${file.name} (row ${idx + 1})`,
              Document_ID: row.Document_ID,
              Document_Type: DOCUMENT_CATEGORIES.some((c) => c.name === type) ? type : 'Contract',
              Sender: row.Sender || 'csv.import@discosynth.local',
              Recipient: row.Recipient || 'review.team@discosynth.local',
              Date: row.Date || new Date().toISOString().slice(0, 10),
              Confidentiality: row.Confidentiality || 'Medium',
              Keywords: row.Keywords || 'imported, record',
              File_Size_KB: Number(row.File_Size_KB) || 250,
              Case_Related:
                typeof row.Case_Related === 'boolean'
                  ? row.Case_Related
                  : String(row.Case_Related ?? 'true').toLowerCase() !== 'false',
              Privilege_Flag:
                typeof row.Privilege_Flag === 'boolean'
                  ? row.Privilege_Flag
                  : String(row.Privilege_Flag ?? 'false').toLowerCase() === 'true',
            });
          });
        } else if (lower.endsWith('.json')) {
          const text = await file.text();
          const parsed = parseJsonDatasetText(text);
          parsed.forEach((row, idx) => {
            const type = (row.Document_Type as DocumentCategory) || 'Contract';
            nextRows.push({
              _rowKey: `${file.name}-${idx}-${Date.now()}`,
              _sourceLabel: `${file.name} (#${idx + 1})`,
              Document_ID: row.Document_ID,
              Document_Type: DOCUMENT_CATEGORIES.some((c) => c.name === type) ? type : 'Contract',
              Sender: row.Sender || 'json.import@discosynth.local',
              Recipient: row.Recipient || 'review.team@discosynth.local',
              Date: row.Date || new Date().toISOString().slice(0, 10),
              Confidentiality: row.Confidentiality || 'Medium',
              Keywords: row.Keywords || 'imported, record',
              File_Size_KB: Number(row.File_Size_KB) || 250,
              Case_Related:
                typeof row.Case_Related === 'boolean'
                  ? row.Case_Related
                  : String(row.Case_Related ?? 'true').toLowerCase() !== 'false',
              Privilege_Flag:
                typeof row.Privilege_Flag === 'boolean'
                  ? row.Privilege_Flag
                  : String(row.Privilege_Flag ?? 'false').toLowerCase() === 'true',
            });
          });
        } else {
          const textContent = TEXT_READABLE_EXTS.test(lower) ? await file.text() : undefined;
          const extracted = extractMetadataFromUploadedFile({
            fileName: file.name,
            sizeBytes: file.size,
            textContent,
            lastModified: file.lastModified,
          });
          nextRows.push({
            ...extracted,
            _rowKey: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
            _sourceLabel: file.name,
          });
        }
      }

      setStagedRows((prev) => [...prev, ...nextRows].slice(0, 500));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse uploaded file(s).');
    }
  };

  const updateStagedRow = (key: string, patch: Partial<StagedUploadRow>) => {
    setStagedRows((prev) =>
      prev.map((row) => {
        if (row._rowKey !== key) return row;
        const merged = { ...row, ...patch };
        if (merged.Document_Type !== 'Email') merged.Privilege_Flag = false;
        return merged;
      })
    );
  };

  const handleImportSubmit = async () => {
    if (stagedRows.length === 0) {
      setError('Upload at least one document, CSV, or JSON file first.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const payload = stagedRows.map(({ _rowKey, _sourceLabel, ...doc }) => doc);
      await onImportBatch(payload, replaceExisting);
      setStagedRows([]);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-docs-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-[#0C111C] border border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#0E1420] border-b border-slate-800/80 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-blue-400 font-medium">
              Live Dataset Intake · Automatic Deterministic Scoring
            </p>
            <h2 id="add-docs-title" className="font-display text-lg font-bold text-white">
              Add Custom or Uploaded Documents
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/70 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-4 border-b border-slate-800/80 flex gap-2 bg-[#0A0F1A]">
          <button
            type="button"
            onClick={() => {
              setTab('manual');
              setError(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'manual'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Single Document</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('upload');
              setError(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'upload'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Files / CSV / JSON</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'manual' ? (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Document ID <span className="text-slate-500">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={docId}
                    onChange={(e) => setDocId(e.target.value)}
                    placeholder="Auto (e.g. DOC-0251)"
                    className="w-full px-3 py-2 text-xs font-mono bg-[#080B12] border border-slate-700/80 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Document Type</label>
                  <select
                    value={docType}
                    onChange={(e) => {
                      const next = e.target.value as DocumentCategory;
                      setDocType(next);
                      if (next !== 'Email') setPrivilegeFlag(false);
                    }}
                    className="w-full px-3 py-2 text-xs bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  >
                    {DOCUMENT_CATEGORIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} (+{c.scoreWeight})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Confidentiality</label>
                  <select
                    value={confidentiality}
                    onChange={(e) => setConfidentiality(e.target.value as ConfidentialityLevel)}
                    className="w-full px-3 py-2 text-xs bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  >
                    {CONFIDENTIALITY_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Sender</label>
                  <input
                    type="text"
                    value={sender}
                    onChange={(e) => setSender(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Recipient</label>
                  <input
                    type="text"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">File Size (KB)</label>
                  <input
                    type="number"
                    min={1}
                    value={fileSizeKb}
                    onChange={(e) => setFileSizeKb(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Keywords</label>
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="motion, exhibit, contract"
                    className="w-full px-3 py-2 text-xs bg-[#080B12] border border-slate-700/80 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="flex items-center justify-between p-3 rounded-lg bg-[#080B12] border border-slate-800 cursor-pointer">
                  <div>
                    <span className="text-xs font-medium text-white block">Case_Related</span>
                    <span className="text-[11px] text-slate-400">Adds +2 to relevance score</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={caseRelated}
                    onChange={(e) => setCaseRelated(e.target.checked)}
                    className="w-4 h-4 accent-blue-500"
                  />
                </label>

                <label
                  className={`flex items-center justify-between p-3 rounded-lg bg-[#080B12] border border-slate-800 ${
                    docType === 'Email' ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div>
                    <span className="text-xs font-medium text-white block">Privilege_Flag</span>
                    <span className="text-[11px] text-slate-400">
                      {docType === 'Email' ? 'Applies -1 penalty (Email)' : 'Only applies to Email'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    disabled={docType !== 'Email'}
                    checked={docType === 'Email' && privilegeFlag}
                    onChange={(e) => setPrivilegeFlag(e.target.checked)}
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
              </div>

              {/* Live Deterministic Score Preview */}
              <div className="p-4 rounded-xl bg-[#101827] border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {livePreviewScore.classification === 'Relevant' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <MinusCircle className="w-5 h-5 text-rose-400" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Live Preview: {livePreviewScore.classification}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Score {livePreviewScore.finalScore >= 0 ? `+${livePreviewScore.finalScore}` : livePreviewScore.finalScore} (Threshold &gt;= 2)
                    </p>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{submitting ? 'Adding Document...' : 'Add Document to Dataset'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer.files) processFiles(e.dataTransfer.files);
                }}
                className={`p-6 rounded-xl border-2 border-dashed text-center transition-colors ${
                  dragActive
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-slate-700/80 bg-[#080B12] hover:border-slate-600'
                }`}
              >
                <Upload className="w-7 h-7 text-blue-400 mx-auto mb-2" />
                <p className="text-xs font-semibold text-white">
                  Drop real documents or dataset files here
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Supports <span className="font-mono">.csv, .json</span> batches and real documents (
                  <span className="font-mono">.txt, .eml, .md, .pdf, .docx</span>). Metadata &amp;
                  scores are extracted automatically.
                </p>
                <label className="mt-3 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Select Files from Computer</span>
                  <input
                    type="file"
                    multiple
                    accept=".csv,.json,.txt,.md,.eml,.pdf,.docx,.doc,.log,.xml"
                    onChange={(e) => {
                      if (e.target.files) processFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {stagedRows.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      Staged Documents Ready to Import ({stagedRows.length})
                    </span>
                    <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={replaceExisting}
                        onChange={(e) => setReplaceExisting(e.target.checked)}
                        className="accent-blue-500"
                      />
                      <span>Replace active dataset instead of appending</span>
                    </label>
                  </div>

                  <div className="max-h-60 overflow-y-auto border border-slate-800 rounded-xl divide-y divide-slate-800/70 bg-[#080B12]">
                    {stagedRows.map((row) => {
                      const preview = classifyDocumentMetadata({
                        Document_Type: row.Document_Type,
                        Case_Related: row.Case_Related,
                        Privilege_Flag: row.Document_Type === 'Email' && row.Privilege_Flag,
                      });
                      return (
                        <div
                          key={row._rowKey}
                          className="p-3 grid sm:grid-cols-12 gap-2 items-center text-xs"
                        >
                          <div className="sm:col-span-4 min-w-0">
                            <p className="font-medium text-white truncate" title={row._sourceLabel}>
                              {row._sourceLabel}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {row.File_Size_KB} KB · {row.Keywords}
                            </p>
                          </div>
                          <div className="sm:col-span-3">
                            <select
                              value={row.Document_Type}
                              onChange={(e) =>
                                updateStagedRow(row._rowKey, {
                                  Document_Type: e.target.value as DocumentCategory,
                                })
                              }
                              className="w-full px-2 py-1 text-[11px] bg-[#0E1420] border border-slate-700 rounded text-slate-100"
                            >
                              {DOCUMENT_CATEGORIES.map((c) => (
                                <option key={c.name} value={c.name}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-3 flex items-center gap-3 text-[11px] text-slate-300">
                            <label className="inline-flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={row.Case_Related}
                                onChange={(e) =>
                                  updateStagedRow(row._rowKey, { Case_Related: e.target.checked })
                                }
                              />
                              <span>Case</span>
                            </label>
                            <label
                              className={`inline-flex items-center gap-1 ${
                                row.Document_Type === 'Email' ? 'cursor-pointer' : 'opacity-40'
                              }`}
                            >
                              <input
                                type="checkbox"
                                disabled={row.Document_Type !== 'Email'}
                                checked={row.Document_Type === 'Email' && row.Privilege_Flag}
                                onChange={(e) =>
                                  updateStagedRow(row._rowKey, { Privilege_Flag: e.target.checked })
                                }
                              />
                              <span>Priv</span>
                            </label>
                          </div>
                          <div className="sm:col-span-2 flex items-center justify-end gap-2">
                            <span
                              className={`font-mono text-[11px] font-semibold ${
                                preview.classification === 'Relevant'
                                  ? 'text-emerald-400'
                                  : 'text-rose-400'
                              }`}
                            >
                              {preview.finalScore >= 0 ? `+${preview.finalScore}` : preview.finalScore}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setStagedRows((prev) =>
                                  prev.filter((item) => item._rowKey !== row._rowKey)
                                )
                              }
                              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                              aria-label="Remove staged file"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setStagedRows([])}
                      className="px-3.5 py-2 text-xs text-slate-300 bg-[#131B2B] hover:bg-[#1B263B] rounded-lg cursor-pointer"
                    >
                      Clear Staged
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleImportSubmit}
                      className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {submitting
                          ? 'Importing...'
                          : `Import ${stagedRows.length} Document${stagedRows.length === 1 ? '' : 's'}`}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
