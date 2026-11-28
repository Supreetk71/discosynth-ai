import { useMemo, useState } from 'react';
import {
  Search,
  RotateCcw,
  Download,
  Eye,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  CONFIDENTIALITY_LEVELS,
  DOCUMENT_CATEGORIES,
  type LegalDocumentRecord,
} from '../lib/legalEngine';

interface ExplorerPageProps {
  records: LegalDocumentRecord[];
  onInspectRecord: (record: LegalDocumentRecord) => void;
  onOpenAddDocuments: () => void;
  onDeleteRecord: (documentId: string) => void;
  onExportFiltered: (records: LegalDocumentRecord[], format: 'csv' | 'json') => void;
}

type SortKey = 'Document_ID' | 'Date' | 'File_Size_KB' | 'Relevance_Score';

export function ExplorerPage({
  records,
  onInspectRecord,
  onOpenAddDocuments,
  onDeleteRecord,
  onExportFiltered,
}: ExplorerPageProps) {
  const [search, setSearch] = useState('');
  const [docType, setDocType] = useState('ALL');
  const [confidentiality, setConfidentiality] = useState('ALL');
  const [classification, setClassification] = useState('ALL');
  const [caseRelated, setCaseRelated] = useState('ALL');
  const [privilegeFlag, setPrivilegeFlag] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('Document_ID');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const resetFilters = () => {
    setSearch('');
    setDocType('ALL');
    setConfidentiality('ALL');
    setClassification('ALL');
    setCaseRelated('ALL');
    setPrivilegeFlag('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((r) => {
      if (docType !== 'ALL' && r.Document_Type !== docType) return false;
      if (confidentiality !== 'ALL' && r.Confidentiality !== confidentiality) return false;
      if (classification !== 'ALL' && r.Classification !== classification) return false;
      if (caseRelated === 'TRUE' && !r.Case_Related) return false;
      if (caseRelated === 'FALSE' && r.Case_Related) return false;
      if (privilegeFlag === 'TRUE' && !r.Privilege_Flag) return false;
      if (privilegeFlag === 'FALSE' && r.Privilege_Flag) return false;
      if (dateFrom && r.Date < dateFrom) return false;
      if (dateTo && r.Date > dateTo) return false;
      if (!q) return true;
      return (
        r.Document_ID.toLowerCase().includes(q) ||
        r.Sender.toLowerCase().includes(q) ||
        r.Recipient.toLowerCase().includes(q) ||
        r.Keywords.toLowerCase().includes(q) ||
        r.Document_Type.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'File_Size_KB') cmp = a.File_Size_KB - b.File_Size_KB;
      else if (sortKey === 'Relevance_Score') cmp = a.Relevance_Score - b.Relevance_Score;
      else cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [
    records,
    search,
    docType,
    confidentiality,
    classification,
    caseRelated,
    privilegeFlag,
    dateFrom,
    dateTo,
    sortKey,
    sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-[1440px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <p className="text-xs text-slate-400">Multi-Faceted Legal Metadata Browser</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
            Document Explorer
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenAddDocuments}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add / Upload Documents</span>
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-300 bg-[#131B2B] hover:bg-[#1B263B] border border-slate-700/80 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => onExportFiltered(filtered, 'csv')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Filtered CSV ({filtered.length})</span>
          </button>
        </div>
      </div>

      {/* Multi-Faceted Filter Bar */}
      <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="sm:col-span-2">
          <label className="block text-slate-400 mb-1.5">Search Metadata</label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Document ID, sender, recipient, or keywords..."
              className="w-full pl-9 pr-3 py-2 bg-[#080B12] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-slate-400 mb-1.5">Document Type</label>
          <select
            value={docType}
            onChange={(e) => {
              setDocType(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All 6 Categories</option>
            {DOCUMENT_CATEGORIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-slate-400 mb-1.5">Confidentiality</label>
          <select
            value={confidentiality}
            onChange={(e) => {
              setConfidentiality(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Levels</option>
            {CONFIDENTIALITY_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-slate-400 mb-1.5">Classification</label>
          <select
            value={classification}
            onChange={(e) => {
              setClassification(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Classifications</option>
            <option value="Relevant">Relevant</option>
            <option value="Not Relevant">Not Relevant</option>
          </select>
        </div>

        <div>
          <label className="block text-slate-400 mb-1.5">Case Related</label>
          <select
            value={caseRelated}
            onChange={(e) => {
              setCaseRelated(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">Any</option>
            <option value="TRUE">True (+2)</option>
            <option value="FALSE">False (+0)</option>
          </select>
        </div>

        <div>
          <label className="block text-slate-400 mb-1.5">Privilege Flag</label>
          <select
            value={privilegeFlag}
            onChange={(e) => {
              setPrivilegeFlag(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">Any</option>
            <option value="TRUE">True (Email only, -1)</option>
            <option value="FALSE">False</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-slate-400 mb-1.5">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="w-full px-2 py-2 bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 font-mono text-[11px] focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1.5">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-full px-2 py-2 bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 font-mono text-[11px] focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono tabular-nums">
            {filtered.length.toLocaleString()} of {records.length.toLocaleString()} synthetic records
            matched
          </span>
          <span>Select any row for full 11-field inspection</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0B101B] border-b border-slate-800/80 text-slate-400">
                <th className="py-3 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('Document_ID')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                  >
                    <span>ID</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Sender / Recipient</th>
                <th className="py-3 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('Date')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                  >
                    <span>Date</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 font-medium">Confidentiality</th>
                <th className="py-3 px-4 font-medium">Keywords</th>
                <th className="py-3 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('File_Size_KB')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer ml-auto"
                  >
                    <span>KB</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 font-medium">Flags</th>
                <th className="py-3 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('Relevance_Score')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer ml-auto"
                  >
                    <span>Score</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 font-medium">Class</th>
                <th className="py-3 px-4 font-medium text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    No documents match your active filter combination.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr
                    key={r.Document_ID}
                    onClick={() => onInspectRecord(r)}
                    className="hover:bg-slate-800/35 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-blue-300 font-medium whitespace-nowrap">
                      {r.Document_ID}
                    </td>
                    <td className="py-3 px-4 text-slate-100 font-medium whitespace-nowrap">
                      {r.Document_Type}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                      <div className="truncate max-w-[180px] text-slate-300">{r.Sender}</div>
                      <div className="truncate max-w-[180px] text-slate-500">to {r.Recipient}</div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      {r.Date}
                    </td>
                    <td className="py-3 px-4 text-slate-300">{r.Confidentiality}</td>
                    <td className="py-3 px-4 text-slate-400 max-w-[160px] truncate">{r.Keywords}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-300">
                      {r.File_Size_KB.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-400 whitespace-nowrap">
                      {r.Case_Related ? 'Case' : 'Non-Case'}
                      {r.Privilege_Flag ? ' · Privileged' : ''}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold text-white">
                      {r.Relevance_Score >= 0 ? `+${r.Relevance_Score}` : r.Relevance_Score}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          r.Classification === 'Relevant' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {r.Classification}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectRecord(r);
                          }}
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-white cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteRecord(r.Document_ID);
                          }}
                          aria-label={`Delete ${r.Document_ID}`}
                          className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#131B2B] hover:bg-[#1B263B] text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#131B2B] hover:bg-[#1B263B] text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
