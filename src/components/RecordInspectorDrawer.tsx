import { useEffect } from 'react';
import { X, AlertTriangle, CheckCircle2, MinusCircle, Trash2 } from 'lucide-react';
import { classifyDocumentMetadata, type LegalDocumentRecord } from '../lib/legalEngine';

interface RecordInspectorDrawerProps {
  record: LegalDocumentRecord | null;
  onClose: () => void;
  onDelete?: (documentId: string) => void;
}

export function RecordInspectorDrawer({ record, onClose, onDelete }: RecordInspectorDrawerProps) {
  useEffect(() => {
    if (!record) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [record, onClose]);

  if (!record) return null;

  const breakdown = classifyDocumentMetadata({
    Document_Type: record.Document_Type,
    Case_Related: record.Case_Related,
    Privilege_Flag: record.Privilege_Flag,
  });

  const metadataFields: { label: string; value: string; mono?: boolean }[] = [
    { label: 'Document_ID', value: record.Document_ID, mono: true },
    { label: 'Document_Type', value: record.Document_Type },
    { label: 'Sender', value: record.Sender, mono: true },
    { label: 'Recipient', value: record.Recipient, mono: true },
    { label: 'Date', value: record.Date, mono: true },
    { label: 'Confidentiality', value: record.Confidentiality },
    { label: 'Keywords', value: record.Keywords },
    { label: 'File_Size_KB', value: `${record.File_Size_KB.toLocaleString()} KB`, mono: true },
    { label: 'Case_Related', value: record.Case_Related ? 'True' : 'False', mono: true },
    { label: 'Privilege_Flag', value: record.Privilege_Flag ? 'True' : 'False', mono: true },
    { label: 'Classification', value: record.Classification },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspector-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl h-full bg-[#0C111C] border-l border-slate-800/90 overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#0C111C]/95 backdrop-blur-sm border-b border-slate-800/80">
          <div>
            <p className="text-xs text-slate-400">Synthetic Legal Metadata Record</p>
            <h2 id="inspector-title" className="text-lg font-semibold text-white font-mono tabular-nums">
              {record.Document_ID}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(record.Document_ID)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close record inspector"
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/70 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* Synthetic Warning */}
          <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-500/8 border border-amber-500/25 text-amber-200/90 text-xs leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-300">Synthetic Record Notice</p>
              <p className="mt-0.5 text-amber-200/80">
                This record was synthetically generated for academic experimentation. It does not
                represent genuine legal correspondence, evidence, or a formal privilege determination.
              </p>
            </div>
          </div>

          {/* Classification Summary */}
          <div className="p-5 rounded-lg bg-[#111827] border border-slate-800/80">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/70">
              <div>
                <p className="text-xs text-slate-400">Deterministic Classification</p>
                <div className="mt-1 flex items-center gap-2">
                  {breakdown.classification === 'Relevant' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <MinusCircle className="w-5 h-5 text-rose-400" />
                  )}
                  <span
                    className={`text-lg font-semibold ${
                      breakdown.classification === 'Relevant' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {breakdown.classification}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">Final Relevance Score</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-white">
                  {breakdown.finalScore >= 0 ? `+${breakdown.finalScore}` : breakdown.finalScore}
                </p>
                <p className="text-[11px] text-slate-500 font-mono">Threshold &gt;= 2</p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Initial baseline score</span>
                <span className="font-mono tabular-nums text-slate-300">0</span>
              </div>
              {breakdown.contributions.map((c) => (
                <div
                  key={c.rule}
                  className="flex items-start justify-between gap-4 text-xs py-1.5 border-t border-slate-800/50"
                >
                  <div>
                    <p className="text-slate-200 font-medium">{c.condition}</p>
                    <p className="text-slate-400 mt-0.5">{c.explanation}</p>
                  </div>
                  <span
                    className={`font-mono tabular-nums font-semibold shrink-0 ${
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

            <p className="mt-4 pt-3 border-t border-slate-800/70 text-xs text-slate-300 leading-relaxed">
              {breakdown.explanation}
            </p>
          </div>

          {/* All 11 Schema Metadata Fields */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-3">
              Complete 11-Field Metadata Schema
            </h3>
            <div className="border border-slate-800/80 rounded-lg divide-y divide-slate-800/70 bg-[#0E1420]">
              {metadataFields.map((field) => (
                <div
                  key={field.label}
                  className="grid grid-cols-12 gap-3 px-4 py-2.5 text-xs items-center"
                >
                  <span className="col-span-5 font-mono text-slate-400">{field.label}</span>
                  <span
                    className={`col-span-7 text-slate-100 break-words ${
                      field.mono ? 'font-mono tabular-nums' : 'font-medium'
                    }`}
                  >
                    {field.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
