import { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { Sparkles, AlertCircle, Download } from 'lucide-react';
import {
  CATEGORY_MAP,
  type DatasetAnalyticsSummary,
} from '../lib/legalEngine';
import { apiGenerateInsights, type InsightApiResponse } from '../services/api';

interface AnalyticsPageProps {
  analytics: DatasetAnalyticsSummary;
  seedUsed: number | null;
  onExport: (format: 'csv' | 'json') => void;
}

const TOOLTIP_STYLE = {
  backgroundColor: '#0E1420',
  border: '1px solid rgba(148, 163, 184, 0.2)',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#E2E8F0',
};

export function AnalyticsPage({ analytics, seedUsed, onExport }: AnalyticsPageProps) {
  const [insight, setInsight] = useState<InsightApiResponse | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [insightError, setInsightError] = useState<string | null>(null);

  const handleRequestInsight = async () => {
    setInsightLoading(true);
    setInsightError(null);
    try {
      const res = await apiGenerateInsights(analytics);
      setInsight(res);
    } catch (err) {
      setInsightError(err instanceof Error ? err.message : 'Unable to generate commentary.');
    } finally {
      setInsightLoading(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-[1440px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <p className="text-xs text-slate-400">
            Live Synthetic Batch Analytics · n = {analytics.totalDocuments.toLocaleString()}
            {seedUsed !== null ? ` · Seed ${seedUsed}` : ''}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
            Dataset Analytics &amp; Statistical Breakdown
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRequestInsight}
            disabled={insightLoading || analytics.totalDocuments === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{insightLoading ? 'Generating Commentary...' : 'Generate AI Summary'}</span>
          </button>
          <button
            type="button"
            onClick={() => onExport('csv')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-200 bg-[#131B2B] hover:bg-[#1B263B] border border-slate-700/80 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {/* Optional Server-Side Gemini Insight Output */}
      {insightError && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-300">Natural-Language Insight Unavailable</p>
            <p className="mt-0.5 text-rose-200/85">{insightError}</p>
          </div>
        </div>
      )}

      {insight && (
        <div className="p-6 rounded-xl bg-[#101728] border border-violet-500/30 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-violet-300">
              AI Analytical Commentary ({insight.model})
            </span>
            <span className="font-mono">{new Date(insight.generatedAt).toLocaleTimeString()}</span>
          </div>
          <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
            {insight.insight}
          </div>
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
          <h2 className="text-sm font-semibold text-white">File Size Distribution (KB)</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-5">
            Uniform sampling verification across 50 KB to 5,000 KB bins (Mean:{' '}
            {analytics.averageFileSizeKb.toLocaleString()} KB)
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.bySizeBucket} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="range" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Documents" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
          <h2 className="text-sm font-semibold text-white">
            Quarterly Document Timeline (Relevant vs Not Relevant)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-5">
            Synthetic dates spanning three years prior to execution up to the current date
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.byQuarter} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#CBD5E1' }} />
                <Line type="monotone" dataKey="relevant" name="Relevant" stroke="#16A34A" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="notRelevant" name="Not Relevant" stroke="#DC2626" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Top Keywords + Empirical vs Theoretical Probability */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
          <h2 className="text-sm font-semibold text-white">Top Sampled Legal Keywords</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Most frequent terms across the active batch (3 unique keywords per document)
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.topKeywords}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 24, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="keyword"
                  width={100}
                  tick={{ fill: '#CBD5E1', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Occurrences" fill="#7C3AED" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
          <h2 className="text-sm font-semibold text-white">
            Empirical vs Configured Category Case Probabilities
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Live verification comparing observed Case_Related frequency in your generated dataset
            against the theoretical academic probability specification.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800/80 text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Document Category</th>
                  <th className="py-2.5 px-3 font-medium text-right">Records</th>
                  <th className="py-2.5 px-3 font-medium text-right">Target P(Case)</th>
                  <th className="py-2.5 px-3 font-medium text-right">Observed P(Case)</th>
                  <th className="py-2.5 px-3 font-medium text-right">Relevant Rate</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Avg Size</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {analytics.byCategory.map((row) => {
                  const target = CATEGORY_MAP[row.category].caseProbability;
                  const observed = row.total > 0 ? row.caseRelated / row.total : 0;
                  const relRate = row.total > 0 ? (row.relevant / row.total) * 100 : 0;
                  return (
                    <tr key={row.category} className="hover:bg-slate-800/25">
                      <td className="py-3 pr-3 font-semibold text-slate-100">{row.category}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-right text-slate-200">
                        {row.total}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-right text-blue-300">
                        {(target * 100).toFixed(0)}%
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-right text-slate-200">
                        {(observed * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-right text-emerald-400">
                        {relRate.toFixed(1)}%
                      </td>
                      <td className="py-3 pl-3 font-mono tabular-nums text-right text-slate-400">
                        {row.avgSizeKb.toLocaleString()} KB
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
