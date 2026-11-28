import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  MessageSquareText,
  ChevronDown,
  ChevronUp,
  Presentation,
  HelpCircle,
} from 'lucide-react';
import { PRESENTATION_SLIDES, VIVA_QUESTIONS, type VivaQuestion } from '../data/documentationData';

type ModeTab = 'slides' | 'viva';

const VIVA_CATEGORIES: ('All' | VivaQuestion['category'])[] = [
  'All',
  'Basic',
  'Technical',
  'Python',
  'Machine Learning',
  'Architecture',
  'Limitations & Future Scope',
];

export function PresentationPage() {
  const [tab, setTab] = useState<ModeTab>('slides');
  const [slideIndex, setSlideIndex] = useState<number>(0);
  const [showNotes, setShowNotes] = useState<boolean>(true);
  const [fullScreen, setFullScreen] = useState<boolean>(false);

  const [vivaCategory, setVivaCategory] = useState<'All' | VivaQuestion['category']>('All');
  const [openViva, setOpenViva] = useState<Record<number, boolean>>({ 0: true, 1: true });

  const slide = PRESENTATION_SLIDES[slideIndex];

  useEffect(() => {
    if (tab !== 'slides') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlideIndex((i) => Math.min(PRESENTATION_SLIDES.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape' && fullScreen) {
        setFullScreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, fullScreen]);

  const filteredViva =
    vivaCategory === 'All'
      ? VIVA_QUESTIONS
      : VIVA_QUESTIONS.filter((q) => q.category === vivaCategory);

  const slideDeckContent = (
    <div
      className={
        fullScreen
          ? 'fixed inset-0 z-50 bg-[#070A11] flex flex-col justify-between p-6 lg:p-12 overflow-y-auto'
          : 'space-y-6'
      }
    >
      {/* Top Deck Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
          <span className="text-blue-400 font-semibold">
            Slide {String(slide.number).padStart(2, '0')} / {PRESENTATION_SLIDES.length}
          </span>
          <span>·</span>
          <span>Use Arrow Keys or Space to navigate</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              showNotes
                ? 'bg-blue-600/20 border-blue-500/50 text-blue-300'
                : 'bg-[#0E1420] border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>{showNotes ? 'Hide Speaker Notes' : 'Show Speaker Notes'}</span>
          </button>

          <button
            type="button"
            onClick={() => setFullScreen((f) => !f)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#131B2B] hover:bg-[#1C2840] border border-slate-700/80 text-slate-200 cursor-pointer"
          >
            {fullScreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit Full Screen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Full Screen Deck</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Presentation Slide Card */}
      <div className="rounded-2xl bg-[#0E1420] border border-slate-800/90 p-8 lg:p-12 min-h-[420px] flex flex-col justify-between">
        <div className="space-y-6">
          <div>
            <p className="text-xs font-mono text-blue-400">
              DiscoSynth AI · Academic Project Review · Slide {String(slide.number).padStart(2, '0')}
            </p>
            <h2
              className="mt-2 font-display font-bold text-white tracking-tight"
              style={{ fontSize: 'clamp(1.75rem, 3vw, 2.75rem)' }}
            >
              {slide.title}
            </h2>
            <p className="mt-2 text-base text-slate-400">{slide.subtitle}</p>
          </div>

          <ul className="space-y-3.5 pt-2">
            {slide.bullets.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm lg:text-base text-slate-200">
                <span className="font-mono text-xs text-blue-400 mt-1 shrink-0">
                  0{idx + 1}.
                </span>
                <span className="leading-relaxed">{bullet}</span>
              </li>
            ))}
          </ul>

          {slide.highlightMetric && (
            <div className="mt-4 p-4 rounded-xl bg-[#080B12] border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400">{slide.highlightMetric.label}</p>
                <p className="text-lg font-bold font-mono text-blue-300 mt-0.5">
                  {slide.highlightMetric.value}
                </p>
              </div>
              <p className="text-xs text-slate-400 max-w-md">{slide.highlightMetric.note}</p>
            </div>
          )}
        </div>

        {/* Slide Progress Bar */}
        <div className="pt-8 mt-8 border-t border-slate-800/80 flex items-center justify-between gap-4">
          <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-200"
              style={{ width: `${((slideIndex + 1) / PRESENTATION_SLIDES.length) * 100}%` }}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={slideIndex === 0}
              onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#131B2B] hover:bg-[#1C2840] text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={slideIndex === PRESENTATION_SLIDES.length - 1}
              onClick={() =>
                setSlideIndex((i) => Math.min(PRESENTATION_SLIDES.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 cursor-pointer"
            >
              <span>Next Slide</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Speaker Notes Panel */}
      {showNotes && (
        <div className="p-5 rounded-xl bg-[#0B101B] border border-slate-800/80">
          <p className="text-xs font-semibold text-violet-300 mb-1.5">
            Student Speaker Notes (Suggested Talking Points)
          </p>
          <p className="text-sm text-slate-300 leading-relaxed">{slide.speakerNotes}</p>
        </div>
      )}

      {/* Slide Jump Strip */}
      {!fullScreen && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {PRESENTATION_SLIDES.map((s, idx) => (
            <button
              key={s.number}
              type="button"
              onClick={() => setSlideIndex(idx)}
              className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                idx === slideIndex
                  ? 'bg-blue-600/20 border-blue-500 text-white'
                  : 'bg-[#0E1420] border-slate-800/80 text-slate-400 hover:text-white'
              }`}
            >
              <span className="font-mono text-[10px] text-blue-400 block">
                {String(s.number).padStart(2, '0')}
              </span>
              <span className="text-[11px] font-medium line-clamp-1 mt-0.5">{s.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-[1440px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <p className="text-xs text-violet-400 font-medium">
            Academic Review &amp; Defence Toolkit · SRM University-AP
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
            Faculty Presentation Mode &amp; Viva Preparation
          </h1>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-[#0E1420] border border-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setTab('slides')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'slides' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>14-Slide Presentation</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('viva')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'viva' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Viva Q&amp;A ({VIVA_QUESTIONS.length})</span>
          </button>
        </div>
      </div>

      {tab === 'slides' ? (
        slideDeckContent
      ) : (
        <div className="space-y-6">
          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            {VIVA_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setVivaCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  vivaCategory === cat
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-[#0E1420] border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredViva.map((item, idx) => {
              const isOpen = Boolean(openViva[idx]);
              return (
                <div
                  key={item.question}
                  className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenViva((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-800/25 transition-colors cursor-pointer"
                  >
                    <div>
                      <span className="text-[11px] font-mono text-blue-400">{item.category}</span>
                      <p className="mt-1 text-sm font-semibold text-white">{item.question}</p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-2 border-t border-slate-800/60 text-sm text-slate-300 leading-relaxed">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
