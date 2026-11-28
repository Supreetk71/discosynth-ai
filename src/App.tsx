import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Database,
  FolderSearch,
  Scale,
  BarChart3,
  Award,
  BookOpen,
  GraduationCap,
  Presentation,
  Info,
  Menu,
  X,
  Home,
  Image as ImageIcon,
  Terminal,
} from 'lucide-react';
import {
  computeDatasetAnalytics,
  generateSyntheticDataset,
  type LegalDocumentRecord,
} from './lib/legalEngine';
import {
  apiAddDocumentRecord,
  apiDeleteDocumentRecord,
  apiExportDataset,
  apiGenerateDataset,
  apiImportDocumentRecords,
} from './services/api';
import type { CustomDocumentInput } from './lib/documentIntake';
import { AddDocumentsModal } from './components/AddDocumentsModal';
import type { PageId } from './types/navigation';
import { OverviewPage } from './pages/OverviewPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { GeneratorPage } from './pages/GeneratorPage';
import { ExplorerPage } from './pages/ExplorerPage';
import { ClassifierPage } from './pages/ClassifierPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ModelEvaluationPage } from './pages/ModelEvaluationPage';
import { DocumentationPage } from './pages/DocumentationPage';
import { LearnPage } from './pages/LearnPage';
import { PresentationPage } from './pages/PresentationPage';
import { AboutPage } from './pages/AboutPage';
import { VisualStudioPage } from './pages/VisualStudioPage';
import { ApiConsolePage } from './pages/ApiConsolePage';
import { RecordInspectorDrawer } from './components/RecordInspectorDrawer';
import { ToastBanner, type ToastMessage } from './components/ToastBanner';

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof LayoutDashboard;
  group: 'Platform' | 'Academic & Review';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: Home, group: 'Platform' },
  { id: 'workspace', label: 'Workspace', icon: LayoutDashboard, group: 'Platform' },
  { id: 'generator', label: 'Dataset Generator', icon: Database, group: 'Platform' },
  { id: 'explorer', label: 'Document Explorer', icon: FolderSearch, group: 'Platform' },
  { id: 'classifier', label: 'Relevance Classifier', icon: Scale, group: 'Platform' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'Platform' },
  { id: 'visual-studio', label: 'Visual Asset Studio', icon: ImageIcon, group: 'Platform' },
  { id: 'api-console', label: 'Backend API Console', icon: Terminal, group: 'Platform' },
  { id: 'evaluation', label: 'Model Evaluation', icon: Award, group: 'Academic & Review' },
  { id: 'documentation', label: 'Project Documentation', icon: BookOpen, group: 'Academic & Review' },
  { id: 'learn', label: 'Understand DiscoSynth', icon: GraduationCap, group: 'Academic & Review' },
  { id: 'presentation', label: 'Faculty Presentation', icon: Presentation, group: 'Academic & Review' },
  { id: 'about', label: 'About Project', icon: Info, group: 'Academic & Review' },
];

const PAGE_TITLES: Record<PageId, string> = {
  overview: 'Overview',
  workspace: 'Workspace',
  generator: 'Dataset Generator',
  explorer: 'Document Explorer',
  classifier: 'Relevance Classifier',
  analytics: 'Analytics',
  'visual-studio': 'Visual Asset Studio',
  'api-console': 'Backend API Console',
  evaluation: 'Model Evaluation',
  documentation: 'Project Documentation',
  learn: 'Understand DiscoSynth AI',
  presentation: 'Faculty Presentation Mode',
  about: 'About Project',
};

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Initialize synchronously with a real 250-record synthetic dataset (seed 2026)
  // so there is zero empty flash, then keep all generations routed through /api/dataset/generate
  const [records, setRecords] = useState<LegalDocumentRecord[]>(() => {
    return generateSyntheticDataset({ count: 250, seed: 2026 }).records;
  });
  const [seedUsed, setSeedUsed] = useState<number | null>(2026);
  const [generatedAt, setGeneratedAt] = useState<string | null>(() => new Date().toISOString());
  const [executionMs, setExecutionMs] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [inspectedRecord, setInspectedRecord] = useState<LegalDocumentRecord | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4000);
  }, []);

  // Dynamically compute live dataset statistics from actual records (never hardcoded)
  const analytics = useMemo(() => computeDatasetAnalytics(records), [records]);

  const handleGenerate = useCallback(
    async (count: number, seed?: number) => {
      setIsGenerating(true);
      setGenError(null);
      try {
        const res = await apiGenerateDataset(count, seed);
        setRecords(res.records);
        setSeedUsed(res.seedUsed);
        setGeneratedAt(res.generatedAt);
        setExecutionMs(res.executionMs);
        showToast(
          'success',
          `Generated ${res.records.length.toLocaleString()} synthetic legal records (Seed ${res.seedUsed}).`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Generation failed.';
        setGenError(msg);
        showToast('error', msg);
      } finally {
        setIsGenerating(false);
      }
    },
    [showToast]
  );

  // Load persisted active batch from backend API on mount
  const syncFromBackend = useCallback(async () => {
    try {
      const res = await fetch('/api/dataset/current');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.records) && data.records.length > 0) {
        setRecords(data.records);
        setSeedUsed(data.seedUsed ?? null);
        setGeneratedAt(data.generatedAt ?? null);
        setExecutionMs(data.executionMs ?? null);
      }
    } catch {
      // Keep local deterministic seed-2026 batch if API warms up
    }
  }, []);

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  const handleAddRecord = useCallback(
    async (doc: CustomDocumentInput) => {
      const res = await apiAddDocumentRecord(doc);
      setRecords(res.records);
      setGeneratedAt(new Date().toISOString());
      showToast(
        'success',
        `Added ${res.added.Document_ID} (${res.added.Classification}, Score ${
          res.added.Relevance_Score >= 0
            ? `+${res.added.Relevance_Score}`
            : res.added.Relevance_Score
        }) to active dataset.`
      );
    },
    [showToast]
  );

  const handleImportRecords = useCallback(
    async (docs: Partial<CustomDocumentInput>[], replace = false) => {
      const res = await apiImportDocumentRecords(docs, replace);
      setRecords(res.records);
      setGeneratedAt(new Date().toISOString());
      showToast(
        'success',
        `Imported ${res.importedCount} document${res.importedCount === 1 ? '' : 's'} into active dataset (${res.totalDocuments} total).`
      );
    },
    [showToast]
  );

  const handleDeleteRecord = useCallback(
    async (documentId: string) => {
      try {
        const res = await apiDeleteDocumentRecord(documentId);
        setRecords(res.records);
        setInspectedRecord((curr) =>
          curr?.Document_ID.toUpperCase() === documentId.toUpperCase() ? null : curr
        );
        showToast('success', `Removed ${documentId} from active dataset.`);
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : 'Delete failed.');
      }
    },
    [showToast]
  );

  const handleExport = useCallback(
    async (format: 'csv' | 'json', subset?: LegalDocumentRecord[]) => {
      const target = subset ?? records;
      try {
        await apiExportDataset(target, format);
        showToast(
          'success',
          `Exported ${target.length.toLocaleString()} synthetic records as ${format.toUpperCase()}.`
        );
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : 'Export failed.');
      }
    },
    [records, showToast]
  );

  const navigateTo = useCallback((page: PageId) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Overview renders its clean full-width landing architecture
  if (activePage === 'overview') {
    return (
      <>
        <OverviewPage analytics={analytics} onNavigate={navigateTo} />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const platformNav = NAV_ITEMS.filter((i) => i.group === 'Platform');
  const academicNav = NAV_ITEMS.filter((i) => i.group === 'Academic & Review');

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => navigateTo('overview')}
          className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap cursor-pointer"
        >
          DiscoSynth AI
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div>
          <p className="px-3 mb-2 text-[11px] font-medium text-slate-500">Platform</p>
          <nav className="space-y-1">
            {platformNav.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-blue-600/18 text-blue-300'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/45'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-medium text-slate-500">Academic &amp; Review</p>
          <nav className="space-y-1">
            {academicNav.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-blue-600/18 text-blue-300'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/45'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Quiet Dataset Batch Context Footer */}
      <div className="p-4 border-t border-slate-800/80 text-[11px] text-slate-500 space-y-1">
        <div className="flex items-center justify-between">
          <span>Active Synthetic Batch</span>
          <span className="font-mono tabular-nums text-slate-300">
            {records.length.toLocaleString()} rows
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>SRM University-AP</span>
          <span className="font-mono tabular-nums">2026–2027</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#080B12] text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0A0E17] border-r border-slate-800/80 z-30">
        {renderSidebarNav()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/70 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-64 h-full bg-[#0A0E17] border-r border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarNav()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Workspace Top Bar Contract: Breadcrumb on Left, 1 Primary Action on Right */}
        <header className="sticky top-0 z-20 h-16 px-4 lg:px-8 bg-[#080B12]/90 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/60"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
              <button
                type="button"
                onClick={() => navigateTo('overview')}
                className="hover:text-white transition-colors cursor-pointer shrink-0"
              >
                DiscoSynth AI
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-slate-100 font-medium truncate">
                {PAGE_TITLES[activePage]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activePage !== 'presentation' ? (
              <button
                type="button"
                onClick={() => navigateTo('presentation')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>Faculty Presentation</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateTo('generator')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Live Generator Demo</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 min-w-0">
          {activePage === 'workspace' && (
            <WorkspacePage
              records={records}
              analytics={analytics}
              seedUsed={seedUsed}
              generatedAt={generatedAt}
              isGenerating={isGenerating}
              onQuickGenerate={(n) => handleGenerate(n)}
              onOpenAddDocuments={() => setAddModalOpen(true)}
              onExport={(fmt) => handleExport(fmt)}
              onInspectRecord={setInspectedRecord}
              onNavigate={navigateTo}
            />
          )}

          {activePage === 'generator' && (
            <GeneratorPage
              records={records}
              seedUsed={seedUsed}
              executionMs={executionMs}
              isGenerating={isGenerating}
              errorMessage={genError}
              onGenerate={handleGenerate}
              onExport={(fmt) => handleExport(fmt)}
              onInspectRecord={setInspectedRecord}
            />
          )}

          {activePage === 'explorer' && (
            <ExplorerPage
              records={records}
              onInspectRecord={setInspectedRecord}
              onOpenAddDocuments={() => setAddModalOpen(true)}
              onDeleteRecord={handleDeleteRecord}
              onExportFiltered={(subset, fmt) => handleExport(fmt, subset)}
            />
          )}

          {activePage === 'classifier' && (
            <ClassifierPage onAddClassifiedDocument={handleAddRecord} />
          )}

          {activePage === 'analytics' && (
            <AnalyticsPage
              analytics={analytics}
              seedUsed={seedUsed}
              onExport={(fmt) => handleExport(fmt)}
            />
          )}

          {activePage === 'visual-studio' && (
            <VisualStudioPage onNotify={showToast} />
          )}

          {activePage === 'api-console' && (
            <ApiConsolePage onDatasetMutated={syncFromBackend} />
          )}

          {activePage === 'evaluation' && <ModelEvaluationPage />}

          {activePage === 'documentation' && <DocumentationPage />}

          {activePage === 'learn' && <LearnPage />}

          {activePage === 'presentation' && <PresentationPage />}

          {activePage === 'about' && <AboutPage />}
        </main>
      </div>

      <RecordInspectorDrawer
        record={inspectedRecord}
        onClose={() => setInspectedRecord(null)}
        onDelete={handleDeleteRecord}
      />

      <AddDocumentsModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAddSingle={handleAddRecord}
        onImportBatch={handleImportRecords}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
