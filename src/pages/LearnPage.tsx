import { useState } from 'react';
import { ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import { LEARNING_CARDS } from '../data/documentationData';

const WALKTHROUGH_STEPS = [
  {
    step: 1,
    title: 'Define Batch Size & Optional Seed',
    summary:
      'You tell DiscoSynth AI how many synthetic legal records to create (between 1 and 1,000) and optionally supply a numeric seed like 2026 so anyone can reproduce the exact same dataset.',
    example: 'Input: count = 250, seed = 2026 → Validation passes (1 <= 250 <= 1000).',
  },
  {
    step: 2,
    title: 'Sample Document Category & Metadata',
    summary:
      'For every row, the generator picks one of 6 legal categories, builds a unique ID (DOC-0001), synthesizes Sender/Recipient emails, picks a date in the past 3 years, assigns Low/Medium/High confidentiality, draws 3 unique category keywords, and picks a file size (50–5,000 KB).',
    example: 'DOC-0001 → Court Filing | High | "motion, docket, subpoena" | 3,120 KB.',
  },
  {
    step: 3,
    title: 'Apply Domain Probabilities (Case & Privilege)',
    summary:
      'NumPy evaluates Case_Related using the category’s calibrated probability (0.95 for Court Filing down to 0.65 for Email). Only Email documents can receive Privilege_Flag = True (25% probability).',
    example: 'Court Filing (p = 0.95) → Case_Related = True, Privilege_Flag = False.',
  },
  {
    step: 4,
    title: 'Compute Deterministic Relevance Score',
    summary:
      'Starting from 0, the rule engine adds +2 for Case_Related, +2 for high-priority types or +1 for supporting types, and subtracts -1 for Privilege_Flag. Score >= 2 becomes Relevant; Score < 2 becomes Not Relevant.',
    example: '0 + 2 (Case) + 2 (Court Filing) + 0 (No Privilege) = +4 → Relevant.',
  },
  {
    step: 5,
    title: 'Structure, Visualise & Export',
    summary:
      'All records form an exact 11-column DataFrame. Live Workspace charts update dynamically, Document Explorer filters across any column, and RFC-4180 CSV export delivers clean data for spreadsheets or separate ML studies.',
    example: 'Output: 250 × 11 structured dataset exported as discosynth_synthetic_legal_metadata.csv.',
  },
];

export function LearnPage() {
  const [selectedCardId, setSelectedCardId] = useState<number>(1);
  const [walkthroughStep, setWalkthroughStep] = useState<number>(0);

  const selectedCard =
    LEARNING_CARDS.find((c) => c.id === selectedCardId) || LEARNING_CARDS[0];
  const currentWalkthrough = WALKTHROUGH_STEPS[walkthroughStep];

  return (
    <div className="p-6 lg:p-8 space-y-10 max-w-[1440px] mx-auto">
      <div className="pb-6 border-b border-slate-800/80">
        <p className="text-xs text-blue-400 font-medium">
          Interactive Learning &amp; Explanation Centre
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
          Understand DiscoSynth AI
        </h1>
        <p className="mt-2 text-sm text-slate-400 max-w-3xl">
          Beginner-friendly conceptual guides explaining synthetic data, legal metadata, probability
          sampling, Pandas DataFrames, confusion matrices, target leakage, and OCR—with real-world
          analogies and runnable project examples.
        </p>
      </div>

      {/* Interactive Pipeline Walkthrough: How does the entire project work? */}
      <section className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-violet-400 font-medium">Interactive Step-by-Step Tour</p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-white">
              How does the entire project work?
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            Step {walkthroughStep + 1} of {WALKTHROUGH_STEPS.length}
          </span>
        </div>

        {/* Progress Tabs */}
        <div className="grid grid-cols-5 gap-2">
          {WALKTHROUGH_STEPS.map((st, idx) => (
            <button
              key={st.step}
              type="button"
              onClick={() => setWalkthroughStep(idx)}
              className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                idx === walkthroughStep
                  ? 'bg-blue-600/20 border-blue-500 text-white'
                  : idx < walkthroughStep
                  ? 'bg-[#121A2C] border-slate-700/80 text-slate-300'
                  : 'bg-[#080B12] border-slate-800/80 text-slate-500 hover:text-slate-300'
              }`}
            >
              <span className="font-mono text-[11px] text-blue-400 block">0{st.step}</span>
              <span className="text-xs font-medium line-clamp-1 mt-0.5">{st.title}</span>
            </button>
          ))}
        </div>

        <div className="p-6 rounded-xl bg-[#080B12] border border-slate-800/80 space-y-4">
          <h3 className="font-display text-lg font-semibold text-white">
            0{currentWalkthrough.step}. {currentWalkthrough.title}
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
            {currentWalkthrough.summary}
          </p>
          <div className="p-3.5 rounded-lg bg-[#0E1420] border border-slate-800/80 font-mono text-xs text-blue-300">
            {currentWalkthrough.example}
          </div>
          <div className="pt-2 flex items-center justify-between">
            <button
              type="button"
              disabled={walkthroughStep === 0}
              onClick={() => setWalkthroughStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#131B2B] hover:bg-[#1C2840] text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous Step</span>
            </button>
            <button
              type="button"
              disabled={walkthroughStep === WALKTHROUGH_STEPS.length - 1}
              onClick={() =>
                setWalkthroughStep((s) => Math.min(WALKTHROUGH_STEPS.length - 1, s + 1))
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 cursor-pointer"
            >
              <span>Next Step</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 10 Interactive Learning Cards */}
      <section className="space-y-5">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-blue-400" />
          <h2 className="font-display text-xl font-bold text-white">
            10 Core Concept Learning Cards
          </h2>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Concept Selector List */}
          <div className="lg:col-span-5 space-y-2">
            {LEARNING_CARDS.map((card) => {
              const active = card.id === selectedCard.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedCardId(card.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600/20 border-blue-500 text-white'
                      : 'bg-[#0E1420] border-slate-800/80 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  <span className="font-mono text-xs text-blue-400 tabular-nums w-6 shrink-0">
                    {String(card.id).padStart(2, '0')}.
                  </span>
                  <span className="text-xs font-medium">{card.title}</span>
                </button>
              );
            })}
          </div>

          {/* Active Card Detail Panel */}
          <div className="lg:col-span-7 p-6 lg:p-8 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-6">
            <div>
              <p className="text-xs font-mono text-blue-400">
                Concept {String(selectedCard.id).padStart(2, '0')} of 10
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">
                {selectedCard.title}
              </h3>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <h4 className="text-xs font-semibold text-slate-400 mb-1">Simple Definition</h4>
                <p className="text-slate-200 leading-relaxed">{selectedCard.definition}</p>
              </div>

              <div className="pt-4 border-t border-slate-800/70">
                <h4 className="text-xs font-semibold text-slate-400 mb-1">Real-World Analogy</h4>
                <p className="text-slate-300 leading-relaxed">{selectedCard.analogy}</p>
              </div>

              <div className="pt-4 border-t border-slate-800/70">
                <h4 className="text-xs font-semibold text-slate-400 mb-1">
                  How It Applies to DiscoSynth AI
                </h4>
                <p className="text-slate-300 leading-relaxed">{selectedCard.application}</p>
              </div>

              <div className="pt-4 border-t border-slate-800/70">
                <h4 className="text-xs font-semibold text-slate-400 mb-1.5">Concrete Example</h4>
                <div className="p-3.5 rounded-lg bg-[#080B12] border border-slate-800/80 text-xs font-mono text-blue-200 leading-relaxed">
                  {selectedCard.example}
                </div>
              </div>

              {selectedCard.codeSnippet && (
                <div className="pt-2">
                  <h4 className="text-xs font-semibold text-slate-400 mb-1.5">
                    Relevant Python Code Snippet
                  </h4>
                  <pre className="p-4 rounded-lg bg-[#080B12] border border-slate-800/80 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                    {selectedCard.codeSnippet}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
