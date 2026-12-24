import React, { useEffect, useState } from 'react';
import {
  BatteryCharging,
  Bell,
  BookOpen,
  Camera,
  Check,
  Clock,
  Cpu,
  Download,
  Eye,
  Home,
  Lightbulb,
  Lock,
  Menu,
  Moon,
  Power,
  RefreshCw,
  RotateCw,
  Settings,
  Shield,
  Sun,
  Thermometer,
  Trash2,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import {
  APP_META,
  CHANGELOG_RELEASES,
  HomeFrameConfig,
  MANUAL_SECTIONS,
} from '../data/versionAndManual';

interface TabletSimulatorProps {
  config: HomeFrameConfig;
  onChangeConfig: (next: HomeFrameConfig) => void;
}

export const TabletSimulator: React.FC<TabletSimulatorProps> = ({
  config,
  onChangeConfig,
}) => {
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [simulatedPeriod, setSimulatedPeriod] = useState<'day' | 'night'>('day');
  const [screensaverActive, setScreensaverActive] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuTab, setMenuTab] = useState<'settings' | 'manual'>('settings');
  const [settingsSection, setSettingsSection] = useState<
    'basic' | 'display' | 'remote' | 'system' | 'battery' | 'update'
  >('basic');
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  // 5-tap secret corner gesture state
  const [tapCount, setTapCount] = useState(0);
  const [lastTapTime, setLastTapTime] = useState(0);

  // Watchdog disconnect simulation
  const [disconnected, setDisconnected] = useState(false);
  const [watchdogCountdown, setWatchdogCountdown] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Interactive simulated Home Assistant dashboard states
  const [lights, setLights] = useState({
    living: true,
    kitchen: false,
    terrace: true,
    bedroom: false,
  });
  const [targetTemp, setTargetTemp] = useState(22.0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const id = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(id);
  }, [toastMsg]);

  // Watchdog recovery countdown effect
  useEffect(() => {
    if (!disconnected || !config.watchdogEnabled) return;
    if (watchdogCountdown <= 0) {
      setDisconnected(false);
      setToastMsg('Watchdog: Home Assistant sikeresen újratöltve');
      return;
    }
    const id = window.setTimeout(() => {
      setWatchdogCountdown((c) => c - 1);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [disconnected, watchdogCountdown, config.watchdogEnabled]);

  const showToast = (msg: string) => setToastMsg(msg);

  const requestOpenMenu = () => {
    if (config.pinEnabled) {
      setPinInput('');
      setPinError(false);
      setPinModalOpen(true);
    } else {
      setMenuTab('settings');
      setMenuOpen(true);
    }
  };

  const handleSecretCornerTap = () => {
    const ts = Date.now();
    const nextCount = ts - lastTapTime > 2500 ? 1 : tapCount + 1;
    setLastTapTime(ts);

    if (nextCount >= 5) {
      setTapCount(0);
      requestOpenMenu();
    } else {
      setTapCount(nextCount);
      showToast(`Rejtett sarok: ${nextCount}/5 érintés`);
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === config.pinCode) {
      setPinModalOpen(false);
      setMenuTab('settings');
      setMenuOpen(true);
    } else {
      setPinError(true);
    }
  };

  const triggerDisconnectTest = () => {
    setScreensaverActive(false);
    setMenuOpen(false);
    setDisconnected(true);
    if (config.watchdogEnabled) {
      setWatchdogCountdown(Math.min(config.watchdogTimeoutSec, 6));
    } else {
      setWatchdogCountdown(0);
    }
  };

  const simulateMotion = () => {
    if (!config.motionWakeEnabled) {
      showToast('A kamerás mozgásérzékelés jelenleg ki van kapcsolva');
      return;
    }
    if (screensaverActive) {
      setScreensaverActive(false);
      showToast('Elülső kamera: mozgás érzékelve — kijelző felébresztve');
    } else {
      showToast('Mozgás érzékelve — a kijelző aktív maradt');
    }
  };

  const effectiveBrightness = (() => {
    if (screensaverActive) return Math.max(18, config.nightBrightness + 12);
    if (!config.nightDimEnabled) return 100;
    return simulatedPeriod === 'night'
      ? Math.max(22, config.nightBrightness + 15)
      : Math.max(35, config.dayBrightness);
  })();

  const formattedClock = now.toLocaleTimeString('hu-HU', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = now.toLocaleDateString('hu-HU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });

  const updateField = <K extends keyof HomeFrameConfig>(key: K, value: HomeFrameConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  return (
    <div className="space-y-6">
      {/* Szimulátor vezérlősáv */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Fali tablet szimulátor
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Próbáld ki a bal felső sarok 5× megérintését, a rejtett menü kapcsolóit, az éjszakai fényerőt és a képernyőkímélőt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={requestOpenMenu}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            Rejtett menü
          </button>

          <button
            type="button"
            onClick={() => setSimulatedPeriod((p) => (p === 'day' ? 'night' : 'day'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {simulatedPeriod === 'day' ? (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-500" />
                Éjszakai teszt
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-600" />
                Nappali teszt
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setScreensaverActive((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            {screensaverActive ? 'Ébresztés' : 'Képernyőkímélő'}
          </button>

          <button
            type="button"
            onClick={simulateMotion}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-slate-500" />
            Mozgás
          </button>

          <button
            type="button"
            onClick={triggerDisconnectTest}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <WifiOff className="w-3.5 h-3.5 text-slate-500" />
            Hiba teszt
          </button>

          <button
            type="button"
            onClick={() =>
              setOrientation((o) => (o === 'landscape' ? 'portrait' : 'landscape'))
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5 text-slate-500" />
            {orientation === 'landscape' ? 'Álló nézet' : 'Fekvő nézet'}
          </button>
        </div>
      </div>

      {/* Aktív beállítások tömör összegzése (unboxed metadata) */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
        <span>Cél: {config.haUrl}</span>
        <span aria-hidden="true">·</span>
        <span>Immersive: {config.immersiveMode ? 'Be' : 'Ki'}</span>
        <span aria-hidden="true">·</span>
        <span>
          Fényerő ({simulatedPeriod === 'day' ? 'nappal' : 'éjszaka'}):{' '}
          {config.nightDimEnabled
            ? `${simulatedPeriod === 'day' ? config.dayBrightness : config.nightBrightness}%`
            : 'Rendszer'}
        </span>
        <span aria-hidden="true">·</span>
        <span>Zoom: {config.webZoomPercent}%</span>
        <span aria-hidden="true">·</span>
        <span>Watchdog: {config.watchdogEnabled ? `${config.watchdogTimeoutSec} mp` : 'Ki'}</span>
        <span aria-hidden="true">·</span>
        <span>Távvezérlés: {config.remoteApiEnabled ? `:${config.remoteApiPort}` : 'Ki'}</span>
      </div>

      {/* Fali Tablet Hardware Keret */}
      <div className="flex justify-center py-2">
        <div
          className={`relative bg-[#141820] p-4 sm:p-5 rounded-[28px] border border-slate-800 shadow-2xl transition-all duration-300 ${
            orientation === 'landscape'
              ? 'w-full max-w-[960px] aspect-[16/10]'
              : 'w-full max-w-[520px] aspect-[10/16]'
          }`}
        >
          {/* Elülső kamera lencse a káván */}
          <div
            title={
              config.motionWakeEnabled
                ? 'Elülső kamera aktív (mozgásérzékelés)'
                : 'Elülső kamera'
            }
            className={`absolute z-30 flex items-center justify-center rounded-full border border-slate-700 bg-slate-950 ${
              orientation === 'landscape'
                ? 'top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5'
                : 'top-2 left-1/2 -translate-x-1/2 w-2.5 h-2.5'
            }`}
          >
            <div
              className={`w-1 h-1 rounded-full ${
                config.motionWakeEnabled ? 'bg-sky-400' : 'bg-slate-800'
              }`}
            />
          </div>

          {/* Tablet kijelző */}
          <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-[#0B1220] text-slate-100 select-none flex flex-col">
            {/* Android állapotsáv (csak akkor látszik, ha az Immersive mód KI van kapcsolva) */}
            {!config.immersiveMode && (
              <div className="h-7 px-4 bg-black/90 text-[11px] text-slate-300 flex items-center justify-between shrink-0 z-20 font-mono tabular-nums border-b border-slate-800/80">
                <span>{formattedClock}</span>
                <div className="flex items-center gap-2.5">
                  <Wifi className="w-3.5 h-3.5 text-slate-300" />
                  <span className="inline-flex items-center gap-1">
                    <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
                    76%
                  </span>
                </div>
              </div>
            )}

            {/* Fő tartalom + fényerő szimuláció */}
            <div
              className="relative flex-1 flex flex-col overflow-hidden transition-opacity duration-300"
              style={{ opacity: effectiveBrightness / 100 }}
            >
              {/* Láthatatlan bal felső 5× érintés hotspot */}
              <button
                type="button"
                onClick={handleSecretCornerTap}
                title="Rejtett menü: 5× gyors kattintás a bal felső sarokba"
                aria-label="Rejtett menü megnyitása öt gyors érintéssel"
                className="absolute top-0 left-0 w-20 h-20 z-30 bg-transparent hover:bg-sky-400/10 focus-visible:outline focus-visible:outline-sky-400 transition-colors cursor-pointer"
              />

              {/* Szimulált Home Assistant fejléc (elrejthető a hideHaHeader kapcsolóval) */}
              {!config.hideHaHeader && (
                <div className="h-12 px-4 bg-[#101B2D] border-b border-slate-800/90 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    {!config.hideHaSidebar && <Menu className="w-4 h-4 text-slate-400" />}
                    <span className="text-sm font-medium text-slate-100">
                      Otthon — Áttekintés
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
                    <span>{formattedClock}</span>
                    <span>22,4 °C</span>
                  </div>
                </div>
              )}

              {/* Szimulált Home Assistant Lovelace Dashboard */}
              <div className="flex-1 flex overflow-hidden">
                {!config.hideHaSidebar && orientation === 'landscape' && (
                  <aside className="w-44 bg-[#0E1626] border-r border-slate-800/80 p-3 hidden sm:flex flex-col gap-1 shrink-0 text-xs">
                    <div className="px-2.5 py-2 rounded-md bg-sky-500/15 text-sky-300 font-medium flex items-center gap-2">
                      <Home className="w-3.5 h-3.5" />
                      Áttekintés
                    </div>
                    <div className="px-2.5 py-2 rounded-md text-slate-400 flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5" />
                      Energia
                    </div>
                    <div className="px-2.5 py-2 rounded-md text-slate-400 flex items-center gap-2">
                      <Thermometer className="w-3.5 h-3.5" />
                      Klíma
                    </div>
                    <div className="mt-auto pt-3 border-t border-slate-800 text-[11px] text-slate-500 font-mono truncate">
                      {config.haUrl.replace(/^https?:\/\//, '')}
                    </div>
                  </aside>
                )}

                <div className="flex-1 p-4 sm:p-5 overflow-y-auto">
                  <div
                    style={{ zoom: config.webZoomPercent / 100 }}
                    className={`grid gap-3.5 ${
                      orientation === 'landscape'
                        ? 'grid-cols-2 lg:grid-cols-3'
                        : 'grid-cols-2'
                    }`}
                  >
                    {/* Világítás vezérlő kártya */}
                    <div className="bg-[#111B2E] border border-slate-800/90 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-400">Világítás</span>
                        <span className="text-xs font-mono text-slate-400 tabular-nums">
                          {Object.values(lights).filter(Boolean).length}/4 aktív
                        </span>
                      </div>
                      <div className="space-y-2">
                        {(
                          [
                            ['living', 'Nappali főfény'],
                            ['kitchen', 'Konyhapult'],
                            ['terrace', 'Terasz'],
                            ['bedroom', 'Hálószoba'],
                          ] as const
                        ).map(([key, label]) => {
                          const on = lights[key];
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() =>
                                setLights((prev) => ({ ...prev, [key]: !prev[key] }))
                              }
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                                on
                                  ? 'bg-amber-500/15 text-amber-200 border border-amber-500/30'
                                  : 'bg-slate-900/70 text-slate-400 border border-slate-800 hover:border-slate-700'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2">
                                <Lightbulb
                                  className={`w-3.5 h-3.5 ${
                                    on ? 'text-amber-400' : 'text-slate-600'
                                  }`}
                                />
                                {label}
                              </span>
                              <span className="font-mono text-[11px]">
                                {on ? 'BE' : 'KI'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Termosztát kártya */}
                    <div className="bg-[#111B2E] border border-slate-800/90 rounded-xl p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-400">
                          Nappali fűtés
                        </span>
                        <span className="text-xs text-sky-400 font-medium">Fűtés</span>
                      </div>

                      <div className="my-3 text-center">
                        <div className="text-3xl font-semibold font-mono tabular-nums text-white">
                          {targetTemp.toFixed(1)} °C
                        </div>
                        <div className="text-xs text-slate-400 mt-1 tabular-nums">
                          Jelenlegi: 21,8 °C · Páratartalom: 48%
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setTargetTemp((t) => Math.max(16, +(t - 0.5).toFixed(1)))}
                          className="py-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-sm font-mono text-slate-200 cursor-pointer"
                        >
                          − 0,5°
                        </button>
                        <button
                          type="button"
                          onClick={() => setTargetTemp((t) => Math.min(28, +(t + 0.5).toFixed(1)))}
                          className="py-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-sm font-mono text-slate-200 cursor-pointer"
                        >
                          + 0,5°
                        </button>
                      </div>
                    </div>

                    {/* Energia & Napelem + Fali tablet akku */}
                    <div
                      className={`bg-[#111B2E] border border-slate-800/90 rounded-xl p-4 flex flex-col justify-between ${
                        orientation === 'portrait' ? 'col-span-2' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-400">
                          Energia és fali tablet
                        </span>
                        <Zap className="w-3.5 h-3.5 text-sky-400" />
                      </div>

                      <div className="grid grid-cols-2 gap-3 my-3">
                        <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800/80">
                          <div className="text-[11px] text-slate-400">Fogyasztás</div>
                          <div className="text-lg font-mono font-semibold tabular-nums text-white mt-0.5">
                            1,42 kW
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800/80">
                          <div className="text-[11px] text-slate-400">Napi termelés</div>
                          <div className="text-lg font-mono font-semibold tabular-nums text-emerald-400 mt-0.5">
                            14,8 kWh
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-400">BMAX akkumulátor</span>
                        <span className="font-mono tabular-nums text-slate-200">
                          76% · {config.batteryWebhookEnabled ? 'Webhook aktív' : 'Helyi'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Watchdog hiba overlay */}
            {disconnected && (
              <div className="absolute inset-0 z-30 bg-[#0B1220]/95 flex flex-col items-center justify-center p-6 text-center">
                <WifiOff className="w-10 h-10 text-amber-400 mb-3" />
                <h3 className="text-base font-semibold text-white">
                  A Home Assistant nem elérhető
                </h3>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  {config.watchdogEnabled
                    ? `Watchdog aktív — automatikus újratöltés ${watchdogCountdown} mp múlva...`
                    : 'A Watchdog ki van kapcsolva. Kattints az újratöltésre a visszatéréshez.'}
                </p>
                <button
                  type="button"
                  onClick={() => setDisconnected(false)}
                  className="mt-4 px-4 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 transition-colors cursor-pointer"
                >
                  Újratöltés most
                </button>
              </div>
            )}

            {/* Képernyőkímélő óra réteg */}
            {screensaverActive && (
              <button
                type="button"
                onClick={() => {
                  setScreensaverActive(false);
                  showToast('Kijelző felébresztve');
                }}
                className="absolute inset-0 z-40 bg-[#05070B] flex flex-col items-center justify-center text-center p-6 cursor-pointer"
              >
                <div
                  className="transition-transform duration-700 flex flex-col items-center"
                  style={
                    config.screensaverPixelShiftEnabled
                      ? {
                          transform: `translate(${Math.round(Math.cos(((now.getMinutes() % 12) * Math.PI) / 6) * 20)}px, ${Math.round(Math.sin(((now.getMinutes() % 12) * Math.PI) / 6) * 14)}px)`,
                        }
                      : undefined
                  }
                >
                  <div className="text-6xl sm:text-7xl font-mono font-medium tabular-nums text-slate-200 tracking-tight">
                    {formattedClock}
                  </div>
                  <div className="text-sm sm:text-base text-slate-500 mt-2 capitalize">
                    {formattedDate}
                  </div>
                  {config.screensaverShowBatteryEnabled && (
                    <div className="text-xs font-mono tabular-nums text-slate-500 mt-2.5">
                      Akku: 76% · Töltés
                    </div>
                  )}
                  <div className="text-xs text-slate-700 mt-8">
                    Érintsd meg a képernyőt a visszatéréshez
                  </div>
                </div>
              </button>
            )}

            {/* PIN beléptető ablak */}
            {pinModalOpen && (
              <div className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                <form
                  onSubmit={handlePinSubmit}
                  className="w-full max-w-xs bg-[#111827] border border-slate-700 rounded-xl p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Lock className="w-4 h-4 text-sky-400" />
                      HomeFrame PIN-kód
                    </div>
                    <button
                      type="button"
                      onClick={() => setPinModalOpen(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="password"
                    inputMode="numeric"
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value);
                      setPinError(false);
                    }}
                    placeholder={`Jelenlegi PIN: ${config.pinCode}`}
                    autoFocus
                    className="w-full px-3 py-2.5 rounded-lg bg-[#0B1220] border border-slate-700 text-white text-sm font-mono tracking-widest focus:outline-none focus:border-sky-400"
                  />
                  {pinError && (
                    <p className="text-xs text-rose-400">Hibás PIN-kód. Próbáld újra.</p>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPinModalOpen(false)}
                      className="px-3 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
                    >
                      Mégse
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 cursor-pointer"
                    >
                      Belépés
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Rejtett Admin Menü (valódi működő Android előnézet — 6 almenüs tablet elrendezés) */}
            {menuOpen && (() => {
              const formatSec = (sec: number) =>
                sec < 60
                  ? `${sec} mp`
                  : sec % 60 === 0
                    ? `${sec / 60} perc`
                    : `${Math.floor(sec / 60)} p ${sec % 60} mp`;

              const navItems = [
                {
                  id: 'basic' as const,
                  label: 'Alap & Felület',
                  meta: `Zoom ${config.webZoomPercent}%`,
                  Icon: Home,
                },
                {
                  id: 'display' as const,
                  label: 'Kijelző & Kímélő',
                  meta: `${config.nightDimEnabled ? 'Ütemezett' : 'Rendszer'} · ${config.screensaverEnabled ? `${config.screensaverMinutes} p` : 'Ki'}`,
                  Icon: Sun,
                },
                {
                  id: 'remote' as const,
                  label: 'Csengő & Távvezérlés',
                  meta: config.remoteApiEnabled
                    ? `:${config.remoteApiPort} · ${formatSec(config.remoteReturnHomeSeconds)}`
                    : 'Kikapcsolva',
                  Icon: Bell,
                },
                {
                  id: 'system' as const,
                  label: 'Rendszer & Indulás',
                  meta: `${config.kioskLauncherMode ? 'Kiosk' : 'Normál'} · ${config.watchdogEnabled ? 'Watchdog' : 'Kézi'}`,
                  Icon: Cpu,
                },
                {
                  id: 'battery' as const,
                  label: 'Akku & PIN',
                  meta: `${config.batteryWebhookEnabled ? 'Webhook Be' : 'Helyi'} · ${config.pinEnabled ? 'PIN Be' : 'PIN Ki'}`,
                  Icon: Shield,
                },
                {
                  id: 'update' as const,
                  label: 'Frissítés & Mentés',
                  meta: `v${APP_META.versionName} · Export/Import`,
                  Icon: Download,
                },
              ];

              return (
                <div className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-2.5 sm:p-4">
                  <div className="w-full h-full max-w-[820px] bg-[#0B1220] border border-slate-700/90 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
                    {/* Fix felső fejléc */}
                    <div className="px-4 sm:px-5 py-3 border-b border-slate-800 bg-[#0D1525] flex items-center justify-between gap-3 shrink-0">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white truncate">
                            {APP_META.name} Rejtett Menü
                          </span>
                          <span className="text-[11px] font-mono font-semibold text-sky-400 tabular-nums shrink-0">
                            v{APP_META.versionName} (build {APP_META.versionCode})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 tabular-nums truncate mt-0.5">
                          {config.tabletName} · IP: 192.168.1.50 · Akku: 76% · BMAX I9 Plus
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                          <button
                            type="button"
                            onClick={() => setMenuTab('settings')}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                              menuTab === 'settings'
                                ? 'bg-sky-500 text-slate-950'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Beállítások
                          </button>
                          <button
                            type="button"
                            onClick={() => setMenuTab('manual')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                              menuTab === 'manual'
                                ? 'bg-sky-500 text-slate-950'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <BookOpen className="w-3 h-3" />
                            Kézikönyv
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setMenuOpen(false)}
                          aria-label="Menü bezárása"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Középső tartalom: 2-oszlopos almenü elrendezés (fekvőben bal sáv, állóban felső fülek) */}
                    {menuTab === 'settings' ? (
                      <div
                        className={`flex-1 min-h-0 flex ${
                          orientation === 'landscape' ? 'flex-row' : 'flex-col'
                        }`}
                      >
                        {/* 6 almenü navigáció */}
                        {orientation === 'landscape' ? (
                          <nav
                            aria-label="Rejtett menü almenük"
                            className="w-48 shrink-0 border-r border-slate-800 bg-[#0D1525]/80 p-2 space-y-1 overflow-y-auto"
                          >
                            {navItems.map(({ id, label, meta, Icon }) => {
                              const active = settingsSection === id;
                              return (
                                <button
                                  key={id}
                                  type="button"
                                  onClick={() => setSettingsSection(id)}
                                  className={`w-full text-left px-2.5 py-2 rounded-xl transition-colors cursor-pointer border ${
                                    active
                                      ? 'bg-sky-500/15 border-sky-500/40 text-white'
                                      : 'bg-transparent border-transparent text-slate-300 hover:bg-slate-800/60'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <Icon
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        active ? 'text-sky-400' : 'text-slate-400'
                                      }`}
                                    />
                                    <span className="text-xs font-semibold truncate">{label}</span>
                                  </div>
                                  <div
                                    className={`text-[10px] font-mono truncate mt-0.5 pl-5.5 tabular-nums ${
                                      active ? 'text-sky-300/90' : 'text-slate-500'
                                    }`}
                                  >
                                    {meta}
                                  </div>
                                </button>
                              );
                            })}
                          </nav>
                        ) : (
                          <nav
                            aria-label="Rejtett menü almenük"
                            className="flex items-center gap-1.5 overflow-x-auto px-3 py-2 border-b border-slate-800 bg-[#0D1525]/80 shrink-0"
                          >
                            {navItems.map(({ id, label, Icon }) => {
                              const active = settingsSection === id;
                              return (
                                <button
                                  key={id}
                                  type="button"
                                  onClick={() => setSettingsSection(id)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                                    active
                                      ? 'bg-sky-500/20 border-sky-500/50 text-sky-300'
                                      : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  <Icon className="w-3 h-3" />
                                  {label}
                                </button>
                              );
                            })}
                          </nav>
                        )}

                        {/* Jobb oldali tartalmi panel (csak az aktív almenü elemei) */}
                        <div className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-5 space-y-3 text-left">
                          {settingsSection === 'basic' && (
                            <>
                              <div>
                                <h4 className="text-sm font-semibold text-white">Alap & Felület</h4>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Tablet elnevezés, Home Assistant cím, HA sávok elrejtése, nagyítás és visszaugrás.
                                </p>
                              </div>

                              <div className="p-3 rounded-xl bg-[#111827] border border-slate-800 space-y-2.5">
                                <div>
                                  <label className="block text-[11px] font-medium text-sky-400 mb-1">
                                    Tablet neve (több tabletnél: pl. eloszoba, nappali)
                                  </label>
                                  <input
                                    type="text"
                                    value={config.tabletName}
                                    onChange={(e) => updateField('tabletName', e.target.value)}
                                    placeholder="eloszoba"
                                    className="w-full px-3 py-1.5 rounded-lg bg-[#0B1220] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] font-medium text-sky-400 mb-1">
                                    Home Assistant URL
                                  </label>
                                  <input
                                    type="text"
                                    value={config.haUrl}
                                    onChange={(e) => updateField('haUrl', e.target.value)}
                                    className="w-full px-3 py-1.5 rounded-lg bg-[#0B1220] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                                  />
                                </div>

                                <div className="grid grid-cols-2 gap-2 pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMenuOpen(false);
                                      showToast('Dashboard újratöltve');
                                    }}
                                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    Újratöltés
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMenuOpen(false);
                                      showToast('WebView cache törölve');
                                    }}
                                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Cache törlése
                                  </button>
                                </div>
                              </div>

                              <TabletToggleRow
                                title="HA felső fejléc elrejtése"
                                subtitle="Eltünteti a HA felső sávját (mély Shadow DOM)"
                                checked={config.hideHaHeader}
                                onChange={(v) => updateField('hideHaHeader', v)}
                              />
                              <TabletToggleRow
                                title="HA bal oldalsáv elrejtése"
                                subtitle="Eltünteti a HA oldalsó menüjét és menügombját"
                                checked={config.hideHaSidebar}
                                onChange={(v) => updateField('hideHaSidebar', v)}
                              />

                              <div className="px-3.5 py-2.5 rounded-xl bg-[#111827] border border-slate-800 space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-medium text-white">Kijelző nagyítás (Zoom)</span>
                                  <span className="font-mono text-sky-400 tabular-nums">
                                    {config.webZoomPercent}%
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={70}
                                  max={130}
                                  step={5}
                                  value={config.webZoomPercent}
                                  onChange={(e) => updateField('webZoomPercent', Number(e.target.value))}
                                  className="w-full accent-sky-500 cursor-pointer"
                                />
                              </div>

                              <TabletToggleRow
                                title="Automatikus visszaugrás a főoldalra"
                                subtitle={`${config.autoReturnHomeSeconds} mp tétlenség után vissza a fő HA oldalra`}
                                checked={config.autoReturnHomeEnabled}
                                onChange={(v) => updateField('autoReturnHomeEnabled', v)}
                              />
                              {config.autoReturnHomeEnabled && (
                                <div className="px-3.5 py-2.5 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-3">
                                  <span className="text-xs text-slate-300">Visszaugrási idő (mp)</span>
                                  <input
                                    type="number"
                                    min={15}
                                    max={600}
                                    value={config.autoReturnHomeSeconds}
                                    onChange={(e) =>
                                      updateField(
                                        'autoReturnHomeSeconds',
                                        Math.max(15, Math.min(600, Number(e.target.value) || 120))
                                      )
                                    }
                                    className="w-24 px-2.5 py-1 rounded-lg bg-[#0B1220] border border-slate-700 text-xs font-mono text-white text-right tabular-nums focus:outline-none focus:border-sky-400"
                                  />
                                </div>
                              )}
                            </>
                          )}

                          {settingsSection === 'display' && (
                            <>
                              <div>
                                <h4 className="text-sm font-semibold text-white">Kijelző & Kímélő</h4>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Nappali/éjszakai fényerő, sötét óra képernyőkímélő, beégésgátlás és kamerás ébresztés.
                                </p>
                              </div>

                              <TabletToggleRow
                                title="Éjszakai fényerő-ütemezés"
                                subtitle={`${config.nightStartHour}:00–${config.nightEndHour}:00 között ${config.nightBrightness}%, nappal ${config.dayBrightness}%`}
                                checked={config.nightDimEnabled}
                                onChange={(v) => updateField('nightDimEnabled', v)}
                              />

                              {config.nightDimEnabled && (
                                <div className="p-3 rounded-xl bg-[#111827] border border-slate-800 grid grid-cols-2 gap-2.5 text-xs">
                                  <label className="space-y-1">
                                    <span className="text-[11px] text-slate-400">Nappali fényerő (%)</span>
                                    <input
                                      type="number"
                                      min={10}
                                      max={100}
                                      value={config.dayBrightness}
                                      onChange={(e) =>
                                        updateField('dayBrightness', Math.max(10, Math.min(100, Number(e.target.value) || 80)))
                                      }
                                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1220] border border-slate-700 font-mono text-white tabular-nums"
                                    />
                                  </label>
                                  <label className="space-y-1">
                                    <span className="text-[11px] text-slate-400">Éjszakai fényerő (%)</span>
                                    <input
                                      type="number"
                                      min={1}
                                      max={100}
                                      value={config.nightBrightness}
                                      onChange={(e) =>
                                        updateField('nightBrightness', Math.max(1, Math.min(100, Number(e.target.value) || 8)))
                                      }
                                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1220] border border-slate-700 font-mono text-white tabular-nums"
                                    />
                                  </label>
                                </div>
                              )}

                              <TabletToggleRow
                                title="Képernyőkímélő óra mód"
                                subtitle={`${config.screensaverMinutes} perc tétlenség után sötét óra`}
                                checked={config.screensaverEnabled}
                                onChange={(v) => updateField('screensaverEnabled', v)}
                              />
                              <TabletToggleRow
                                title="Képernyőkímélő óramozgatás (beégés ellen)"
                                subtitle="Percenként pár millimétert finoman elmozdítja az órát"
                                checked={config.screensaverPixelShiftEnabled}
                                onChange={(v) => updateField('screensaverPixelShiftEnabled', v)}
                              />
                              <TabletToggleRow
                                title="Akku % megjelenítése a képernyőkímélőn"
                                subtitle="Halványan kiírja a töltöttséget az óra alatt"
                                checked={config.screensaverShowBatteryEnabled}
                                onChange={(v) => updateField('screensaverShowBatteryEnabled', v)}
                              />

                              <button
                                type="button"
                                onClick={() => {
                                  setMenuOpen(false);
                                  setScreensaverActive(true);
                                }}
                                className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
                              >
                                Képernyőkímélő kipróbálása most
                              </button>

                              <TabletToggleRow
                                title="Elülső kamerás mozgásérzékelés"
                                subtitle={`Érzékenység: ${config.motionSensitivity}% (ébresztés mozgásra)`}
                                checked={config.motionWakeEnabled}
                                onChange={(v) => updateField('motionWakeEnabled', v)}
                              />
                            </>
                          )}

                          {settingsSection === 'remote' && (
                            <>
                              <div>
                                <h4 className="text-sm font-semibold text-white">Csengő & Távvezérlés</h4>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Home Assistant csengő automatizációhoz: ébresztés és kapukamera azonnali megnyitása.
                                </p>
                              </div>

                              <div className="p-3 rounded-xl bg-[#0F1E33] border border-sky-500/30 space-y-1">
                                <div className="text-[11px] font-medium text-sky-400">
                                  Tablet helyi távvezérlő címe (HA rest_command)
                                </div>
                                <div className="text-xs font-mono font-semibold text-white tabular-nums">
                                  http://192.168.1.50:{config.remoteApiPort}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  Végpontok: /open?url=... · /home · /wake · /screensaver · /status
                                </div>
                              </div>

                              <TabletToggleRow
                                title="HA → Tablet távvezérlés (csengő kamera)"
                                subtitle={`Helyi szerver :${config.remoteApiPort} (több tablet is támogatott)`}
                                checked={config.remoteApiEnabled}
                                onChange={(v) => updateField('remoteApiEnabled', v)}
                              />

                              <div className="px-3.5 py-2.5 rounded-xl bg-[#111827] border border-slate-800 space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-medium text-white">
                                    Csengő / kamera nyitva tartási idő
                                  </span>
                                  <span className="font-mono text-sky-400 tabular-nums">
                                    {formatSec(config.remoteReturnHomeSeconds)}
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={15}
                                  max={300}
                                  step={15}
                                  value={config.remoteReturnHomeSeconds}
                                  onChange={(e) =>
                                    updateField('remoteReturnHomeSeconds', Number(e.target.value))
                                  }
                                  className="w-full accent-sky-500 cursor-pointer"
                                />
                                <div className="flex justify-between text-[10px] font-mono text-slate-500 tabular-nums">
                                  <span>15 mp</span>
                                  <span>1 perc</span>
                                  <span>3 perc</span>
                                  <span>5 perc</span>
                                </div>
                              </div>

                              <div className="p-3 rounded-xl bg-[#111827] border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                <label className="space-y-1">
                                  <span className="text-[11px] text-slate-400">Helyi port</span>
                                  <input
                                    type="number"
                                    min={1024}
                                    max={65535}
                                    value={config.remoteApiPort}
                                    onChange={(e) =>
                                      updateField('remoteApiPort', Number(e.target.value) || 2323)
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1220] border border-slate-700 font-mono text-white tabular-nums"
                                  />
                                </label>
                                <label className="space-y-1">
                                  <span className="text-[11px] text-slate-400">Biztonsági token</span>
                                  <input
                                    type="text"
                                    value={config.remoteApiToken}
                                    onChange={(e) => updateField('remoteApiToken', e.target.value)}
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1220] border border-slate-700 font-mono text-white"
                                  />
                                </label>
                              </div>
                            </>
                          )}

                          {settingsSection === 'system' && (
                            <>
                              <div>
                                <h4 className="text-sm font-semibold text-white">Rendszer & Indulás</h4>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Teljes képernyős kioszk mód, áramszünet utáni indulás, Watchdog és hajnali frissítés.
                                </p>
                              </div>

                              <TabletToggleRow
                                title="Teljes képernyős (Immersive) mód"
                                subtitle="Android állapotsáv és alsó gombok elrejtése"
                                checked={config.immersiveMode}
                                onChange={(v) => updateField('immersiveMode', v)}
                              />
                              <TabletToggleRow
                                title="Kijelző folyamatos ébrentartása"
                                subtitle="A tablet nem zár le tétlenség esetén"
                                checked={config.keepScreenOn}
                                onChange={(v) => updateField('keepScreenOn', v)}
                              />
                              <TabletToggleRow
                                title="Automatikus indulás bootkor"
                                subtitle="Áramszünet után 3 mp késleltetéssel elindul"
                                checked={config.autoStartOnBoot}
                                onChange={(v) => updateField('autoStartOnBoot', v)}
                              />
                              <TabletToggleRow
                                title="Kezdőlap (Kiosk Launcher) mód"
                                subtitle="Legbiztosabb Android 12 boot: alapértelmezett kezdőképernyő"
                                checked={config.kioskLauncherMode}
                                onChange={(v) => updateField('kioskLauncherMode', v)}
                              />
                              <TabletToggleRow
                                title="Watchdog (öngyógyítás)"
                                subtitle={`Hiba esetén automatikus újratöltés (${config.watchdogTimeoutSec} mp)`}
                                checked={config.watchdogEnabled}
                                onChange={(v) => updateField('watchdogEnabled', v)}
                              />
                              <TabletToggleRow
                                title="Napi hajnali csendes memória-frissítés"
                                subtitle={`Naponta egyszer ${String(config.dailyRefreshHour).padStart(2, '0')}:00 órakor tétlenségkor`}
                                checked={config.dailyRefreshEnabled}
                                onChange={(v) => updateField('dailyRefreshEnabled', v)}
                              />
                            </>
                          )}

                          {settingsSection === 'battery' && (
                            <>
                              <div>
                                <h4 className="text-sm font-semibold text-white">Akku & PIN</h4>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  20–80% akkuvédelem Home Assistant Webhookkal (tablet névvel) és menü PIN-védelem.
                                </p>
                              </div>

                              <TabletToggleRow
                                title="Akkumulátor-jelentés (HA Webhook)"
                                subtitle={`Küldés ${config.batteryIntervalMin} percenként (${config.tabletName})`}
                                checked={config.batteryWebhookEnabled}
                                onChange={(v) => updateField('batteryWebhookEnabled', v)}
                              />

                              {config.batteryWebhookEnabled && (
                                <div className="p-3 rounded-xl bg-[#111827] border border-slate-800 space-y-2 text-xs">
                                  <label className="block space-y-1">
                                    <span className="text-[11px] text-slate-400">HA Webhook URL</span>
                                    <input
                                      type="text"
                                      value={config.batteryWebhookUrl}
                                      onChange={(e) => updateField('batteryWebhookUrl', e.target.value)}
                                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1220] border border-slate-700 font-mono text-white"
                                    />
                                  </label>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] text-slate-400">Küldési gyakoriság (perc)</span>
                                    <input
                                      type="number"
                                      min={1}
                                      max={60}
                                      value={config.batteryIntervalMin}
                                      onChange={(e) =>
                                        updateField('batteryIntervalMin', Math.max(1, Math.min(60, Number(e.target.value) || 5)))
                                      }
                                      className="w-20 px-2.5 py-1 rounded-lg bg-[#0B1220] border border-slate-700 font-mono text-white text-right tabular-nums"
                                    />
                                  </div>
                                </div>
                              )}

                              <TabletToggleRow
                                title="PIN-kód védelem a menühöz"
                                subtitle={`Aktív kód: ${config.pinCode}`}
                                checked={config.pinEnabled}
                                onChange={(v) => updateField('pinEnabled', v)}
                              />

                              {config.pinEnabled && (
                                <div className="px-3.5 py-2.5 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-3">
                                  <span className="text-xs text-slate-300">Rejtett menü PIN-kód</span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    value={config.pinCode}
                                    onChange={(e) => updateField('pinCode', e.target.value)}
                                    className="w-28 px-2.5 py-1 rounded-lg bg-[#0B1220] border border-slate-700 text-xs font-mono text-white text-right tracking-widest"
                                  />
                                </div>
                              )}
                            </>
                          )}

                          {settingsSection === 'update' && (
                            <>
                              <div>
                                <h4 className="text-sm font-semibold text-white">Frissítés & Mentés</h4>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  1-gombos GitHub OTA frissítés, beállítások átmásolása a másik BMAX tabletre és verzió infó.
                                </p>
                              </div>

                              <div className="p-3 rounded-xl bg-[#111827] border border-slate-800 space-y-2.5">
                                <label className="block space-y-1">
                                  <span className="text-[11px] font-medium text-sky-400">
                                    GitHub repó (OTA frissítéshez)
                                  </span>
                                  <input
                                    type="text"
                                    value={config.githubRepo}
                                    onChange={(e) => updateField('githubRepo', e.target.value)}
                                    placeholder="felhasznalo/homeframe"
                                    className="w-full px-3 py-1.5 rounded-lg bg-[#0B1220] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    showToast(
                                      config.githubRepo.trim()
                                        ? `GitHub (${config.githubRepo.trim()}): Naprakész (v${APP_META.versionName})`
                                        : 'Add meg a GitHub repó nevét (pl. felhasznalo/homeframe)'
                                    )
                                  }
                                  className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  Frissítés keresése most (GitHub)
                                </button>
                              </div>

                              <TabletToggleRow
                                title="Automatikus frissítés keresése induláskor"
                                subtitle="Értesít, ha újabb GitHub Release kiadás jelent meg"
                                checked={config.autoUpdateCheckEnabled}
                                onChange={(v) => updateField('autoUpdateCheckEnabled', v)}
                              />

                              <div className="p-3 rounded-xl bg-[#111827] border border-slate-800 space-y-2">
                                <div className="text-[11px] font-medium text-sky-400">
                                  Beállítások mentése / átmásolása a másik tabletre
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await navigator.clipboard.writeText(JSON.stringify(config, null, 2));
                                        showToast('Beállítások JSON vágólapra másolva');
                                      } catch {
                                        showToast('Beállítások mentve');
                                      }
                                    }}
                                    className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
                                  >
                                    Mentés / megosztás
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        const txt = await navigator.clipboard.readText();
                                        const parsed = JSON.parse(txt);
                                        if (parsed && typeof parsed.haUrl === 'string') {
                                          onChangeConfig({ ...config, ...parsed });
                                          showToast('Beállítások betöltve vágólapról');
                                        } else {
                                          showToast('Nincs érvényes HomeFrame mentés a vágólapon');
                                        }
                                      } catch {
                                        showToast('A tableten a Betöltés ablakba tudod beilleszteni');
                                      }
                                    }}
                                    className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
                                  >
                                    Betöltés (Import)
                                  </button>
                                </div>
                              </div>

                              <div className="p-3 rounded-xl bg-[#111827] border border-sky-900/70 space-y-1 text-left">
                                <div className="text-xs font-mono font-semibold text-sky-400 tabular-nums">
                                  {APP_META.name} v{APP_META.versionName} (build {APP_META.versionCode})
                                </div>
                                <div className="text-[11px] text-slate-300 tabular-nums">
                                  Kiadás dátuma: {APP_META.releaseDate}
                                </div>
                                <div className="text-[11px] text-emerald-400">
                                  Aláírás: ✓ Saját fix kulcs — törlés nélküli frissítés aktív
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  Tablet: {config.tabletName} · BMAX I9 Plus · Android 12 · Akku: 76%
                                </div>
                                <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                                  WebView motor: 131.0.6778 (WebRTC hardveres gyorsítás)
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Beépített offline kézikönyv előnézet a tableten */
                      <div className="flex-1 overflow-y-auto p-5 space-y-4 text-left">
                        <div className="p-3.5 rounded-xl bg-[#111827] border border-slate-800">
                          <div className="text-xs font-mono text-sky-400">
                            v{CHANGELOG_RELEASES[0].versionName} · {CHANGELOG_RELEASES[0].date}
                          </div>
                          <div className="text-xs text-slate-200 mt-1">
                            {CHANGELOG_RELEASES[0].summary}
                          </div>
                          <ul className="mt-2 space-y-1 text-xs text-slate-400 list-disc pl-4">
                            {CHANGELOG_RELEASES[0].changes.slice(0, 4).map((ch) => (
                              <li key={ch}>{ch}</li>
                            ))}
                          </ul>
                        </div>

                        {MANUAL_SECTIONS.map((sec) => (
                          <div key={sec.id} className="space-y-2">
                            <h4 className="text-xs font-semibold text-white">{sec.title}</h4>
                            <div className="p-3.5 rounded-xl bg-[#111827] border border-slate-800 space-y-2.5">
                              {sec.items.map((item) => (
                                <div key={item.title}>
                                  <div className="text-xs font-medium text-slate-100">
                                    {item.title}
                                  </div>
                                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                                    {item.detail}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Fix alsó lábléc */}
                    <div className="px-4 sm:px-5 py-2.5 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-[#0D1525]">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          showToast('Kilépés szimulálva (valódi tableten bezárja az appot)');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/60 border border-rose-900/60 text-rose-300 text-xs font-medium hover:bg-rose-950 cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5" />
                        Kilépés
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMenuOpen(false)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
                        >
                          Mégse
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            showToast('Beállítások mentve és alkalmazva');
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Mentés és alkalmazás
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Toast üzenet a kijelző alján */}
            {toastMsg && (
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-slate-900/95 border border-slate-700 text-xs text-slate-100 shadow-lg whitespace-nowrap">
                {toastMsg}
              </div>
            )}

            {/* Android navigációs sáv (csak ha az Immersive mód KI van kapcsolva) */}
            {!config.immersiveMode && (
              <div className="h-9 bg-black/95 border-t border-slate-800/80 flex items-center justify-center gap-14 shrink-0 z-20">
                <span className="w-3 h-3 border-l-2 border-b-2 border-slate-400 rotate-45" />
                <span className="w-3.5 h-3.5 rounded-full border-2 border-slate-400" />
                <span className="w-3 h-3 rounded-[2px] border-2 border-slate-400" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Gyors tipp sáv a szimulátor alatt */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-600">
        <Eye className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-slate-900">Tipp a teszteléshez:</strong> Kattints 5× gyorsan a tablet kijelzőjének bal felső sarkába, pont úgy, ahogy a falon lévő BMAX I9 Plus-on is meg fogod nyitni a rejtett menüt. A szimulátorban beállított kapcsolók egyben a letöltendő Android projekt alapértelmezett beállításai is lesznek.
        </p>
      </div>
    </div>
  );
};

interface TabletToggleRowProps {
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

const TabletToggleRow: React.FC<TabletToggleRowProps> = ({
  title,
  subtitle,
  checked,
  onChange,
}) => (
  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#111827] border border-slate-800">
    <div className="min-w-0">
      <div className="text-xs font-medium text-white">{title}</div>
      <div className="text-[11px] text-slate-400 truncate">{subtitle}</div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-sky-500' : 'bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);
