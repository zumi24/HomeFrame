import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { APP_META, DEFAULT_CONFIG, HomeFrameConfig } from '../data/versionAndManual';
import { HomeFrameIcon, IconShape } from './HomeFrameIcon';

interface ConfigAndIconViewProps {
  config: HomeFrameConfig;
  onChangeConfig: (next: HomeFrameConfig) => void;
}

const ICON_SHAPES: { id: IconShape; label: string }[] = [
  { id: 'rounded', label: 'Lekerekített' },
  { id: 'circle', label: 'Kerek' },
  { id: 'squircle', label: 'Squircle' },
  { id: 'teardrop', label: 'Csepp' },
];

export const ConfigAndIconView: React.FC<ConfigAndIconViewProps> = ({
  config,
  onChangeConfig,
}) => {
  const [selectedShape, setSelectedShape] = useState<IconShape>('rounded');

  const update = <K extends keyof HomeFrameConfig>(key: K, value: HomeFrameConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Alapértelmezett konfiguráció és ikon
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Az itt megadott értékek előre belekerülnek a letöltött Android projektbe, de a tableten a rejtett menüben bármikor átírhatók.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChangeConfig(DEFAULT_CONFIG)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Alapértékek visszaállítása
        </button>
      </div>

      {/* Android Adaptive Icon előnézet */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-base font-semibold text-slate-900">
              HomeFrame ikon — Fali Keret és Okosház
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Vektoros Android Adaptive Icon (<code className="font-mono text-xs text-slate-800">ic_launcher_foreground.xml</code>), amely Android 8–15 között minden kijelzőfelbontáson tűéles, és támogatja az Android 13+ Material You monokróm témát is.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-1.5">
              {ICON_SHAPES.map((shape) => (
                <button
                  key={shape.id}
                  type="button"
                  onClick={() => setSelectedShape(shape.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    selectedShape === shape.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {shape.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div className="text-center space-y-2">
              <HomeFrameIcon size={88} shape={selectedShape} className="shadow-md" />
              <div className="text-xs text-slate-500">Színes (alap)</div>
            </div>
            <div className="text-center space-y-2">
              <HomeFrameIcon
                size={88}
                shape={selectedShape}
                monochrome
                className="shadow-md"
              />
              <div className="text-xs text-slate-500">Material You</div>
            </div>
          </div>
        </div>
      </section>

      {/* Beállítások 2 oszlopos rács */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Bal oszlop: Kapcsolat + Alap Kiosk */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Kapcsolat és kiosk működés
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Csomagazonosító: <span className="font-mono">{APP_META.applicationId}</span> · Helyi HTTP engedélyezve
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tablet neve (pl. eloszoba, nappali — többtabletes akkuvédelemhez)
              </label>
              <input
                type="text"
                value={config.tabletName}
                onChange={(e) => update('tabletName', e.target.value)}
                placeholder="eloszoba"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-mono text-slate-900 focus:outline-none focus:bg-white focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Alapértelmezett Home Assistant URL
              </label>
              <input
                type="text"
                value={config.haUrl}
                onChange={(e) => update('haUrl', e.target.value)}
                placeholder="http://192.168.1.50:8123"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-mono text-slate-900 focus:outline-none focus:bg-white focus:border-sky-500"
              />
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              <ConfigToggle
                label="Teljes képernyős (Immersive) mód"
                description="Állapotsáv és alsó Android gombok elrejtése"
                checked={config.immersiveMode}
                onChange={(v) => update('immersiveMode', v)}
              />
              <ConfigToggle
                label="Kijelző folyamatos ébrentartása"
                description="FLAG_KEEP_SCREEN_ON bekapcsolva"
                checked={config.keepScreenOn}
                onChange={(v) => update('keepScreenOn', v)}
              />
              <ConfigToggle
                label="Automatikus indulás bootkor"
                description="Áramszünet után 3 mp kímélő késleltetéssel indul"
                checked={config.autoStartOnBoot}
                onChange={(v) => update('autoStartOnBoot', v)}
              />
              <ConfigToggle
                label="Kezdőlap (Kiosk Launcher) mód"
                description="Android 12+ biztos indítás alapértelmezett kezdőképernyőként"
                checked={config.kioskLauncherMode}
                onChange={(v) => update('kioskLauncherMode', v)}
              />
              <ConfigToggle
                label="HA felső fejléc elrejtése"
                description="Eltünteti a HA felső sávját (mély Shadow DOM, HACS nélkül)"
                checked={config.hideHaHeader}
                onChange={(v) => update('hideHaHeader', v)}
              />
              <ConfigToggle
                label="HA bal oldalsáv elrejtése"
                description="Eltünteti a HA oldalsó menüjét és menügombját"
                checked={config.hideHaSidebar}
                onChange={(v) => update('hideHaSidebar', v)}
              />
              <ConfigToggle
                label="Watchdog (öngyógyítás)"
                description="Kapcsolat megszakadásakor automatikus újratöltés"
                checked={config.watchdogEnabled}
                onChange={(v) => update('watchdogEnabled', v)}
              />
            </div>

            {config.watchdogEnabled && (
              <div>
                <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                  <span>Watchdog újrapróbálkozás ideje</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {config.watchdogTimeoutSec} mp
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={60}
                  step={5}
                  value={config.watchdogTimeoutSec}
                  onChange={(e) => update('watchdogTimeoutSec', Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                  <span>Kijelző nagyítás (Zoom)</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {config.webZoomPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={130}
                  step={5}
                  value={config.webZoomPercent}
                  onChange={(e) => update('webZoomPercent', Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </div>

              <ConfigToggle
                label="Automatikus visszaugrás a főoldalra"
                description="Aloldalról (pl. kamera, locsoló) tétlenség után visszaugrik a főoldalra"
                checked={config.autoReturnHomeEnabled}
                onChange={(v) => update('autoReturnHomeEnabled', v)}
              />
              {config.autoReturnHomeEnabled && (
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                    <span>Visszaugrás késleltetése</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {config.autoReturnHomeSeconds} mp
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={600}
                    step={15}
                    value={config.autoReturnHomeSeconds}
                    onChange={(e) => update('autoReturnHomeSeconds', Number(e.target.value))}
                    className="w-full accent-sky-600"
                  />
                </div>
              )}

              <ConfigToggle
                label="Napi hajnali csendes memória-frissítés"
                description="Naponta egyszer tétlenségkor üríti a cache-t és újratölt a 24/7 stabilitásért"
                checked={config.dailyRefreshEnabled}
                onChange={(v) => update('dailyRefreshEnabled', v)}
              />
              {config.dailyRefreshEnabled && (
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Napi frissítés órája (0–23)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={config.dailyRefreshHour}
                    onChange={(e) => update('dailyRefreshHour', Number(e.target.value))}
                    className="w-28 px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono tabular-nums"
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Jobb oszlop: Kijelző, Mozgás, Akku és PIN */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Fényerő, képernyőkímélő és akkuvédelem
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mindegyik opció külön kapcsolható a rejtett menüből is.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            <div className="pb-4 space-y-3">
              <ConfigToggle
                label="Éjszakai fényerő-ütemezés"
                description="Automatikus halványítás a megadott órák között"
                checked={config.nightDimEnabled}
                onChange={(v) => update('nightDimEnabled', v)}
              />
              {config.nightDimEnabled && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      Éjszakai kezdet (óra)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={config.nightStartHour}
                      onChange={(e) => update('nightStartHour', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      Éjszakai vég (óra)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={config.nightEndHour}
                      onChange={(e) => update('nightEndHour', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>Nappali fényerő</span>
                      <span className="font-mono tabular-nums">{config.dayBrightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={config.dayBrightness}
                      onChange={(e) => update('dayBrightness', Number(e.target.value))}
                      className="w-full accent-sky-600"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>Éjszakai fényerő</span>
                      <span className="font-mono tabular-nums">{config.nightBrightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={40}
                      value={config.nightBrightness}
                      onChange={(e) => update('nightBrightness', Number(e.target.value))}
                      className="w-full accent-sky-600"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="py-4 space-y-3">
              <ConfigToggle
                label="Képernyőkímélő óra mód"
                description="Tétlenség után sötét óra képernyő"
                checked={config.screensaverEnabled}
                onChange={(v) => update('screensaverEnabled', v)}
              />
              {config.screensaverEnabled && (
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>Tétlenségi idő</span>
                      <span className="font-mono tabular-nums">
                        {config.screensaverMinutes} perc
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={60}
                      value={config.screensaverMinutes}
                      onChange={(e) => update('screensaverMinutes', Number(e.target.value))}
                      className="w-full accent-sky-600"
                    />
                  </div>
                  <ConfigToggle
                    label="Képernyőkímélő óramozgatás (beégés ellen)"
                    description="Percenként finoman elmozdítja az órát a kijelző kíméléséért"
                    checked={config.screensaverPixelShiftEnabled}
                    onChange={(v) => update('screensaverPixelShiftEnabled', v)}
                  />
                  <ConfigToggle
                    label="Akku % megjelenítése a képernyőkímélőn"
                    description="Halványan kiírja a töltöttséget a dátum alatt"
                    checked={config.screensaverShowBatteryEnabled}
                    onChange={(v) => update('screensaverShowBatteryEnabled', v)}
                  />
                </div>
              )}

              <ConfigToggle
                label="Elülső kamerás mozgásérzékelés"
                description="Felébreszti a képernyőt, ha a tablet elé lépsz"
                checked={config.motionWakeEnabled}
                onChange={(v) => update('motionWakeEnabled', v)}
              />
              {config.motionWakeEnabled && (
                <div>
                  <div className="flex justify-between text-xs text-slate-600 mb-1">
                    <span>Mozgás érzékenység</span>
                    <span className="font-mono tabular-nums">
                      {config.motionSensitivity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={90}
                    value={config.motionSensitivity}
                    onChange={(e) => update('motionSensitivity', Number(e.target.value))}
                    className="w-full accent-sky-600"
                  />
                </div>
              )}
            </div>

            <div className="py-4 space-y-3">
              <ConfigToggle
                label="HA → Tablet helyi távvezérlés (csengő kamera)"
                description="Csengőre felébred, megnyitja a kamerát, majd visszaugrik a főoldalra"
                checked={config.remoteApiEnabled}
                onChange={(v) => update('remoteApiEnabled', v)}
              />
              {config.remoteApiEnabled && (
                <div className="space-y-3 pt-1">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                      <span>Csengő / kamera nyitva tartási idő (max 5 perc)</span>
                      <span className="font-mono tabular-nums font-medium text-slate-900">
                        {config.remoteReturnHomeSeconds < 60
                          ? `${config.remoteReturnHomeSeconds} mp`
                          : config.remoteReturnHomeSeconds % 60 === 0
                            ? `${config.remoteReturnHomeSeconds / 60} perc (${config.remoteReturnHomeSeconds} mp)`
                            : `${Math.floor(config.remoteReturnHomeSeconds / 60)} p ${config.remoteReturnHomeSeconds % 60} mp`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={300}
                      step={15}
                      value={config.remoteReturnHomeSeconds}
                      onChange={(e) => update('remoteReturnHomeSeconds', Number(e.target.value))}
                      className="w-full accent-sky-600"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">
                        Helyi port (alap: 2323)
                      </label>
                      <input
                        type="number"
                        min={1024}
                        max={65535}
                        value={config.remoteApiPort}
                        onChange={(e) => update('remoteApiPort', Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">
                        Biztonsági token
                      </label>
                      <input
                        type="text"
                        value={config.remoteApiToken}
                        onChange={(e) => update('remoteApiToken', e.target.value)}
                        placeholder="homeframe123"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 space-y-3">
              <ConfigToggle
                label="Akkumulátor-jelentés (HA Webhook)"
                description="20%–80% töltésvédelemhez küldi a töltöttséget"
                checked={config.batteryWebhookEnabled}
                onChange={(v) => update('batteryWebhookEnabled', v)}
              />
              {config.batteryWebhookEnabled && (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={config.batteryWebhookUrl}
                    onChange={(e) => update('batteryWebhookUrl', e.target.value)}
                    placeholder="http://192.168.1.50:8123/api/webhook/homeframe_battery"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900"
                  />
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>Küldési gyakoriság</span>
                    <span className="font-mono tabular-nums">
                      {config.batteryIntervalMin} percenként
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={30}
                    value={config.batteryIntervalMin}
                    onChange={(e) => update('batteryIntervalMin', Number(e.target.value))}
                    className="w-full accent-sky-600"
                  />
                </div>
              )}

              <ConfigToggle
                label="PIN-kód védelem a rejtett menühöz"
                description="Csak helyes kóddal nyitható meg a beállítások ablak"
                checked={config.pinEnabled}
                onChange={(v) => update('pinEnabled', v)}
              />
              {config.pinEnabled && (
                <div>
                  <label className="block text-xs text-slate-600 mb-1">4 számjegyű PIN</label>
                  <input
                    type="text"
                    maxLength={8}
                    value={config.pinCode}
                    onChange={(e) => update('pinCode', e.target.value.replace(/\D/g, ''))}
                    className="w-36 px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono tracking-widest"
                  />
                </div>
              )}

              <div className="pt-3 space-y-2.5">
                <ConfigToggle
                  label="Automatikus frissítés keresése (GitHub OTA)"
                  description="1-kattintásos frissítés közvetlenül a GitHub Release kiadásból"
                  checked={config.autoUpdateCheckEnabled}
                  onChange={(v) => update('autoUpdateCheckEnabled', v)}
                />
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    GitHub repó (pl. felhasznalo/homeframe)
                  </label>
                  <input
                    type="text"
                    value={config.githubRepo}
                    onChange={(e) => update('githubRepo', e.target.value)}
                    placeholder="felhasznalo/homeframe"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

interface ConfigToggleProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ConfigToggle: React.FC<ConfigToggleProps> = ({
  label,
  description,
  checked,
  onChange,
}) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <div className="min-w-0">
      <div className="text-sm font-medium text-slate-900">{label}</div>
      <div className="text-xs text-slate-500">{description}</div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-sky-600' : 'bg-slate-200'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);
