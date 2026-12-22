import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Code2,
  Download,
  Menu,
  SlidersHorizontal,
  Tablet,
  X,
} from 'lucide-react';
import {
  APP_META,
  DEFAULT_CONFIG,
  HomeFrameConfig,
} from './data/versionAndManual';
import { downloadAndroidProjectZip } from './generators/androidProjectGenerator';
import { HomeFrameIcon } from './components/HomeFrameIcon';
import { TabletSimulator } from './components/TabletSimulator';
import { ConfigAndIconView } from './components/ConfigAndIconView';
import { ManualAndVersionsView } from './components/ManualAndVersionsView';
import { SourceAndBuildView } from './components/SourceAndBuildView';

type TabId = 'simulator' | 'config' | 'manual' | 'source';

const STORAGE_KEY = 'homeframe_studio_config_v1';

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'simulator', label: 'Tablet szimulátor', icon: Tablet },
  { id: 'config', label: 'Konfiguráció és ikon', icon: SlidersHorizontal },
  { id: 'manual', label: 'Kézikönyv és verziók', icon: BookOpen },
  { id: 'source', label: 'Forráskód és APK', icon: Code2 },
];

function loadSavedConfig(): HomeFrameConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<HomeFrameConfig>;
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('simulator');
  const [config, setConfig] = useState<HomeFrameConfig>(loadSavedConfig);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Storage unavailable
    }
  }, [config]);

  useEffect(() => {
    if (!exportMessage) return;
    const id = window.setTimeout(() => setExportMessage(null), 4000);
    return () => window.clearTimeout(id);
  }, [exportMessage]);

  const handleDownloadZip = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const fileName = await downloadAndroidProjectZip(config);
      setExportMessage(`Letöltve: ${fileName}`);
    } catch {
      setExportMessage('Hiba történt a ZIP csomagolása közben. Próbáld újra.');
    } finally {
      setIsExporting(false);
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobil fiók háttér */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Bal oldalsáv (252px desktop, drawer mobil) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[252px] shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('simulator');
              setMobileNavOpen(false);
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <HomeFrameIcon size={32} shape="rounded" />
            <span className="font-semibold text-base tracking-tight text-slate-900">
              {APP_META.name}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Menü bezárása"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Fő navigáció">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-sky-50 text-sky-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-sky-600' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1 font-mono tabular-nums">
          <div className="text-slate-800 font-medium">
            v{APP_META.versionName} (build {APP_META.versionCode})
          </div>
          <div>{APP_META.minAndroidLabel} · Kotlin + WebView</div>
        </div>
      </aside>

      {/* Jobb fő munkaterület */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Felső fejléc (Breadcrumb + 1 elsődleges művelet) */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 bg-white/95 backdrop-blur-xs border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Navigáció megnyitása"
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                {APP_META.name}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-slate-900 truncate">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {exportMessage && (
              <span className="hidden md:inline text-xs text-emerald-700 font-medium whitespace-nowrap">
                {exportMessage}
              </span>
            )}
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting
                ? 'Csomagolás...'
                : `v${APP_META.versionName} ZIP letöltése`}
            </button>
          </div>
        </header>

        {/* Fő tartalom */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeTab === 'simulator' && (
            <TabletSimulator config={config} onChangeConfig={setConfig} />
          )}
          {activeTab === 'config' && (
            <ConfigAndIconView config={config} onChangeConfig={setConfig} />
          )}
          {activeTab === 'manual' && <ManualAndVersionsView />}
          {activeTab === 'source' && (
            <SourceAndBuildView
              config={config}
              onDownloadZip={handleDownloadZip}
              isExporting={isExporting}
            />
          )}
        </main>
      </div>
    </div>
  );
}
