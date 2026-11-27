import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database,
  HardDrive,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { RKMStore } from '@rkm/memory/store.js';
import type { BitemporalFact, EpisodicEvent, WorkingMemoryItem } from '@rkm/types/index.js';
import { getSavedSession, syncSupabaseSession, type AuthUser } from '../lib/auth';
import {
  DEFAULT_STUDIO_SETTINGS,
  LocalPersistentStorageEngine,
  seedStudioDemo,
  type StudioSettings,
} from '../lib/persistentEngine';
import { OverviewTab, type ConsoleTabId } from '../components/dashboard/OverviewTab';
import { DatabaseTab } from '../components/dashboard/DatabaseTab';
import { AuthTab } from '../components/dashboard/AuthTab';
import { StorageTab } from '../components/dashboard/StorageTab';
import { RecallApiTab } from '../components/dashboard/RecallApiTab';
import { SettingsTab } from '../components/dashboard/SettingsTab';

const SIDEBAR_TABS: Array<{ id: ConsoleTabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Project Overview', icon: LayoutDashboard },
  { id: 'database', label: 'Database', icon: Database },
  { id: 'auth', label: 'Authentication', icon: ShieldCheck },
  { id: 'storage', label: 'Storage & Vectors', icon: HardDrive },
  { id: 'recall', label: 'RECALL & API', icon: Terminal },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<{ user: AuthUser; token: string } | null>(() =>
    getSavedSession()
  );
  const [checking, setChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<ConsoleTabId>('overview');

  const engineRef = useRef<LocalPersistentStorageEngine | null>(null);
  const storeRef = useRef<RKMStore | null>(null);

  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_STUDIO_SETTINGS);
  const settingsRef = useRef<StudioSettings>(DEFAULT_STUDIO_SETTINGS);
  const [lsn, setLsn] = useState(0);
  const [allKeys, setAllKeys] = useState<Array<[string, string]>>([]);
  const [workingItems, setWorkingItems] = useState<WorkingMemoryItem[]>([]);
  const [episodes, setEpisodes] = useState<EpisodicEvent[]>([]);
  const [allFacts, setAllFacts] = useState<BitemporalFact[]>([]);

  const apiBaseUrl =
    (import.meta.env.VITE_API_URL as string | undefined) ||
    (window.location.hostname === 'localhost' ? 'http://localhost:4000' : '');

  const refreshData = useCallback(async (overrideSettings?: StudioSettings) => {
    const eng = engineRef.current;
    const st = storeRef.current;
    if (!eng || !st) return;

    const cfg = overrideSettings || settingsRef.current;
    setLsn(await eng.getSequenceWatermark());
    const keys = await eng.scanPrefix('');
    setAllKeys(keys);

    setWorkingItems(await st.getWorkingMemory(cfg.tenantId, cfg.sessionId));
    setEpisodes(await st.getRecentEpisodes(cfg.tenantId, cfg.sessionId, 50));

    const factEntries = await eng.scanPrefix(`fact/${cfg.tenantId}/`);
    const parsedFacts = factEntries
      .map(([_, val]) => JSON.parse(val) as BitemporalFact)
      .sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime());
    setAllFacts(parsedFacts);
  }, []);

  useEffect(() => {
    void syncSupabaseSession().then(async (synced) => {
      setSession(synced);
      setChecking(false);
      if (!synced) {
        navigate('/login', { replace: true });
        return;
      }

      // Load user settings if saved
      let activeCfg = DEFAULT_STUDIO_SETTINGS;
      try {
        const savedCfg = localStorage.getItem(`rkmdb_settings_${synced.user.id}`);
        if (savedCfg) {
          activeCfg = { ...DEFAULT_STUDIO_SETTINGS, ...(JSON.parse(savedCfg) as StudioSettings) };
          settingsRef.current = activeCfg;
          setSettings(activeCfg);
        }
      } catch {
        // use defaults
      }

      const eng = new LocalPersistentStorageEngine(synced.user.id);
      if (eng.isEmpty()) {
        await seedStudioDemo(eng, activeCfg.tenantId, activeCfg.sessionId);
      }
      engineRef.current = eng;
      storeRef.current = new RKMStore(eng);
      await refreshData(activeCfg);
    });
  }, [navigate, refreshData]);

  const handleSaveSettings = (next: StudioSettings) => {
    settingsRef.current = next;
    setSettings(next);
    if (session) {
      localStorage.setItem(`rkmdb_settings_${session.user.id}`, JSON.stringify(next));
    }
    void refreshData(next);
  };

  if (checking || !session || !engineRef.current || !storeRef.current) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center font-mono text-xs text-zinc-400">
        Loading RKMdb Studio...
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row bg-[#09090b]">
      {/* Supabase-Style Left Sidebar */}
      <aside className="lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#0d0e13]">
        <div className="px-4 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#e5a952]">
              RKMdb Studio
            </div>
            <div className="text-xs font-semibold text-white truncate max-w-[165px]">
              {session.user.email}
            </div>
          </div>
          <span className="h-2 w-2 rounded-full bg-emerald-400" title="Workspace Active" />
        </div>

        <nav
          aria-label="Console Sections"
          className="flex lg:flex-col overflow-x-auto lg:overflow-x-visible gap-1 p-2.5"
        >
          {SIDEBAR_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 rounded px-3 py-2 text-left text-xs font-medium whitespace-nowrap transition-snappy cursor-pointer ${
                  active
                    ? 'bg-[#e5a952]/12 text-[#e5a952] border border-[#e5a952]/30'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent hover:bg-white/[0.03]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block px-4 py-4 mt-4 border-t border-white/[0.06] font-mono text-[10px] text-zinc-500 space-y-1">
          <div>Provider: {session.user.provider}</div>
          <div>Tenant: {settings.tenantId}</div>
          <div>LSN: #{lsn}</div>
        </div>
      </aside>

      {/* Main Console Viewport */}
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl">
        {activeTab === 'overview' && (
          <OverviewTab
            settings={settings}
            lsn={lsn}
            totalKeys={allKeys.length}
            workingItems={workingItems}
            episodes={episodes}
            allFacts={allFacts}
            apiBaseUrl={apiBaseUrl}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'database' && (
          <DatabaseTab
            engine={engineRef.current}
            store={storeRef.current}
            settings={settings}
            workingItems={workingItems}
            episodes={episodes}
            allFacts={allFacts}
            onRefresh={() => refreshData()}
          />
        )}

        {activeTab === 'auth' && (
          <AuthTab user={session.user} token={session.token} apiBaseUrl={apiBaseUrl} />
        )}

        {activeTab === 'storage' && (
          <StorageTab
            engine={engineRef.current}
            settings={settings}
            allKeys={allKeys}
            episodes={episodes}
            allFacts={allFacts}
            onRefresh={() => refreshData()}
          />
        )}

        {activeTab === 'recall' && (
          <RecallApiTab store={storeRef.current} settings={settings} apiBaseUrl={apiBaseUrl} />
        )}

        {activeTab === 'settings' && (
          <SettingsTab settings={settings} onSaveSettings={handleSaveSettings} />
        )}
      </div>
    </div>
  );
}
