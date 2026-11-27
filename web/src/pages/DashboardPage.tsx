import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Code2,
  Cpu,
  Database,
  HardDrive,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Plug,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { RKMStore } from '@rkm/memory/store.js';
import type { BitemporalFact, EpisodicEvent, WorkingMemoryItem } from '@rkm/types/index.js';
import { clearSession, getSavedSession, syncSupabaseSession, type AuthUser } from '../lib/auth';
import {
  DEFAULT_STUDIO_SETTINGS,
  DEMO_PROJECT,
  LocalPersistentStorageEngine,
  createCustomProjectSettings,
  loadUserProjects,
  saveUserProjects,
  seedStudioDemo,
  type StudioProject,
  type StudioSettings,
} from '../lib/persistentEngine';
import { OverviewTab, type ConsoleTabId } from '../components/dashboard/OverviewTab';
import { SqlEditorTab } from '../components/dashboard/SqlEditorTab';
import { DatabaseTab } from '../components/dashboard/DatabaseTab';
import { StorageTab } from '../components/dashboard/StorageTab';
import { AuthTab } from '../components/dashboard/AuthTab';
import { SimulationTab } from '../components/dashboard/SimulationTab';
import { EdgeComputeTab } from '../components/dashboard/EdgeComputeTab';
import { RecallApiTab } from '../components/dashboard/RecallApiTab';
import { ObservabilityTab } from '../components/dashboard/ObservabilityTab';
import { IntegrationsTab } from '../components/dashboard/IntegrationsTab';
import { SettingsTab } from '../components/dashboard/SettingsTab';
import { GuideTab } from '../components/dashboard/GuideTab';

const SIDEBAR_GROUPS: Array<{
  group: string;
  items: Array<{ id: ConsoleTabId; label: string; icon: typeof LayoutDashboard }>;
}> = [
  {
    group: 'Core',
    items: [
      { id: 'overview', label: 'Project Overview', icon: LayoutDashboard },
      { id: 'sql', label: 'SQL & Code Editor', icon: Code2 },
      { id: 'database', label: 'Database Tables', icon: Database },
      { id: 'storage', label: 'Storage & Vectors', icon: HardDrive },
      { id: 'auth', label: 'Authentication', icon: ShieldCheck },
    ],
  },
  {
    group: 'Runtime',
    items: [
      { id: 'simulation', label: 'Live Simulation', icon: Activity },
      { id: 'edge', label: 'Edge & Compute', icon: Cpu },
      { id: 'recall', label: 'RECALL & API', icon: Terminal },
    ],
  },
  {
    group: 'Ops & Help',
    items: [
      { id: 'observability', label: 'Advisor & Logs', icon: ShieldAlert },
      { id: 'integrations', label: 'Integrations & MCP', icon: Plug },
      { id: 'settings', label: 'Settings & Billing', icon: Settings },
      { id: 'guide', label: 'Studio Guide', icon: BookOpen },
    ],
  },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<{ user: AuthUser; token: string } | null>(() =>
    getSavedSession()
  );
  const [checking, setChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<ConsoleTabId>('overview');

  const [projects, setProjects] = useState<StudioProject[]>([DEMO_PROJECT]);
  const [activeProject, setActiveProject] = useState<StudioProject>(DEMO_PROJECT);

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

  const mountProject = useCallback(
    async (userId: string, proj: StudioProject) => {
      const settingsKey =
        proj.id === 'org_alpha'
          ? `rkmdb_settings_${userId}`
          : `rkmdb_settings_v2_${userId}_${proj.id}`;

      let activeCfg = proj.isDemo
        ? DEFAULT_STUDIO_SETTINGS
        : createCustomProjectSettings(proj.id);

      try {
        const savedCfg = localStorage.getItem(settingsKey);
        if (savedCfg) {
          activeCfg = {
            ...(proj.isDemo ? DEFAULT_STUDIO_SETTINGS : createCustomProjectSettings(proj.id)),
            ...(JSON.parse(savedCfg) as StudioSettings),
          };
        }
      } catch {
        // use clean default
      }

      settingsRef.current = activeCfg;
      setSettings(activeCfg);

      const eng = new LocalPersistentStorageEngine(userId, proj.id);
      if (proj.isDemo && eng.isEmpty()) {
        await seedStudioDemo(eng, activeCfg.tenantId, activeCfg.sessionId);
      }

      engineRef.current = eng;
      storeRef.current = new RKMStore(eng);
      setActiveProject(proj);
      await refreshData(activeCfg);
    },
    [refreshData]
  );

  useEffect(() => {
    void syncSupabaseSession().then(async (synced) => {
      setSession(synced);
      setChecking(false);
      if (!synced) {
        navigate('/login', { replace: true });
        return;
      }

      const userProjects = loadUserProjects(synced.user.id);
      setProjects(userProjects);
      await mountProject(synced.user.id, userProjects[0]);
    });
  }, [mountProject, navigate]);

  const handleSaveSettings = (next: StudioSettings) => {
    settingsRef.current = next;
    setSettings(next);
    if (session) {
      const settingsKey =
        activeProject.id === 'org_alpha'
          ? `rkmdb_settings_${session.user.id}`
          : `rkmdb_settings_v2_${session.user.id}_${activeProject.id}`;
      localStorage.setItem(settingsKey, JSON.stringify(next));
    }
    void refreshData(next);
  };

  const handleCreateProject = async (projectName: string) => {
    if (!session) return;
    const slug = projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || `proj_${Date.now()}`;

    const newProj: StudioProject = {
      id: slug,
      name: projectName,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    const nextList = [...projects.filter((p) => p.id !== slug), newProj];
    setProjects(nextList);
    saveUserProjects(session.user.id, nextList);
    await mountProject(session.user.id, newProj);
    setActiveTab('sql');
  };

  const handleSwitchProject = async (projId: string) => {
    if (!session) return;
    const target = projects.find((p) => p.id === projId);
    if (target) {
      await mountProject(session.user.id, target);
    }
  };

  if (checking || !session || !engineRef.current || !storeRef.current) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050507] font-mono text-xs text-zinc-400">
        Loading RKMdb Studio...
      </div>
    );
  }

  const outboxCount = allKeys.filter(([k]) => k.startsWith('outbox/')).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#050507] text-[#f4f6f9]">
      {/* Dedicated Supabase-Style Studio Header (Marketing Links Hidden) */}
      <header className="sticky top-0 z-50 h-13 border-b border-white/[0.07] bg-[#090b10]/90 backdrop-blur-xl px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to="/" className="font-display flex items-center gap-2 text-sm font-semibold text-white shrink-0">
            <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#c28e48]/40 bg-[#d49b4b]/10 text-[#dfba82]">
              <Database className="h-3.5 w-3.5" />
            </span>
            <span>RKMdb</span>
          </Link>
          <span className="text-zinc-700">/</span>
          <select
            aria-label="Switch Project"
            value={activeProject.id}
            onChange={(e) => void handleSwitchProject(e.target.value)}
            className="rounded-md border border-white/[0.1] bg-[#0b0d12] px-2 py-1 font-mono text-xs text-zinc-200 focus:border-[#599ca4] focus:outline-none max-w-[180px]"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <span
            className={`hidden sm:inline-block rounded-md border px-2 py-0.5 font-mono text-[10px] ${
              activeProject.isDemo
                ? 'border-[#c28e48]/35 bg-[#d49b4b]/12 text-[#dfba82]'
                : 'border-[#6794be]/30 bg-[#6794be]/10 text-[#92b5d6]'
            }`}
          >
            {activeProject.isDemo ? 'Demo Showcase' : 'Local Only (Not on Cloud)'}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-snappy cursor-pointer ${
              activeTab === 'guide'
                ? 'border-[#8b7bb8] bg-[#8b7bb8]/15 text-[#b4a7d8]'
                : 'border-white/[0.12] bg-[#0b0d12] text-zinc-300 hover:border-[#8b7bb8]/40 hover:text-white'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#a99bd0]" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          <span className="hidden md:inline-block font-mono text-[11px] text-zinc-400 max-w-[170px] truncate">
            {session.user.email}
          </span>

          <button
            type="button"
            onClick={() => {
              clearSession();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#0b0d12] px-2.5 py-1 font-mono text-[11px] text-zinc-300 hover:text-white hover:border-[#b86560]/40 transition-snappy cursor-pointer"
          >
            <LogOut className="h-3 w-3" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Supabase-Style Grouped Color-Coded Sidebar */}
        <aside className="lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.07] bg-[#090b10]">
          <nav
            aria-label="Console Sections"
            className="flex lg:flex-col overflow-x-auto lg:overflow-x-visible gap-3 p-3"
          >
            {SIDEBAR_GROUPS.map((group) => {
              const activeGroupClass =
                group.group === 'Core'
                  ? 'bg-[#599ca4]/12 text-[#8dc2c9] border border-[#599ca4]/35'
                  : group.group === 'Runtime'
                  ? 'bg-[#d49b4b]/12 text-[#dfba82] border border-[#c28e48]/35'
                  : 'bg-[#8b7bb8]/12 text-[#b4a7d8] border border-[#8b7bb8]/35';
              return (
                <div key={group.group} className="flex lg:flex-col gap-1 shrink-0">
                  <div className="hidden lg:block px-2.5 pt-2 pb-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    {group.group}
                  </div>
                  {group.items.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium whitespace-nowrap transition-snappy cursor-pointer ${
                          active
                            ? activeGroupClass
                            : 'text-zinc-400 hover:text-zinc-200 border border-transparent hover:bg-white/[0.03]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Main Studio Viewport */}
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

          {activeTab === 'sql' && (
            <SqlEditorTab
              engine={engineRef.current}
              store={storeRef.current}
              activeProject={activeProject}
              settings={settings}
              apiBaseUrl={apiBaseUrl}
              onUpdateSettings={handleSaveSettings}
              onCreateProject={(name) => void handleCreateProject(name)}
              onNavigateTab={setActiveTab}
              onRefresh={() => refreshData()}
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

          {activeTab === 'auth' && (
            <AuthTab user={session.user} token={session.token} apiBaseUrl={apiBaseUrl} />
          )}

          {activeTab === 'simulation' && (
            <SimulationTab
              activeProject={activeProject}
              settings={settings}
              lsn={lsn}
              totalKeys={allKeys.length}
              workingItems={workingItems}
              episodes={episodes}
              allFacts={allFacts}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'edge' && (
            <EdgeComputeTab settings={settings} lsn={lsn} outboxCount={outboxCount} />
          )}

          {activeTab === 'recall' && (
            <RecallApiTab store={storeRef.current} settings={settings} apiBaseUrl={apiBaseUrl} />
          )}

          {activeTab === 'observability' && (
            <ObservabilityTab
              settings={settings}
              lsn={lsn}
              episodes={episodes}
              allFacts={allFacts}
              allKeys={allKeys}
            />
          )}

          {activeTab === 'integrations' && (
            <IntegrationsTab settings={settings} apiBaseUrl={apiBaseUrl} />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              totalKeys={allKeys.length}
              onSaveSettings={handleSaveSettings}
            />
          )}

          {activeTab === 'guide' && <GuideTab onNavigateTab={setActiveTab} />}
        </div>
      </div>
    </div>
  );
}
