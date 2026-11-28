import { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { AlertTriangle, Info } from 'lucide-react';

const SPLIT_DATA = [
  { name: 'Training Set (80%)', count: 800, color: '#3B82F6' },
  { name: 'Testing Set (20%)', count: 200, color: '#7C3AED' },
];

const SUPPORT_DATA = [
  { label: 'Relevant (Test Support)', count: 169, color: '#16A34A' },
  { label: 'Not Relevant (Test Support)', count: 31, color: '#DC2626' },
];

const MATRIX_CELLS = [
  {
    key: 'tp',
    actual: 'Relevant',
    predicted: 'Relevant',
    value: 169,
    code: 'True Positive (TP)',
    detail: 'All 169 Relevant test records were predicted as Relevant with zero misses.',
    tone: 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300',
  },
  {
    key: 'fn',
    actual: 'Relevant',
    predicted: 'Not Relevant',
    value: 0,
    code: 'False Negative (FN)',
    detail: '0 Relevant documents were missed in the supplied historical evaluation.',
    tone: 'bg-[#0B101B] border-slate-800 text-slate-400',
  },
  {
    key: 'fp',
    actual: 'Not Relevant',
    predicted: 'Relevant',
    value: 0,
    code: 'False Positive (FP)',
    detail: '0 Not Relevant documents were falsely escalated as Relevant.',
    tone: 'bg-[#0B101B] border-slate-800 text-slate-400',
  },
  {
    key: 'tn',
    actual: 'Not Relevant',
    predicted: 'Not Relevant',
    value: 31,
    code: 'True Negative (TN)',
    detail: 'All 31 Not Relevant test records were accurately identified as Not Relevant.',
    tone: 'bg-blue-500/12 border-blue-500/35 text-blue-300',
  },
];

export function ModelEvaluationPage() {
  const [selectedCell, setSelectedCell] = useState(MATRIX_CELLS[0]);

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-[1440px] mx-auto">
      <div className="pb-6 border-b border-slate-800/80">
        <p className="text-xs text-violet-400 font-medium">
          Supplied Historical Experiment Results · Separate From Live Generated Dataset
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
          Model Evaluation &amp; Critical Results Analysis
        </h1>
        <p className="mt-2 text-sm text-slate-400 max-w-3xl">
          Historical classification report and confusion matrix recorded from the separate 1,000-row
          offline machine-learning evaluation stage, presented alongside mathematical metric
          definitions and rigorous target-leakage analysis.
        </p>
      </div>

      {/* Explicit Academic Provenance Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/8 border border-amber-500/25 text-xs text-amber-100/90">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1 leading-relaxed">
          <p className="font-semibold text-amber-300">
            Important Separation: Supplied Historical Evaluation Results
          </p>
          <p className="text-amber-200/85">
            The figures on this page reflect the <strong>supplied historical experiment output</strong>{' '}
            (1,000 total records; 800 training / 200 testing). They are deliberately isolated from
            your live generated dataset in the Workspace. Because the underlying model architecture
            and training script were not supplied in the specification, no model algorithm name or
            training hyperparameters are fabricated here.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Records', value: '1,000', sub: 'Historical dataset' },
          { label: 'Training Split', value: '800', sub: '80.0% of records' },
          { label: 'Testing Split', value: '200', sub: '20.0% holdout' },
          { label: 'Reported Accuracy', value: '100%', sub: '200 / 200 correct', accent: 'text-emerald-400' },
          { label: 'Relevant Support', value: '169', sub: '84.5% of test set' },
          { label: 'Not Relevant Support', value: '31', sub: '15.5% of test set' },
        ].map((item) => (
          <div
            key={item.label}
            className="p-4 rounded-xl bg-[#0E1420] border border-slate-800/80"
          >
            <p className="text-xs text-slate-400">{item.label}</p>
            <p
              className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
                item.accent || 'text-white'
              }`}
            >
              {item.value}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Interactive Confusion Matrix + Classification Report */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Interactive Confusion Matrix — [[169, 0], [0, 31]]
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Click any quadrant to inspect its exact role in precision, recall, and error analysis.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs items-center">
            <div />
            <div className="text-center font-medium text-slate-400 pb-1">Predicted: Relevant</div>
            <div className="text-center font-medium text-slate-400 pb-1">Predicted: Not Relevant</div>

            <div className="font-medium text-slate-400 pr-2 text-right">Actual: Relevant</div>
            {MATRIX_CELLS.slice(0, 2).map((cell) => (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedCell(cell)}
                className={`p-5 rounded-xl border text-center transition-all cursor-pointer ${cell.tone} ${
                  selectedCell.key === cell.key ? 'ring-2 ring-blue-500' : ''
                }`}
              >
                <div className="text-3xl font-bold font-mono tabular-nums">{cell.value}</div>
                <div className="mt-1 text-[11px] opacity-85">{cell.code}</div>
              </button>
            ))}

            <div className="font-medium text-slate-400 pr-2 text-right">Actual: Not Relevant</div>
            {MATRIX_CELLS.slice(2, 4).map((cell) => (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedCell(cell)}
                className={`p-5 rounded-xl border text-center transition-all cursor-pointer ${cell.tone} ${
                  selectedCell.key === cell.key ? 'ring-2 ring-blue-500' : ''
                }`}
              >
                <div className="text-3xl font-bold font-mono tabular-nums">{cell.value}</div>
                <div className="mt-1 text-[11px] opacity-85">{cell.code}</div>
              </button>
            ))}
          </div>

          <div className="p-4 rounded-lg bg-[#080B12] border border-slate-800/80 text-xs">
            <p className="font-semibold text-white">
              Selected Quadrant: {selectedCell.code} ({selectedCell.value})
            </p>
            <p className="mt-1 text-slate-400 leading-relaxed">{selectedCell.detail}</p>
          </div>
        </div>

        {/* Classification Report & Split Chart */}
        <div className="lg:col-span-6 space-y-6">
          <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
            <h2 className="text-sm font-semibold text-white mb-4">
              Supplied Historical Classification Report (n_test = 200)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800/80 text-slate-400">
                    <th className="py-2 pr-3 font-medium">Class</th>
                    <th className="py-2 px-3 font-medium text-right">Precision</th>
                    <th className="py-2 px-3 font-medium text-right">Recall</th>
                    <th className="py-2 px-3 font-medium text-right">F1-Score</th>
                    <th className="py-2 pl-3 font-medium text-right">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-medium text-emerald-400">Relevant</td>
                    <td className="py-2.5 px-3 text-right text-white">1.00</td>
                    <td className="py-2.5 px-3 text-right text-white">1.00</td>
                    <td className="py-2.5 px-3 text-right text-white">1.00</td>
                    <td className="py-2.5 pl-3 text-right text-slate-300">169</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-medium text-rose-400">Not Relevant</td>
                    <td className="py-2.5 px-3 text-right text-white">1.00</td>
                    <td className="py-2.5 px-3 text-right text-white">1.00</td>
                    <td className="py-2.5 px-3 text-right text-white">1.00</td>
                    <td className="py-2.5 pl-3 text-right text-slate-300">31</td>
                  </tr>
                  <tr className="bg-[#0B101B]">
                    <td className="py-2.5 pr-3 font-sans font-semibold text-slate-200">
                      Accuracy / Weighted Avg
                    </td>
                    <td className="py-2.5 px-3 text-right text-blue-300 font-semibold">1.00</td>
                    <td className="py-2.5 px-3 text-right text-blue-300 font-semibold">1.00</td>
                    <td className="py-2.5 px-3 text-right text-blue-300 font-semibold">1.00</td>
                    <td className="py-2.5 pl-3 text-right text-white font-semibold">200</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80">
              <h3 className="text-xs font-semibold text-white mb-3">Train / Test Split</h3>
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SPLIT_DATA} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0E1420',
                        border: '1px solid rgba(148,163,184,0.2)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {SPLIT_DATA.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-5 rounded-xl bg-[#0E1420] border border-slate-800/80">
              <h3 className="text-xs font-semibold text-white mb-3">Test Set Class Support</h3>
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SUPPORT_DATA} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0E1420',
                        border: '1px solid rgba(148,163,184,0.2)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {SUPPORT_DATA.map((d) => (
                        <Cell key={d.label} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mathematical Metric Formulas */}
      <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80">
        <h2 className="text-sm font-semibold text-white mb-4">
          Evaluation Metric Mathematical Definitions
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            {
              name: 'Accuracy',
              formula: '(TP + TN) / (TP + TN + FP + FN)',
              calc: '(169 + 31) / 200 = 1.000 (100%)',
            },
            {
              name: 'Precision',
              formula: 'TP / (TP + FP)',
              calc: '169 / (169 + 0) = 1.000',
            },
            {
              name: 'Recall (Sensitivity)',
              formula: 'TP / (TP + FN)',
              calc: '169 / (169 + 0) = 1.000',
            },
            {
              name: 'F1-Score',
              formula: '2 × (Precision × Recall) / (Precision + Recall)',
              calc: '2 × (1 × 1) / (1 + 1) = 1.000',
            },
          ].map((m) => (
            <div key={m.name} className="p-4 rounded-lg bg-[#080B12] border border-slate-800/70">
              <p className="font-semibold text-white">{m.name}</p>
              <p className="mt-2 font-mono text-blue-300 text-[11px]">{m.formula}</p>
              <p className="mt-2 font-mono tabular-nums text-slate-400 text-[11px]">{m.calc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Critical Academic Interpretation: Target Leakage & Rule-Generated Labels */}
      <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-4">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-400" />
          <h2 className="text-base font-semibold text-white">
            Critical Academic Interpretation: Why 100% Accuracy Demands Caution
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6 text-xs text-slate-300 leading-relaxed">
          <div className="space-y-1.5">
            <h3 className="font-semibold text-white">1. Deterministic Rule-Generated Labels</h3>
            <p className="text-slate-400">
              In DiscoSynth AI, the target column (<code className="text-blue-300">Classification</code>)
              is computed deterministically from three input columns (
              <code className="text-blue-300">Document_Type</code>,{' '}
              <code className="text-blue-300">Case_Related</code>, and{' '}
              <code className="text-blue-300">Privilege_Flag</code>) with zero stochastic label
              noise. A supervised classifier given those exact features simply rediscovers the
              underlying linear decision boundary.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-white">2. Target Leakage Risk</h3>
            <p className="text-slate-400">
              Because <code className="text-blue-300">Case_Related</code> directly contributes +2
              points (immediately meeting the &gt;= 2 threshold for any non-privileged record), its
              presence as an input feature acts as near-direct target leakage. Perfect test scores
              demonstrate clean feature-label consistency, not legal comprehension.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-white">3. Synthetic vs. Real-World E-Discovery</h3>
            <p className="text-slate-400">
              Authentic litigation discovery involves ambiguous prose, OCR errors, missing headers,
              and nuanced attorney judgment. Real-world legal ML pipelines require human-annotated
              ground truth, full-text NLP representations, and ongoing lawyer-in-the-loop auditing.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
