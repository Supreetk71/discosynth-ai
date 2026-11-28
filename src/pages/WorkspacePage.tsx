import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import {
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Eye,
  Database,
  Plus,
} from 'lucide-react';
import type {
  DatasetAnalyticsSummary,
  DocumentCategory,
  LegalDocumentRecord,
} from '../lib/legalEngine';
import { DOCUMENT_CATEGORIES } from '../lib/legalEngine';
import type { PageId } from '../types/navigation';

interface WorkspacePageProps {
  records: LegalDocumentRecord[];
  analytics: DatasetAnalyticsSummary;
  seedUsed: number | null;
  generatedAt: string | null;
  isGenerating: boolean;
  onQuickGenerate: (count: number) => void;
  onOpenAddDocuments: () => void;
  onExport: (format: 'csv' | 'json') => void;
  onInspectRecord: (record: LegalDocumentRecord) => void;
  onNavigate: (page: PageId) => void;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#0E1420',
  border: '1px solid rgba(148, 163, 184, 0.2)',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#E2E8F0',
};

const RELEVANCE_COLORS = ['#16A34A', '#DC2626'];
const CONF_COLORS = ['#3B82F6', '#7C3AED', '#D97706'];

type SortField = 'Document_ID' | 'Date' | 'File_Size_KB' | 'Relevance_Score' | 'Document_Type';

export function WorkspacePage({
  records,
  analytics,
  seedUsed,
  generatedAt,
  isGenerating,
  onQuickGenerate,
  onOpenAddDocuments,
  onExport,
  onInspectRecord,
  onNavigate,
}: WorkspacePageProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [classificationFilter, setClassificationFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<SortField>('Document_ID');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((r) => {
      if (categoryFilter !== 'ALL' && r.Document_Type !== categoryFilter) return false;
      if (classificationFilter !== 'ALL' && r.Classification !== classificationFilter) return false;
      if (!q) return true;
      return (
        r.Document_ID.toLowerCase().includes(q) ||
        r.Document_Type.toLowerCase().includes(q) ||
        r.Sender.toLowerCase().includes(q) ||
        r.Recipient.toLowerCase().includes(q) ||
        r.Keywords.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'File_Size_KB') cmp = a.File_Size_KB - b.File_Size_KB;
      else if (sortField === 'Relevance_Score') cmp = a.Relevance_Score - b.Relevance_Score;
      else cmp = String(a[sortField]).localeCompare(String(b[sortField]));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [records, search, categoryFilter, classificationFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRecords = filteredRecords.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  if (records.length === 0) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="p-10 rounded-xl bg-[#0E1420] border border-slate-800/80 text-center">
          <Database className="w-10 h-10 text-blue-400 mx-auto mb-4" />
          <h2 className="font-display text-xl font-semibold text-white">
            No synthetic dataset loaded
          </h2>
          <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto">
            Generate a live batch of synthetic legal metadata records to populate all workspace
            statistics, charts, and document tables dynamically.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onQuickGenerate(200)}
              disabled={isGenerating}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
            >
              Generate 200 Synthetic Records
            </button>
            <button
              type="button"
              onClick={() => onNavigate('generator')}
              className="px-5 py-2.5 text-sm font-medium text-slate-300 bg-[#151E30] hover:bg-[#1C2840] border border-slate-700/80 rounded-lg transition-colors cursor-pointer"
            >
              Configure Custom Batch
            </button>
          </div>
        </div>
      </div>
    );
  }

  const kpis = [
    {
      label: 'Total Documents',
      value: analytics.totalDocuments.toLocaleString(),
      sub: seedUsed !== null ? `Seed ${seedUsed}` : 'Live synthetic batch',
    },
    {
      label: 'Relevant Documents',
      value: analytics.relevantCount.toLocaleString(),
      sub: `${analytics.relevantPercentage}% of dataset (Score >= 2)`,
      accent: 'text-emerald-400',
    },
    {
      label: 'Not Relevant Documents',
      value: analytics.notRelevantCount.toLocaleString(),
      sub: `${(100 - analytics.relevantPercentage).toFixed(1)}% of dataset (Score < 2)`,
      accent: 'text-rose-400',
    },
    {
      label: 'Document Categories',
      value: `${analytics.categoryCount} / 6`,
      sub: 'Represented categories',
    },
    {
      label: 'Case-Related Documents',
      value: analytics.caseRelatedCount.toLocaleString(),
      sub: `${((analytics.caseRelatedCount / analytics.totalDocuments) * 100).toFixed(1)}% flagged True`,
    },
    {
      label: 'Privileged Emails',
      value: analytics.privilegedEmailsCount.toLocaleString(),
      sub: `Out of ${analytics.totalEmailsCount} total Emails`,
      accent: 'text-amber-400',
    },
    {
      label: 'Average File Size',
      value: `${analytics.averageFileSizeKb.toLocaleString()} KB`,
      sub: `Range ${analytics.minFileSizeKb}–${analytics.maxFileSizeKb.toLocaleString()} KB`,
    },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-[1440px] mx-auto">
      {/* Workspace Header Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <p className="text-xs text-slate-400">
            Live Calculated Metrics · Synthetic Dataset Workspace
            {generatedAt ? ` · Updated ${new Date(generatedAt).toLocaleTimeString()}` : ''}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
            Legal Metadata Intelligence Workspace
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenAddDocuments}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add / Upload Documents</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickGenerate(analytics.totalDocuments)}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-200 bg-[#131B2B] hover:bg-[#1A253B] border border-slate-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>Regenerate ({analytics.totalDocuments})</span>
          </button>
          <button
            type="button"
            onClick={() => onExport('csv')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 7 Dynamically Calculated KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="p-4 rounded-xl bg-[#0E1420] border border-slate-800/80 flex flex-col justify-between"
          >
            <p className="text-xs text-slate-400">{kpi.label}</p>
            <p
              className={`mt-2 text-xl font-bold font-mono tabular-nums ${
                kpi.accent || 'text-white'
              }`}
            >
              {kpi.value}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500 truncate" title={kpi.sub}>
              {kpi.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Charts Grid: 5 Live Dynamic Charts */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Chart 1: Document Category Distribution */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-semibold text-white">Document Category Distribution</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Relevant vs Not Relevant record volume across all 6 legal categories
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              n = {analytics.totalDocuments}
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.byCategory} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis
                  dataKey="category"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={{ stroke: '#1E293B' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(59,130,246,0.08)' }} />
                <Bar dataKey="relevant" name="Relevant" stackId="a" fill="#3B82F6" radius={[0, 0, 0, 0]} />
                <Bar dataKey="notRelevant" name="Not Relevant" stackId="a" fill="#475569" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Relevance Distribution */}
        <div className="lg:col-span-5 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Relevance Distribution</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Deterministic classification split (Threshold: Score &gt;= 2)
            </p>
          </div>
          <div className="h-48 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.byRelevance}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {analytics.byRelevance.map((entry, idx) => (
                    <Cell key={entry.name} fill={RELEVANCE_COLORS[idx % RELEVANCE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-800/70 text-xs">
            <div>
              <span className="text-emerald-400 font-medium">Relevant</span>
              <p className="font-mono tabular-nums text-white text-base font-semibold mt-0.5">
                {analytics.relevantCount} ({analytics.relevantPercentage}%)
              </p>
            </div>
            <div>
              <span className="text-rose-400 font-medium">Not Relevant</span>
              <p className="font-mono tabular-nums text-white text-base font-semibold mt-0.5">
                {analytics.notRelevantCount} ({(100 - analytics.relevantPercentage).toFixed(1)}%)
              </p>
            </div>
          </div>
        </div>

        {/* Chart 3: Confidentiality Distribution */}
        <div className="lg:col-span-4 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
          <h2 className="text-sm font-semibold text-white">Confidentiality Distribution</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">Low, Medium, and High sensitivity mix</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.byConfidentiality} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="level" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Documents" radius={[4, 4, 0, 0]}>
                  {analytics.byConfidentiality.map((item, idx) => (
                    <Cell key={item.level} fill={CONF_COLORS[idx % CONF_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Case-Related vs Non-Case-Related */}
        <div className="lg:col-span-4 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
          <h2 className="text-sm font-semibold text-white">Case-Related vs Non-Case-Related</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Weighted by category probabilities (0.65–0.95)
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.byCaseStatus}
                layout="vertical"
                margin={{ top: 10, right: 16, left: 20, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={108}
                  tick={{ fill: '#CBD5E1', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="value" name="Documents" radius={[0, 4, 4, 0]}>
                  <Cell fill="#6366F1" />
                  <Cell fill="#475569" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 5: Document Generation Timeline Statistics */}
        <div className="lg:col-span-4 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
          <h2 className="text-sm font-semibold text-white">Document Generation Statistics</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Quarterly volume across the 3-year synthetic date horizon
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.byQuarter} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Records"
                  stroke="#3B82F6"
                  fill="rgba(59,130,246,0.18)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Documents Table */}
      <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
        <div className="p-5 border-b border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Recent Generated Documents</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Showing {filteredRecords.length.toLocaleString()} matching synthetic records · Click any
              row to inspect all 11 fields and scoring rules
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, sender, keywords..."
                aria-label="Search documents"
                className="pl-9 pr-3 py-2 text-xs bg-[#080B12] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 w-56"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by document category"
              className="px-3 py-2 text-xs bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">All Categories</option>
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c.name} value={c.name as DocumentCategory}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={classificationFilter}
              onChange={(e) => {
                setClassificationFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by classification"
              className="px-3 py-2 text-xs bg-[#080B12] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">All Classifications</option>
              <option value="Relevant">Relevant</option>
              <option value="Not Relevant">Not Relevant</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800/80 text-slate-400 bg-[#0B101B]">
                <th className="py-3 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('Document_ID')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                  >
                    <span>Document ID</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('Document_Type')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                  >
                    <span>Category</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 font-medium">Sender</th>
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
                <th className="py-3 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('File_Size_KB')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer ml-auto"
                  >
                    <span>Size (KB)</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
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
                <th className="py-3 px-4 font-medium">Classification</th>
                <th className="py-3 px-4 font-medium text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    No records match the current search or filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((rec) => (
                  <tr
                    key={rec.Document_ID}
                    onClick={() => onInspectRecord(rec)}
                    className="hover:bg-slate-800/35 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-blue-300 font-medium">
                      {rec.Document_ID}
                    </td>
                    <td className="py-3 px-4 text-slate-200 font-medium">{rec.Document_Type}</td>
                    <td className="py-3 px-4 font-mono text-slate-400 max-w-[180px] truncate">
                      {rec.Sender}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-300">{rec.Date}</td>
                    <td className="py-3 px-4 text-slate-300">{rec.Confidentiality}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-300">
                      {rec.File_Size_KB.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold text-white">
                      {rec.Relevance_Score >= 0 ? `+${rec.Relevance_Score}` : rec.Relevance_Score}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-medium ${
                          rec.Classification === 'Relevant' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {rec.Classification}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectRecord(rec);
                        }}
                        aria-label={`Inspect ${rec.Document_ID}`}
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3.5 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono tabular-nums">
            Page {safePage} of {totalPages} · {filteredRecords.length.toLocaleString()} records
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
