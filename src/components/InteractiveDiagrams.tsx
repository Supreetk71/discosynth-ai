import { useState } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';

interface ArchitectureNode {
  id: string;
  step: string;
  title: string;
  layer: 'Pipeline' | 'Downstream ML';
  responsibility: string;
  inputs: string;
  outputs: string;
  libraries: string;
}

const PIPELINE_NODES: ArchitectureNode[] = [
  {
    id: 'user-input',
    step: '01',
    title: 'User Input',
    layer: 'Pipeline',
    responsibility:
      'Captures the desired number of synthetic legal metadata records (1–1,000) and optional numeric random seed from the operator or API request.',
    inputs: 'Record count (int), Optional seed (int)',
    outputs: 'Raw generation configuration payload',
    libraries: 'React UI / Flask JSON payload',
  },
  {
    id: 'validation',
    step: '02',
    title: 'Input Validation',
    layer: 'Pipeline',
    responsibility:
      'Enforces strict integer boundary checks (1 <= n <= 1,000), rejecting zero, negative numbers, non-integers, or counts above 1,000 before allocation.',
    inputs: 'Raw generation configuration payload',
    outputs: 'Validated integer count or 400 validation error',
    libraries: 'Python validation / Express validator',
  },
  {
    id: 'category-selection',
    step: '03',
    title: 'Document Category Selection',
    layer: 'Pipeline',
    responsibility:
      'Randomly selects one of the six legal categories (Contract, Email, Court Filing, Financial Record, Legal Notice, Evidence) for each row.',
    inputs: 'Validated iteration index i in [1..n]',
    outputs: 'Selected Document_Type string',
    libraries: 'Python random.choice',
  },
  {
    id: 'metadata-generation',
    step: '04',
    title: 'Synthetic Metadata Generation',
    layer: 'Pipeline',
    responsibility:
      'Synthesizes unique sequential Document_ID, Sender/Recipient emails, a date within the prior 3 years, confidentiality level, 3 unique category keywords, and file size (50–5,000 KB).',
    inputs: 'Selected Document_Type, seeded PRNG state',
    outputs: 'Base 8 metadata attributes',
    libraries: 'Faker, Python random',
  },
  {
    id: 'flags-generation',
    step: '05',
    title: 'Case-Related & Privilege Flag Generation',
    layer: 'Pipeline',
    responsibility:
      'Samples Case_Related using category probability (0.65–0.95) via NumPy Bernoulli draw, and sets Privilege_Flag exclusively for Email records with 25% probability.',
    inputs: 'Document_Type, category probability table',
    outputs: 'Case_Related (bool), Privilege_Flag (bool)',
    libraries: 'NumPy np.random.choice, random.random',
  },
  {
    id: 'relevance-scoring',
    step: '06',
    title: 'Relevance Score Calculation',
    layer: 'Pipeline',
    responsibility:
      'Initializes score = 0 and applies deterministic additive weights: Case_Related (+2), Court Filing/Evidence/Legal Notice (+2), Contract/Financial Record (+1), Privilege_Flag (-1).',
    inputs: 'Document_Type, Case_Related, Privilege_Flag',
    outputs: 'Integer Relevance_Score in [-1..4]',
    libraries: 'Pure Python deterministic function',
  },
  {
    id: 'classification',
    step: '07',
    title: 'Classification Assignment',
    layer: 'Pipeline',
    responsibility:
      'Applies the binary decision threshold: scores >= 2 are labeled "Relevant"; scores < 2 are labeled "Not Relevant".',
    inputs: 'Integer Relevance_Score',
    outputs: 'Classification label ("Relevant" | "Not Relevant")',
    libraries: 'Deterministic rule threshold',
  },
  {
    id: 'dataframe',
    step: '08',
    title: 'Pandas DataFrame',
    layer: 'Pipeline',
    responsibility:
      'Assembles all generated dictionaries into a structured 11-column tabular DataFrame with strict column ordering and typed values.',
    inputs: 'List of n 11-field record dictionaries',
    outputs: 'Structured Pandas DataFrame (n × 11)',
    libraries: 'Pandas pd.DataFrame',
  },
  {
    id: 'summary',
    step: '09',
    title: 'Dataset Summary',
    layer: 'Pipeline',
    responsibility:
      'Aggregates live category counts, relevance proportions, confidentiality distribution, privileged email counts, and mean file size.',
    inputs: 'Structured Pandas DataFrame',
    outputs: 'Live summary statistics & dashboard charts',
    libraries: 'Pandas value_counts / aggregations',
  },
  {
    id: 'csv-export',
    step: '10',
    title: 'CSV Export',
    layer: 'Pipeline',
    responsibility:
      'Serializes the exact 11-column dataset into a standards-compliant RFC-4180 CSV file (or JSON) for downstream spreadsheets or ML experiments.',
    inputs: 'Structured Pandas DataFrame',
    outputs: 'Downloadable .csv dataset artifact',
    libraries: 'Pandas df.to_csv(index=False)',
  },
];

const DOWNSTREAM_ML_NODE: ArchitectureNode = {
  id: 'downstream-ml',
  step: 'ML',
  title: 'Separate Downstream Model Evaluation Experiment',
  layer: 'Downstream ML',
  responsibility:
    'Consumes the exported 1,000-record CSV offline in an 80/20 train-test split (800 train / 200 test) to benchmark supervised learning metrics against rule-generated labels. Kept strictly independent of live metadata generation.',
  inputs: 'Exported 1,000-row synthetic CSV dataset',
  outputs: 'Historical classification report & [[169, 0], [0, 31]] confusion matrix',
  libraries: 'Scikit-learn, Joblib (listed dependencies)',
};

export function InteractiveArchitectureDiagram() {
  const [active, setActive] = useState<ArchitectureNode>(PIPELINE_NODES[0]);

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Interactive Node Map */}
        <div className="lg:col-span-7 p-5 rounded-xl bg-[#080B12] border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-white">
              Core Synthetic Generation &amp; Scoring Pipeline
            </span>
            <span>Click any stage to inspect</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            {PIPELINE_NODES.map((node, idx) => {
              const isSelected = active.id === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setActive(node)}
                  className={`flex items-center justify-between gap-2 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600/20 border-blue-500 text-white'
                      : 'bg-[#0E1420] border-slate-800/80 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[11px] font-semibold text-blue-400 shrink-0">
                      {node.step}
                    </span>
                    <span className="text-xs font-medium truncate">{node.title}</span>
                  </div>
                  {idx < PIPELINE_NODES.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600 shrink-0 hidden sm:block" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Distinct Downstream ML Evaluation Workflow */}
          <div className="pt-3 border-t border-slate-800/80">
            <div className="flex items-center justify-center text-slate-500 mb-2">
              <ArrowDown className="w-4 h-4" />
              <span className="ml-2 text-[11px]">Exported CSV feeds separate offline experiment</span>
            </div>
            <button
              type="button"
              onClick={() => setActive(DOWNSTREAM_ML_NODE)}
              className={`w-full p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                active.id === DOWNSTREAM_ML_NODE.id
                  ? 'bg-violet-600/20 border-violet-500 text-white'
                  : 'bg-[#121024] border-violet-500/30 text-violet-200 hover:border-violet-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">{DOWNSTREAM_ML_NODE.title}</span>
                <span className="font-mono text-[11px] text-violet-300">Distinct Workflow</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                800 Train / 200 Test offline evaluation · Separate from live deterministic rules
              </p>
            </button>
          </div>
        </div>

        {/* Selected Node Details */}
        <div className="lg:col-span-5 p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-blue-400 font-semibold">
                Stage {active.step} · {active.layer}
              </span>
            </div>
            <h3 className="font-display text-xl font-bold text-white">{active.title}</h3>
            <p className="text-sm text-slate-300 leading-relaxed">{active.responsibility}</p>

            <div className="space-y-3 pt-2 border-t border-slate-800/70 text-xs">
              <div>
                <span className="text-slate-500 block">Inputs</span>
                <span className="font-mono text-slate-200">{active.inputs}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Outputs</span>
                <span className="font-mono text-emerald-300">{active.outputs}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Implementation Modules / Libraries</span>
                <span className="font-mono text-blue-300">{active.libraries}</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 pt-3 border-t border-slate-800/70">
            Data flows strictly forward from validated user parameters to structured DataFrame
            aggregation and CSV export without hidden side effects.
          </p>
        </div>
      </div>
    </div>
  );
}

interface FlowchartSpec {
  id: string;
  title: string;
  explanation: string;
  steps: { label: string; kind: 'start' | 'process' | 'decision' | 'end'; branch?: string }[];
}

const FLOWCHARTS: FlowchartSpec[] = [
  {
    id: 'overall',
    title: '1. Overall Data Generation Pipeline',
    explanation:
      'Shows the end-to-end execution loop from receiving the record count through validation, per-row metadata synthesis, scoring, Pandas DataFrame construction, and CSV export.',
    steps: [
      { label: 'Start: Receive record count n and optional seed', kind: 'start' },
      { label: 'Validate: Is integer n in [1, 1000]?', kind: 'decision', branch: 'No → Return 400 Error' },
      { label: 'Initialize seeded PRNG & empty records list', kind: 'process' },
      { label: 'Loop i = 1..n: Select category, generate metadata & flags', kind: 'process' },
      { label: 'Compute deterministic relevance score & label', kind: 'process' },
      { label: 'Build 11-column Pandas DataFrame & compute summary', kind: 'process' },
      { label: 'End: Display analytics & enable CSV export', kind: 'end' },
    ],
  },
  {
    id: 'category',
    title: '2. Document Category Selection',
    explanation:
      'Demonstrates uniform sampling across all six legal document categories, binding each record to its domain keyword bank and case-related probability.',
    steps: [
      { label: 'Start: Load 6 legal category definitions', kind: 'start' },
      { label: 'Draw uniform random index k in [0..5]', kind: 'process' },
      { label: 'Assign Document_Type = Categories[k]', kind: 'process' },
      { label: 'Lookup Category_Probability & Keyword_Bank[k]', kind: 'process' },
      { label: 'End: Pass category context to metadata generator', kind: 'end' },
    ],
  },
  {
    id: 'case-related',
    title: '3. Case-Related Flag Generation',
    explanation:
      'Uses a Bernoulli probability draw parameterized by the chosen category (e.g., 0.95 for Court Filing/Evidence, 0.65 for Email) via NumPy.',
    steps: [
      { label: 'Start: Receive Document_Type & probability p', kind: 'start' },
      { label: 'Generate uniform random float u in [0.0, 1.0)', kind: 'process' },
      { label: 'Decision: Is u < p?', kind: 'decision', branch: 'False → Case_Related = False' },
      { label: 'Set Case_Related = True', kind: 'process' },
      { label: 'End: Return boolean Case_Related flag', kind: 'end' },
    ],
  },
  {
    id: 'privilege',
    title: '4. Privilege Flag Generation',
    explanation:
      'Enforces the domain constraint that only Email documents may carry a synthetic privilege flag (with 25% probability); all other categories default to False.',
    steps: [
      { label: 'Start: Receive Document_Type', kind: 'start' },
      { label: 'Decision: Is Document_Type == "Email"?', kind: 'decision', branch: 'No → Privilege_Flag = False' },
      { label: 'Draw uniform random float r in [0.0, 1.0)', kind: 'process' },
      { label: 'Decision: Is r < 0.25?', kind: 'decision', branch: 'No → Privilege_Flag = False' },
      { label: 'Set Privilege_Flag = True', kind: 'process' },
      { label: 'End: Return boolean Privilege_Flag', kind: 'end' },
    ],
  },
  {
    id: 'scoring',
    title: '5. Relevance Score Calculation',
    explanation:
      'Traces every additive and subtractive weight starting from baseline 0 to compute the deterministic integer relevance score.',
    steps: [
      { label: 'Start: Initialize score = 0', kind: 'start' },
      { label: 'If Case_Related == True → score += 2', kind: 'decision', branch: 'False → +0' },
      { label: 'If Court Filing / Evidence / Legal Notice → score += 2', kind: 'decision', branch: 'Else check Contract / Financial (+1)' },
      { label: 'If Privilege_Flag == True → score -= 1', kind: 'decision', branch: 'False → +0' },
      { label: 'End: Return final integer Relevance_Score', kind: 'end' },
    ],
  },
  {
    id: 'classification',
    title: '6. Binary Classification Thresholding',
    explanation:
      'Maps the computed integer score cleanly onto the binary academic relevance classes using the fixed cutoff score >= 2.',
    steps: [
      { label: 'Start: Receive integer Relevance_Score', kind: 'start' },
      { label: 'Decision: Is Relevance_Score >= 2?', kind: 'decision', branch: 'No → Classification = "Not Relevant"' },
      { label: 'Assign Classification = "Relevant"', kind: 'process' },
      { label: 'End: Attach Classification column to record', kind: 'end' },
    ],
  },
  {
    id: 'export',
    title: '7. Dataset Export Workflow',
    explanation:
      'Verifies non-empty dataset state, orders all 11 schema columns strictly, escapes comma-delimited keyword strings per RFC-4180, and streams the download.',
    steps: [
      { label: 'Start: User requests CSV or JSON export', kind: 'start' },
      { label: 'Decision: Is active dataset non-empty?', kind: 'decision', branch: 'No → Show empty-state error' },
      { label: 'Enforce exact 11-column schema header ordering', kind: 'process' },
      { label: 'Escape commas/quotes (e.g., Keywords column)', kind: 'process' },
      { label: 'Set Content-Disposition attachment header', kind: 'process' },
      { label: 'End: Deliver downloadable dataset file', kind: 'end' },
    ],
  },
];

export function InteractiveFlowcharts() {
  const [selectedId, setSelectedId] = useState<string>('overall');
  const current = FLOWCHARTS.find((f) => f.id === selectedId) || FLOWCHARTS[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {FLOWCHARTS.map((fc) => (
          <button
            key={fc.id}
            type="button"
            onClick={() => setSelectedId(fc.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              selectedId === fc.id
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-[#0E1420] border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
            }`}
          >
            {fc.title}
          </button>
        ))}
      </div>

      <div className="p-6 rounded-xl bg-[#080B12] border border-slate-800/80 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-white">{current.title}</h3>
          <span className="text-[11px] font-mono text-slate-500">
            {current.steps.length} logical nodes
          </span>
        </div>

        {/* Clean Structured Flowchart Diagram */}
        <div className="flex flex-col items-center py-2">
          {current.steps.map((step, idx) => (
            <div key={idx} className="w-full max-w-xl flex flex-col items-center">
              <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3">
                <div
                  className={`w-full sm:w-96 px-4 py-3 text-xs text-center font-medium border ${
                    step.kind === 'start' || step.kind === 'end'
                      ? 'rounded-full bg-blue-600/15 border-blue-500/50 text-blue-200'
                      : step.kind === 'decision'
                      ? 'rounded-lg bg-violet-600/15 border-violet-500/50 text-violet-100'
                      : 'rounded-lg bg-[#0E1420] border-slate-700/80 text-slate-200'
                  }`}
                >
                  {step.label}
                </div>
                {step.branch && (
                  <div className="flex items-center gap-2 text-[11px] text-amber-300/90 font-mono shrink-0">
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400 hidden sm:block" />
                    <span className="px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/25">
                      {step.branch}
                    </span>
                  </div>
                )}
              </div>
              {idx < current.steps.length - 1 && (
                <div className="flex flex-col items-center my-1 text-slate-600">
                  <div className="w-px h-3 bg-slate-700" />
                  <ArrowDown className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))}
        </div>

        <p className="pt-4 border-t border-slate-800/70 text-xs text-slate-400 leading-relaxed">
          <strong className="text-slate-200">Explanation: </strong>
          {current.explanation}
        </p>
      </div>
    </div>
  );
}
