import React, { useMemo, useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import {
  APP_META,
  CHANGELOG_RELEASES,
  HA_BATTERY_YAML,
  HA_DOORBELL_YAML,
  MANUAL_SECTIONS,
} from '../data/versionAndManual';

export const ManualAndVersionsView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [copiedYaml, setCopiedYaml] = useState(false);
  const [copiedDoorbellYaml, setCopiedDoorbellYaml] = useState(false);

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MANUAL_SECTIONS;
    return MANUAL_SECTIONS.map((sec) => ({
      ...sec,
      items: sec.items.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.detail.toLowerCase().includes(q) ||
          sec.title.toLowerCase().includes(q)
      ),
    })).filter((sec) => sec.items.length > 0);
  }, [query]);

  const handleCopyYaml = async () => {
    try {
      await navigator.clipboard.writeText(HA_BATTERY_YAML);
      setCopiedYaml(true);
      window.setTimeout(() => setCopiedYaml(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCopyDoorbellYaml = async () => {
    try {
      await navigator.clipboard.writeText(HA_DOORBELL_YAML);
      setCopiedDoorbellYaml(true);
      window.setTimeout(() => setCopiedDoorbellYaml(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Beépített kézikönyv és verziótörténet
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ugyanez a dokumentáció kerül be offline az Android alkalmazás rejtett menüjébe, és minden verzióléptetéskor automatikusan együtt frissül.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Keresés a kézikönyvben..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* Verziótörténet */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Verziótörténet</h2>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            Aktuális kiadás: v{APP_META.versionName} · versionCode {APP_META.versionCode} ·{' '}
            {APP_META.minAndroidLabel}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {CHANGELOG_RELEASES.map((release) => (
            <div key={release.versionName} className="pt-4 first:pt-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="font-mono font-semibold text-sky-700 tabular-nums">
                  v{release.versionName}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  build {release.versionCode}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {release.date}
                </span>
              </div>
              <p className="text-sm text-slate-700">{release.summary}</p>
              <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-5">
                {release.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Felhasználói kézikönyv szekciók */}
      {filteredSections.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">
            Nincs találat a(z) „{query}” kifejezésre.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="text-xs font-medium text-sky-700 hover:underline cursor-pointer"
          >
            Szűrés törlése
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredSections.map((section) => (
            <section
              key={section.id}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900">{section.title}</h2>
                <p className="text-sm text-slate-500 mt-0.5">{section.intro}</p>
              </div>

              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {section.items.map((item) => (
                  <div
                    key={item.title}
                    className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6"
                  >
                    <div className="md:col-span-4 text-sm font-medium text-slate-900">
                      {item.title}
                    </div>
                    <div className="md:col-span-8 text-sm text-slate-600 leading-relaxed">
                      {item.detail}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Home Assistant 20-80% akkuvédelem YAML */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Home Assistant 20%–80% akkuvédelem (kész automatizálás)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ez a példa az Android alkalmazás offline kézikönyvében is egy gombnyomással másolható.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyYaml}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedYaml ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Másolva
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                YAML másolása
              </>
            )}
          </button>
        </div>

        <pre className="p-4 rounded-lg bg-[#0B1220] text-sky-100 text-xs font-mono overflow-x-auto leading-relaxed">
          <code>{HA_BATTERY_YAML}</code>
        </pre>
      </section>

      {/* Home Assistant Csengő -> Kapu Kamera felugrás YAML */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Home Assistant Csengő → Kapu Kamera felugrás (kész automatizálás)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              A tableten kapcsold be a „Helyi távvezérlő szerver” opciót, majd cseréld ki a BMAX IP-címét ebben a példában.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyDoorbellYaml}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedDoorbellYaml ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Másolva
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Csengő YAML másolása
              </>
            )}
          </button>
        </div>

        <pre className="p-4 rounded-lg bg-[#0B1220] text-sky-100 text-xs font-mono overflow-x-auto leading-relaxed">
          <code>{HA_DOORBELL_YAML}</code>
        </pre>
      </section>
    </div>
  );
};
