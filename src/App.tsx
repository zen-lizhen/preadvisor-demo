import React, { useEffect, useMemo, useState } from 'react';
import {
  buildAgentMemory,
  buildBriefItems,
  buildStagedApprovals,
  Choice401k,
  ChoiceNvda,
  generateBriefMarkdown,
  generateMifoDiff,
  MAX_BEAT,
  SCENE_MARKERS,
} from './data/conversationScript';
import { HOUSEHOLD_PROFILE, REPO_URLS } from './data/householdData';
import { AgentConversation } from './components/AgentConversation';
import { AgentStateRail, RailTab } from './components/AgentStateRail';
import { ArchitecturePanel } from './components/ArchitecturePanel';
import { GlossaryTerm } from './components/GlossaryTerm';
import {
  ArrowRight,
  Bot,
  Brain,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FastForward,
  GitBranch,
  Lock,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';

type TopView = 'agent' | 'architecture';

const STORAGE_KEY = 'moneyadvisor_story_state_v3';

interface PersistedStory {
  currentBeat: number;
  choice401k: Choice401k;
  choiceNvda: ChoiceNvda;
  approved: boolean;
}

function loadStory(): PersistedStory | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedStory;
  } catch {
    return null;
  }
}

export function App() {
  const saved = useMemo(() => loadStory(), []);

  const [topView, setTopView] = useState<TopView>('agent');
  const [currentBeat, setCurrentBeat] = useState<number>(saved?.currentBeat ?? 0);
  const [choice401k, setChoice401k] = useState<Choice401k>(saved?.choice401k ?? '6pct');
  const [choiceNvda, setChoiceNvda] = useState<ChoiceNvda>(saved?.choiceNvda ?? 'hold-nvda');
  const [approved, setApproved] = useState<boolean>(saved?.approved ?? false);
  const [preview401kRate, setPreview401kRate] = useState<number>(
    (saved?.choice401k ?? '6pct') === '6pct' ? 6.0 : 10.0
  );
  const [railTab, setRailTab] = useState<RailTab>('memory');
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);

  // Persist story progress in localStorage
  useEffect(() => {
    try {
      const payload: PersistedStory = { currentBeat, choice401k, choiceNvda, approved };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [currentBeat, choice401k, choiceNvda, approved]);

  // Close mobile state drawer on Escape
  useEffect(() => {
    if (!mobileRailOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileRailOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileRailOpen]);

  // Optional smooth Auto-Play timer (~3.5s per beat, automatically selects default branches)
  useEffect(() => {
    if (!autoPlay) return;
    if (currentBeat >= MAX_BEAT) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setCurrentBeat((prev) => {
        const next = Math.min(MAX_BEAT, prev + 1);
        if (next === 2) setRailTab('memory');
        if (next === 5) {
          setApproved(true);
          setRailTab('brief');
        }
        if (next === 6) setRailTab('approvals');
        return next;
      });
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [autoPlay, currentBeat]);

  const memory = useMemo(
    () => buildAgentMemory(currentBeat, choice401k, choiceNvda),
    [currentBeat, choice401k, choiceNvda]
  );
  const approvals = useMemo(
    () => buildStagedApprovals(currentBeat, choice401k, choiceNvda, approved),
    [currentBeat, choice401k, choiceNvda, approved]
  );
  const briefItems = useMemo(
    () => buildBriefItems(currentBeat, choice401k, choiceNvda),
    [currentBeat, choice401k, choiceNvda]
  );
  const briefMarkdown = useMemo(
    () => generateBriefMarkdown(currentBeat, choice401k, choiceNvda, approved),
    [currentBeat, choice401k, choiceNvda, approved]
  );
  const mifoDiff = useMemo(
    () => generateMifoDiff(choice401k, choiceNvda, approved, currentBeat >= 6),
    [choice401k, choiceNvda, approved, currentBeat]
  );

  const handleAdvanceBeat = (targetBeat: number) => {
    setAutoPlay(false);
    setCurrentBeat(targetBeat);
    if (targetBeat === 1 || targetBeat === 2 || targetBeat === 4) setRailTab('memory');
    if (targetBeat >= 5) setApproved(true);
    if (targetBeat === 5) setRailTab('brief');
    if (targetBeat === 6) setRailTab('approvals');
  };

  const handleSelect401k = (choice: Choice401k) => {
    setAutoPlay(false);
    setChoice401k(choice);
    setPreview401kRate(choice === '6pct' ? 6.0 : 10.0);
    if (currentBeat < 2) setCurrentBeat(2);
    setRailTab('memory');
  };

  const handleSelectNvda = (choice: ChoiceNvda) => {
    setAutoPlay(false);
    setChoiceNvda(choice);
    if (currentBeat < 4) setCurrentBeat(4);
    setRailTab('memory');
  };

  const handleApprovePlan = () => {
    setAutoPlay(false);
    setApproved(true);
    setCurrentBeat(5);
    setRailTab('brief');
  };

  const handleDownloadBrief = () => {
    const blob = new Blob([briefMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'moneyadvisor-cpa-cfp-brief-2027-01-06.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setAutoPlay(false);
    setCurrentBeat(0);
    setChoice401k('6pct');
    setChoiceNvda('hold-nvda');
    setPreview401kRate(6.0);
    setApproved(false);
    setRailTab('memory');
    setTopView('agent');
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeSceneNum =
    currentBeat >= 5 ? 4 : currentBeat >= 2 ? 3 : currentBeat >= 1 ? 2 : 1;

  // Context-aware next button for mobile sticky bar
  const mobileNextAction = () => {
    if (currentBeat === 0) return { label: 'Reply as Maya →', fn: () => handleAdvanceBeat(1) };
    if (currentBeat === 1) return { label: 'Choose 6% Match →', fn: () => handleSelect401k('6pct') };
    if (currentBeat === 2) return { label: 'Check Portfolio →', fn: () => handleAdvanceBeat(3) };
    if (currentBeat === 3) return { label: 'Hold NVDA ($0 Tax) →', fn: () => handleSelectNvda('hold-nvda') };
    if (currentBeat === 4) return { label: 'Approve & Brief', fn: handleApprovePlan };
    if (currentBeat === 5) return { label: '+2 Weeks (Jan 20)', fn: () => handleAdvanceBeat(6) };
    return { label: 'Replay Story', fn: handleReset };
  };

  const nextMobile = mobileNextAction();

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F7F9] text-slate-900">
      {/* Crisp 1-Line Public Demo Disclosure */}
      <div className="border-b border-teal-900/20 bg-slate-900 px-4 py-2 text-center text-xs font-medium text-slate-200">
        <span className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
            Interactive Agent Demo
          </span>
          <span>Fictional household ({HOUSEHOLD_PROFILE.names})</span>
          <span className="hidden text-slate-600 sm:inline">·</span>
          <span>No login &amp; zero bank credentials</span>
          <span className="hidden text-slate-600 sm:inline">·</span>
          <span>Approval-gated writes</span>
        </span>
      </div>

      {/* Minimal Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="font-serif-editorial text-xl font-semibold tracking-tight text-slate-900">
                MoneyAdvisor
              </span>
              <p className="text-xs text-slate-600">Continuous Financial Setup Agent</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setTopView('agent')}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                topView === 'agent'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              Agent Story
            </button>
            <button
              type="button"
              onClick={() => setTopView('architecture')}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                topView === 'architecture'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              Open Architecture
            </button>
          </div>

          <div className="flex items-center gap-2">
            {topView === 'agent' && (
              <button
                type="button"
                onClick={() => {
                  if (currentBeat >= MAX_BEAT) {
                    setCurrentBeat(0);
                    setApproved(false);
                    setAutoPlay(true);
                  } else {
                    setAutoPlay((v) => !v);
                  }
                }}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  autoPlay
                    ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                    : 'bg-teal-700 text-white hover:bg-teal-800'
                }`}
              >
                {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{autoPlay ? 'Pause' : 'Auto-Play'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              title="Reset story"
              className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 lg:pb-12">
        {topView === 'agent' ? (
          <div className="space-y-5">
            {/* Compact Calm Context Header + Scene Scrubber (NO dashboard bloat!) */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-3xl">
                  <h1 className="font-serif-editorial text-xl font-semibold text-slate-900 sm:text-2xl">
                    Watch MoneyAdvisor reason, remember, and push back on real trade-offs.
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-700">
                    Not a balance dashboard—an agent that wakes up on paystubs and rule changes,
                    checks <GlossaryTerm term="401(k)" />, <GlossaryTerm term="DCFSA" />,{' '}
                    <GlossaryTerm term="tax-loss harvest" />, and{' '}
                    <GlossaryTerm term="ETF look-through" />, remembers your constraints, and preps
                    your <GlossaryTerm term="CPA" /> / <GlossaryTerm term="CFP®" /> brief.
                  </p>
                </div>

                {/* Clickable Open-Source & Scope Links */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold shrink-0">
                  <a
                    href={REPO_URLS.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-teal-800 hover:underline"
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    GitHub
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={REPO_URLS.license}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-slate-700 hover:text-teal-800 hover:underline"
                  >
                    MIT License
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={REPO_URLS.tests}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-slate-700 hover:text-teal-800 hover:underline"
                  >
                    Unit Tests
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              {/* Scope + 4-Scene Jump Scrubber */}
              <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
                  {SCENE_MARKERS.map((m) => {
                    const isCurrent = activeSceneNum === m.scene;
                    const isReached = currentBeat >= m.beat;
                    return (
                      <button
                        key={m.scene}
                        type="button"
                        onClick={() => handleAdvanceBeat(m.beat)}
                        className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
                          isCurrent
                            ? 'bg-teal-700 text-white shadow-xs'
                            : isReached
                            ? 'bg-teal-50 text-teal-900 ring-1 ring-teal-200 hover:bg-teal-100'
                            : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Lock className="h-3 w-3 text-teal-700" />
                    v1: US (Fed + CO) · Next: Dubai/UAE expats (<GlossaryTerm term="FBAR" />,{' '}
                    <GlossaryTerm term="PFIC" />)
                  </span>
                </div>
              </div>
            </section>

            {/* Focused Two-Column Agent Workspace: Conversation (65%) + Live State Rail (35%) */}
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-8">
                <AgentConversation
                  currentBeat={currentBeat}
                  choice401k={choice401k}
                  choiceNvda={choiceNvda}
                  approved={approved}
                  preview401kRate={preview401kRate}
                  onPreview401kChange={setPreview401kRate}
                  onAdvanceBeat={handleAdvanceBeat}
                  onSelect401k={handleSelect401k}
                  onSelectNvda={handleSelectNvda}
                  onApprovePlan={handleApprovePlan}
                  onDownloadBrief={handleDownloadBrief}
                  onOpenBriefTab={() => {
                    setRailTab('brief');
                    setMobileRailOpen(true);
                  }}
                  onReplay={handleReset}
                />
              </div>

              {/* Quiet Desktop Right Rail */}
              <aside className="hidden lg:sticky lg:top-20 lg:col-span-4 lg:block">
                <AgentStateRail
                  activeTab={railTab}
                  onTabChange={setRailTab}
                  memory={memory}
                  approvals={approvals}
                  briefItems={briefItems}
                  approved={approved}
                  mifoDiff={mifoDiff}
                  briefMarkdown={briefMarkdown}
                  onDownloadBrief={handleDownloadBrief}
                />
              </aside>
            </div>
          </div>
        ) : (
          <ArchitecturePanel />
        )}
      </main>

      {/* Mobile Sticky Bottom Control Bar (State Drawer + Next Story Action) */}
      {topView === 'agent' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileRailOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <Brain className="h-4 w-4 text-indigo-700" />
              <span>
                Memory ({memory.length}) · Brief ({briefItems.length})
              </span>
            </button>

            <button
              type="button"
              onClick={nextMobile.fn}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs ${
                currentBeat === 4
                  ? 'bg-teal-700 hover:bg-teal-800'
                  : currentBeat === 5
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {currentBeat === 4 && <CheckCircle2 className="h-3.5 w-3.5" />}
              {currentBeat === 5 && <FastForward className="h-3.5 w-3.5" />}
              <span>{nextMobile.label}</span>
              {currentBeat < 4 && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Mobile Slide-Over Drawer for Agent State Rail (Esc to close) */}
      {mobileRailOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Live Agent State"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileRailOpen(false);
          }}
        >
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Agent Memory · Staged Plan · CPA/CFP® Brief
              </span>
              <button
                type="button"
                onClick={() => setMobileRailOpen(false)}
                aria-label="Close drawer"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <AgentStateRail
              activeTab={railTab}
              onTabChange={setRailTab}
              memory={memory}
              approvals={approvals}
              briefItems={briefItems}
              approved={approved}
              mifoDiff={mifoDiff}
              briefMarkdown={briefMarkdown}
              onDownloadBrief={handleDownloadBrief}
            />
          </div>
        </div>
      )}

      {/* Minimal Footer */}
      <footer className="mt-8 border-t border-slate-200 bg-white px-4 py-5 text-xs text-slate-600 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <strong className="text-slate-900">MoneyAdvisor</strong> — Interactive Agent Demo (
            {HOUSEHOLD_PROFILE.snapshotDate} fictional snapshot). Not individualized tax, legal, or
            investment advice.
          </div>
          <div className="flex items-center gap-3 font-medium">
            <a
              href={REPO_URLS.github}
              target="_blank"
              rel="noreferrer"
              className="hover:text-teal-800 hover:underline"
            >
              GitHub
            </a>
            <span>·</span>
            <a
              href={REPO_URLS.license}
              target="_blank"
              rel="noreferrer"
              className="hover:text-teal-800 hover:underline"
            >
              MIT License
            </a>
            <span>·</span>
            <a
              href={REPO_URLS.financialModel}
              target="_blank"
              rel="noreferrer"
              className="hover:text-teal-800 hover:underline"
            >
              Math Engine
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
