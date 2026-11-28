import {
  ArrowRight,
  BookOpen,
  Database,
  Scale,
  BarChart3,
  Presentation,
  GraduationCap,
  FileSpreadsheet,
  Sliders,
  ShieldCheck,
} from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import type { DatasetAnalyticsSummary } from '../lib/legalEngine';
import type { PageId } from '../types/navigation';

interface OverviewPageProps {
  analytics: DatasetAnalyticsSummary;
  onNavigate: (page: PageId) => void;
}

const HERO_IMG = '/src/assets/images/hero_legal_neural_1795720477352.jpg';
const DOCS_IMG = '/src/assets/images/visual_digital_documents_1795720477507.jpg';
const INTEL_IMG = '/src/assets/images/visual_data_intelligence_1795720486127.jpg';
const PROCESS_IMG = '/src/assets/images/visual_document_processing_1795720479552.jpg';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Generate synthetic legal metadata',
    detail:
      'Produce 1 to 1,000 reproducible records spanning 6 legal categories with probability-weighted case relevance, dates, synthetic addresses, and category-specific keywords.',
    actionLabel: 'Open Generator',
    target: 'generator' as PageId,
  },
  {
    step: '02',
    title: 'Organise records into structured datasets',
    detail:
      'Conform every generated entry into an exact 11-column relational schema ready for Pandas DataFrames, multi-facet filtering, sorting, and tabular inspection.',
    actionLabel: 'Inspect Explorer',
    target: 'explorer' as PageId,
  },
  {
    step: '03',
    title: 'Apply relevance scoring and classification',
    detail:
      'Evaluate every record through a transparent deterministic rule-based scoring engine (threshold >= 2) with explicit per-rule point attribution.',
    actionLabel: 'Test Classifier',
    target: 'classifier' as PageId,
  },
  {
    step: '04',
    title: 'Analyse results and export reports',
    detail:
      'Calculate live category, confidentiality, and relevance distributions dynamically, export RFC-4180 CSV or JSON datasets, and review historical ML metrics.',
    actionLabel: 'View Analytics',
    target: 'analytics' as PageId,
  },
];

const TECH_STACK = [
  { name: 'Python 3', role: 'Core synthetic generator & scoring specification' },
  { name: 'Pandas', role: '11-column DataFrame construction, aggregation & CSV export' },
  { name: 'NumPy', role: 'Category probability sampling for Case_Related booleans' },
  { name: 'Faker & Random', role: 'Synthetic email addresses, 3-year date spans & keyword sampling' },
  { name: 'Scikit-learn & Joblib', role: 'Listed downstream evaluation & persistence dependencies' },
  { name: 'Flask & Gunicorn', role: 'Deployable Python REST API & WSGI server package' },
  { name: 'React & TypeScript', role: 'Interactive workspace, documentation portal & presentation deck' },
  { name: 'Recharts & Gemini API', role: 'Live dataset visualisations & optional natural-language commentary' },
];

export function OverviewPage({ analytics, onNavigate }: OverviewPageProps) {
  return (
    <div className="min-h-screen bg-[#080B12] text-slate-100">
      {/* Top Bar Contract: Exactly 3 zones (Brand — 5 Nav Links — 1 Primary Action) */}
      <header className="sticky top-0 z-40 bg-[#080B12]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            DiscoSynth AI
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => onNavigate('workspace')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Workspace
            </button>
            <button
              type="button"
              onClick={() => onNavigate('generator')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Generator
            </button>
            <button
              type="button"
              onClick={() => onNavigate('classifier')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Classifier
            </button>
            <button
              type="button"
              onClick={() => onNavigate('documentation')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Documentation
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              About Project
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('workspace')}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Workspace
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div className="absolute inset-0">
          <ResilientImage
            src={HERO_IMG}
            alt="Abstract geometric neural glass lattice representing structured legal metadata intelligence"
            fallbackTitle="DiscoSynth Neural Architecture"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080B12] via-[#080B12]/88 to-[#080B12]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080B12] via-transparent to-[#080B12]/40" />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-24 lg:py-32">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400 mb-6">
              <span className="text-blue-400">SRM University-AP</span>
              <span aria-hidden="true">·</span>
              <span>Department of Computer Science and Engineering</span>
              <span aria-hidden="true">·</span>
              <span>Academic Year 2026–2027</span>
            </div>

            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2.5rem, 4.6vw, 4rem)' }}
            >
              Legal Data. Structured. Classified. Understood.
            </h1>

            <p className="mt-6 text-lg text-slate-300 leading-relaxed max-w-2xl">
              DiscoSynth AI demonstrates how synthetic legal metadata can be generated, organised,
              analysed, and classified through an intelligent data-processing workflow.
            </p>

            <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-2xl">
              Transform Legal Data Into Structured Intelligence — combining an interactive
              synthetic dataset platform, a deterministic rule-based relevance engine, live
              analytics, and a complete 16-chapter technical documentation portal.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('workspace')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Launch Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('documentation')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-100 bg-[#0E1420]/90 hover:bg-[#162033] border border-slate-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-blue-400" />
                <span>Explore Project Documentation</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('presentation')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Presentation className="w-4 h-4 text-violet-400" />
                <span>Faculty Presentation Mode</span>
              </button>
            </div>
          </div>

          {/* Full-width Specification Strip below Hero */}
          <div className="mt-16 pt-8 border-t border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="text-xs text-slate-400">Active Synthetic Dataset</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-white">
                {analytics.totalDocuments.toLocaleString()} records
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.relevantCount.toLocaleString()} relevant · {analytics.notRelevantCount.toLocaleString()} not relevant
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Structured Metadata Schema</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-white">
                11 fields · 6 categories
              </p>
              <p className="mt-1 text-xs text-slate-500">
                1–1,000 records per reproducible batch
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Deterministic Scoring Engine</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-white">
                Score &gt;= 2
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Explicit rule weights (+2, +1, -1) · Non-ML
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Interactive Technical Report</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-white">
                16 chapters · 14 slides
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Architecture, flowcharts, tests &amp; viva prep
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: From Synthetic Data to Structured Intelligence */}
      <section className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-800/70">
        <div className="grid lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-blue-400 mb-3">End-to-End Processing Pipeline</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-white">
                From Synthetic Data to Structured Intelligence
              </h2>
              <p className="mt-4 text-sm text-slate-400 leading-relaxed">
                Real legal corpora are restricted by attorney-client privilege and privacy laws.
                DiscoSynth AI models the structural lifecycle of legal e-discovery using clean,
                privacy-safe synthetic metadata so every algorithmic stage can be audited openly.
              </p>
            </div>

            <div className="mt-8 rounded-xl overflow-hidden border border-slate-800/80 bg-[#0E1420]">
              <ResilientImage
                src={PROCESS_IMG}
                alt="Four sequential glass processing layers filtering unstructured points into aligned data streams"
                fallbackTitle="Four-Stage Document Processing Flow"
                className="w-full h-56 object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-6">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-blue-400 tabular-nums">
                    {item.step}.
                  </span>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">{item.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors cursor-pointer self-start"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Asymmetric Feature Bento */}
      <section className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-800/70">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium text-violet-400 mb-3">Platform Capabilities</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white">
            One platform uniting live execution, academic documentation, and faculty review
          </h2>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Primary Wide Card */}
          <div className="lg:col-span-7 rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden grid sm:grid-cols-12">
            <div className="sm:col-span-7 p-7 flex flex-col justify-between">
              <div>
                <Database className="w-5 h-5 text-blue-400 mb-4" />
                <h3 className="font-display text-xl font-semibold text-white">
                  Synthetic Dataset Generator &amp; Document Explorer
                </h3>
                <p className="mt-3 text-sm text-slate-400 leading-relaxed">
                  Generate up to 1,000 structured records with reproducible numeric seeds, exact
                  category case probabilities (0.65 to 0.95), email-only 25% privilege sampling,
                  three unique keywords per record, and instant CSV/JSON export.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('generator')}
                  className="text-xs font-semibold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Generate Dataset</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('explorer')}
                  className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Browse Records</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="sm:col-span-5 min-h-[220px]">
              <ResilientImage
                src={DOCS_IMG}
                alt="Isometric translucent smoked glass legal document folios"
                fallbackTitle="Digital Legal Metadata Folios"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Secondary Card */}
          <div className="lg:col-span-5 rounded-xl bg-[#0E1420] border border-slate-800/80 p-7 flex flex-col justify-between">
            <div>
              <Scale className="w-5 h-5 text-violet-400 mb-4" />
              <h3 className="font-display text-xl font-semibold text-white">
                Transparent Rule-Based Relevance Engine
              </h3>
              <p className="mt-3 text-sm text-slate-400 leading-relaxed">
                Enter metadata manually or modify three interactive textbook examples (Examples A,
                B, and C) to inspect every scoring addition and subtraction in real time. Strictly
                documented as a deterministic rule engine rather than a trained neural network.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('classifier')}
              className="mt-6 text-xs font-semibold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 cursor-pointer self-start"
            >
              <span>Open Relevance Classifier</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Bottom Row */}
          <div className="lg:col-span-5 rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden flex flex-col">
            <div className="h-44">
              <ResilientImage
                src={INTEL_IMG}
                alt="Dark anodized prism refracting structured blue and indigo light streams"
                fallbackTitle="Structured Data Intelligence"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between">
              <div>
                <BarChart3 className="w-5 h-5 text-blue-400 mb-3" />
                <h3 className="font-display text-lg font-semibold text-white">
                  Live Analytics &amp; Historical Model Evaluation
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Explore live Recharts distributions derived strictly from your generated batch,
                  kept clearly distinct from the supplied 800/200 historical evaluation matrix and
                  its critical target-leakage analysis.
                </p>
              </div>
              <div className="mt-5 flex gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  Live Analytics
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('evaluation')}
                  className="text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                >
                  Model Evaluation
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-6">
            <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 p-7 flex flex-col justify-between">
              <div>
                <BookOpen className="w-5 h-5 text-blue-400 mb-4" />
                <h3 className="font-display text-lg font-semibold text-white">
                  16-Chapter Interactive Documentation
                </h3>
                <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
                  Complete academic report inside the application: clickable system architecture, 7
                  interactive flowcharts, Python/Flask source viewer, and a live executable 12-case
                  test suite.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('documentation')}
                className="mt-6 text-xs font-semibold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 cursor-pointer self-start"
              >
                <span>Read Documentation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 p-7 flex flex-col justify-between">
              <div>
                <GraduationCap className="w-5 h-5 text-violet-400 mb-4" />
                <h3 className="font-display text-lg font-semibold text-white">
                  Understand DiscoSynth &amp; Viva Defence
                </h3>
                <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
                  10 beginner-friendly concept cards, a step-by-step system walkthrough, a
                  full-screen 14-slide Faculty Presentation deck with speaker notes, and structured
                  viva Q&amp;A.
                </p>
              </div>
              <div className="mt-6 flex gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('learn')}
                  className="text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  Learning Centre
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('presentation')}
                  className="text-xs font-semibold text-violet-400 hover:text-violet-300 cursor-pointer"
                >
                  Presentation Mode
                </button>
              </div>
            </div>

            <div className="sm:col-span-2 rounded-xl bg-[#0E1420] border border-slate-800/80 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-white">
                    Academic Honesty &amp; Scope Transparency
                  </h4>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    Every screen separates implemented functionality (synthetic generation,
                    rule-based scoring, CSV export) from unimplemented future scope (OCR, PDF/DOCX
                    extraction, production legal NLP) and historical evaluation outputs.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="px-4 py-2 text-xs font-semibold text-slate-200 bg-[#151E30] hover:bg-[#1C2840] border border-slate-700/80 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Project Team &amp; Credits
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Technology Stack & Academic Attribution */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-blue-400 mb-3">Technology Stack</p>
            <h2 className="font-display text-2xl font-bold text-white mb-6">
              Engineered with verifiable Python data libraries and modern web architecture
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {TECH_STACK.map((tech) => (
                <div
                  key={tech.name}
                  className="p-4 rounded-lg bg-[#0E1420] border border-slate-800/80"
                >
                  <p className="text-sm font-semibold text-white">{tech.name}</p>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">{tech.role}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-violet-400 mb-3">Academic Project Identity</p>
            <div className="p-7 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-5">
              <div>
                <h3 className="font-display text-xl font-bold text-white">SRM University-AP</h3>
                <p className="text-sm text-slate-400 mt-1">
                  School of Engineering and Sciences · Department of Computer Science and
                  Engineering
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Academic Year</span>
                  <span className="font-mono text-slate-200 tabular-nums">2026–2027</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Project Guide</span>
                  <span className="font-medium text-slate-200">Rithvik Konakala</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800/80">
                <p className="text-xs font-medium text-slate-400 mb-3">Project Team</p>
                <div className="space-y-2 text-xs">
                  {[
                    ['S. Varshitha', 'AP24110010252'],
                    ['A. Keerthana', 'AP24110011113'],
                    ['K. Supreet', 'AP24110011933'],
                    ['Ch. Varshini', 'AP24110010076'],
                  ].map(([name, id]) => (
                    <div key={id} className="flex items-center justify-between text-slate-200">
                      <span>{name}</span>
                      <span className="font-mono text-slate-400 tabular-nums">{id}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('workspace')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Enter Workspace</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('presentation')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-200 bg-[#151E30] hover:bg-[#1C2840] border border-slate-700/80 rounded-lg transition-colors cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Start Faculty Review</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            DiscoSynth AI · Academic Project Prototype · SRM University-AP (2026–2027)
          </span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('documentation')}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              Documentation
            </button>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              Understand DiscoSynth
            </button>
            <button
              type="button"
              onClick={() => onNavigate('presentation')}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              Presentation Mode
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              About
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
