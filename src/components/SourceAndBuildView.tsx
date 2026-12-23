import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, KeyRound } from 'lucide-react';
import { APP_META, HomeFrameConfig } from '../data/versionAndManual';
import { generateAndroidProjectFiles } from '../generators/androidProjectGenerator';

interface SourceAndBuildViewProps {
  config: HomeFrameConfig;
  onDownloadZip: () => void;
  isExporting: boolean;
}

const KEYTOOL_CMD =
  'keytool -genkey -v -keystore homeframe.keystore -alias homeframe -keyalg RSA -keysize 2048 -validity 10000';

export const SourceAndBuildView: React.FC<SourceAndBuildViewProps> = ({
  config,
  onDownloadZip,
  isExporting,
}) => {
  const files = useMemo(() => generateAndroidProjectFiles(config), [config]);
  const filePaths = useMemo(() => Object.keys(files).sort(), [files]);
  const [selectedFile, setSelectedFile] = useState<string>(
    'app/src/main/java/hu/homeframe/kiosk/MainActivity.kt'
  );
  const [copiedFile, setCopiedFile] = useState(false);
  const [copiedKeytool, setCopiedKeytool] = useState(false);

  const activeContent = files[selectedFile] ?? files[filePaths[0]] ?? '';

  const totalLines = useMemo(
    () =>
      Object.values(files).reduce((sum, content) => sum + content.split('\n').length, 0),
    [files]
  );

  const copyText = async (text: string, setter: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      window.setTimeout(() => setter(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Android forráskód és APK fordítás
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {filePaths.length} projektfájl · {totalLines} sor Kotlin/XML/Gradle · {APP_META.minAndroidLabel} → {APP_META.targetAndroidLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isExporting}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {isExporting
            ? 'ZIP csomagolása...'
            : `${APP_META.name}-v${APP_META.versionName}-Android.zip letöltése`}
        </button>
      </div>

      {/* 4 lépéses GitHub Actions APK útmutató (Android Studio nélkül) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Így lesz belőle telepíthető HomeFrame-v{APP_META.versionName}.apk 2 perc alatt (Android Studio nélkül)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            A letöltött ZIP tartalmaz egy kész GitHub Actions fordítót (<code className="font-mono text-xs">.github/workflows/build-apk.yml</code>), amely automatikusan lefordítja az alkalmazást a felhőben.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: '01. ZIP letöltése',
              desc: 'Töltsd le a fenti gombbal a teljes projektet és csomagold ki a gépeden.',
            },
            {
              step: '02. Feltöltés GitHubra',
              desc: 'Hozz létre egy privát „HomeFrame” repót, és töltsd fel az összes fájlt (a rejtett .github mappával együtt).',
            },
            {
              step: '03. Automatikus fordítás',
              desc: `Nyisd meg az Actions fület: a GitHub 2 perc alatt legyártja a ${APP_META.name}-v${APP_META.versionName}.apk fájlt.`,
            },
            {
              step: '04. Telepítés tabletre',
              desc: 'Töltsd le az Artifact fájlt, másold a BMAX tabletre, és engedélyezd egyszer az ismeretlen forrásból való telepítést.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5"
            >
              <div className="text-sm font-semibold text-slate-900">{item.step}</div>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Fix aláíró kulcs a későbbi verziók törlés nélküli rátelepítéséhez */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-sky-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Törlés nélküli frissítések (egyszeri 1-kattintásos kulcsgenerálás GitHubon)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => copyText(KEYTOOL_CMD, setCopiedKeytool)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer whitespace-nowrap"
          >
            {copiedKeytool ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Parancs másolva
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Helyi keytool parancs
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Nem kell semmit telepítened a gépedre: a GitHubon az <span className="font-medium text-slate-800">Actions → HomeFrame Aláíró Kulcs Generálása (egyszeri) → Run workflow</span> gomb 30 mp alatt legenerálja a saját kulcsodat egy letölthető <code className="font-mono">GITHUB_SECRETS.txt</code> fájlban. Másold be belőle a 4 értéket (<code className="font-mono">KEY_ALIAS</code>, <code className="font-mono">KEYSTORE_PASSWORD</code>, <code className="font-mono">KEY_PASSWORD</code>, <code className="font-mono">KEYSTORE_BASE64</code>) a <span className="font-medium text-slate-800">Settings → Secrets and variables → Actions</span> menübe — onnantól minden jövőbeli verzió sima „Frissítés” gombbal települ adatvesztés nélkül!
        </p>
      </section>

      {/* Beépített forráskód böngésző */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
          {/* Fájlfa */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70 p-3 max-h-[560px] overflow-y-auto">
            <div className="px-2 pb-2 text-xs font-medium text-slate-500">
              Projektfájlok ({APP_META.name}-v{APP_META.versionName})
            </div>
            <div className="space-y-0.5">
              {filePaths.map((path) => {
                const active = path === selectedFile;
                const shortName = path.split('/').pop() ?? path;
                const dirName = path.includes('/')
                  ? path.slice(0, path.lastIndexOf('/'))
                  : '';
                return (
                  <button
                    key={path}
                    type="button"
                    onClick={() => setSelectedFile(path)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors cursor-pointer flex items-start gap-2 ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 hover:bg-slate-200/60'
                    }`}
                  >
                    <FileCode2
                      className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                        active ? 'text-sky-100' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-medium truncate">
                        {shortName}
                      </div>
                      {dirName && (
                        <div
                          className={`text-[10px] font-mono truncate ${
                            active ? 'text-sky-100/80' : 'text-slate-400'
                          }`}
                        >
                          {dirName}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Kódnéző */}
          <div className="lg:col-span-8 flex flex-col bg-[#0B1220]">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
              <span className="text-xs font-mono text-slate-300 truncate">
                {selectedFile}
              </span>
              <button
                type="button"
                onClick={() => copyText(activeContent, setCopiedFile)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedFile ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Másolva
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Másolás
                  </>
                )}
              </button>
            </div>

            <pre className="flex-1 p-4 text-xs font-mono text-slate-200 overflow-auto max-h-[510px] leading-relaxed">
              <code>{activeContent}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
};
