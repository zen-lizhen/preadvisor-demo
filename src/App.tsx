import React, { useEffect, useMemo, useState } from 'react';
import {
  AGENT_RUN_HISTORY,
  HOUSEHOLD_PROFILE,
  INITIAL_ALERTS,
  INITIAL_CHECKLIST,
  INITIAL_JOURNAL,
  REPO_URLS,
} from './data/householdData';
import {
  BASELINE_HOUSEHOLD_RETIREMENT,
  CURRENT_CASH_MONTHS,
  DEPENDENT_CARE_CALC,
  HOUSEHOLD_CONSTANTS,
  PORTFOLIO_CURRENT,
  PORTFOLIO_PHASE1AB,
  RECOMMENDED_401K_SIM,
  SAFE_HARBOR_CALC,
  simulateDevon401k,
  TARGET_CASH_RESERVE,
  TARGET_HOUSEHOLD_RETIREMENT,
  TLH_CALC,
} from './lib/financialModel';
import { AlertCategory, AlertLifecycleStatus, JournalEntry } from './types';
import { AlertCard } from './components/AlertCard';
import { EtfLookthroughChart } from './components/EtfLookthroughChart';
import { ArchitecturePanel } from './components/ArchitecturePanel';
import { JournalSection } from './components/JournalSection';
import { ProfessionalBriefModal } from './components/ProfessionalBriefModal';
import { AskAgentBox } from './components/AskAgentBox';
import { GlossaryTerm } from './components/GlossaryTerm';
import {
  Activity,
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  ExternalLink,
  FileText,
  GitBranch,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  X,
} from 'lucide-react';

type ActiveTab = 'dashboard' | 'xray' | 'journal' | 'architecture';

const STORAGE_KEY = 'moneyadvisor_demo_state_v2';

const INITIAL_STATUSES: Record<string, AlertLifecycleStatus> = {
  'alert-401k-match': 'pending',
  'alert-safe-harbor': 'pending',
  'alert-tax-credit': 'pending',
  'alert-tlh-vxus': 'pending',
  'alert-etf-concentration': 'pending',
};

interface PersistedState {
  statuses: Record<string, AlertLifecycleStatus>;
  dismissReasons: Record<string, string>;
  approvedDevonRatePct: number | null;
  journal: JournalEntry[];
}

function loadPersistedState(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedState;
  } catch {
    return null;
  }
}

function formatSnapshotActionTime(): string {
  return `${HOUSEHOLD_CONSTANTS.snapshotDate} (demo action)`;
}

function makeRecordRef(): string {
  return 'sim:' + Math.random().toString(16).slice(2, 8);
}

const TOUR_STEPS = [
  {
    step: 1,
    title: 'Urgent Deadline: Jan 15 Safe-Harbor Gap (110% Rule)',
    detail:
      'See the tool trace catching a $3,480 IRS Form 1040-ES safe-harbor gap when prior-year AGI exceeds $150k.',
    targetAlert: 'alert-safe-harbor',
  },
  {
    step: 2,
    title: 'Simulate 401(k) Match vs. Cash Reserve (Preview Quarantined)',
    detail:
      'Slide Devon’s 401(k) rate to test take-home vs. reserve trade-offs. KPIs and goals stay unchanged until you click Approve.',
    targetAlert: 'alert-401k-match',
  },
  {
    step: 3,
    title: 'Cross-Alert Tax-Loss Harvest & ETF Look-Through',
    detail:
      'Inspect how the agent catches a Rev. Rul. 2008-5 IRA wash-sale conflict between PRT-03 and PRT-04 and swaps in IXUS automatically.',
    targetAlert: 'alert-tlh-vxus',
  },
  {
    step: 4,
    title: 'Export the CPA / CFP® Preparation Brief',
    detail:
      'Copy, download Markdown, or print/PDF the brief with your selected 401(k) rate, approvals, and dismissal reasons.',
    targetAlert: 'brief',
  },
];

export function App() {
  const saved = useMemo(() => loadPersistedState(), []);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [alertStatuses, setAlertStatuses] = useState<Record<string, AlertLifecycleStatus>>(
    saved?.statuses ?? INITIAL_STATUSES
  );
  const [dismissReasons, setDismissReasons] = useState<Record<string, string>>(
    saved?.dismissReasons ?? {}
  );
  const [approvedDevonRatePct, setApprovedDevonRatePct] = useState<number | null>(
    saved?.approvedDevonRatePct ?? null
  );
  // Sandbox slider preview — intentionally isolated from top KPIs & goals until Approved!
  const [previewDevonRatePct, setPreviewDevonRatePct] = useState<number>(
    saved?.approvedDevonRatePct ?? 6.0
  );
  const [journal, setJournal] = useState<JournalEntry[]>(saved?.journal ?? INITIAL_JOURNAL);

  // Expand the #1 deadline-ordered alert by default so disclaimer & action are visible immediately
  const [expandedAlerts, setExpandedAlerts] = useState<Record<string, boolean>>({
    'alert-safe-harbor': true,
    'alert-401k-match': false,
    'alert-tax-credit': false,
    'alert-tlh-vxus': false,
    'alert-etf-concentration': false,
  });

  const [alertFilter, setAlertFilter] = useState<'all' | AlertCategory>('all');
  const [briefOpen, setBriefOpen] = useState(false);
  const [tourStep, setTourStep] = useState<number | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        statuses: alertStatuses,
        dismissReasons,
        approvedDevonRatePct,
        journal,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [alertStatuses, dismissReasons, approvedDevonRatePct, journal]);

  // Committed 401(k) simulation (never mutates from preview slider!)
  const committed401kSim = useMemo(
    () =>
      approvedDevonRatePct !== null
        ? simulateDevon401k(approvedDevonRatePct)
        : RECOMMENDED_401K_SIM,
    [approvedDevonRatePct]
  );

  // Lifecycle counts
  const pendingCount = Object.values(alertStatuses).filter((s) => s === 'pending').length;
  const approvedOrDoneCount = Object.values(alertStatuses).filter(
    (s) => s === 'approved' || s === 'done'
  ).length;
  const verifiedCount = Object.values(alertStatuses).filter((s) => s === 'verified').length;
  const briefCount = INITIAL_ALERTS.filter((a) => alertStatuses[a.id] !== 'dismissed').length;

  // Dynamic Goal States (derived strictly from financialModel.ts & verified/approved states)
  const ben01Status = alertStatuses['alert-401k-match'];
  const tax01Status = alertStatuses['alert-safe-harbor'];
  const tax02Status = alertStatuses['alert-tax-credit'];
  const prt04Status = alertStatuses['alert-etf-concentration'];

  const retirementDisplayAmount =
    ben01Status === 'verified'
      ? BASELINE_HOUSEHOLD_RETIREMENT + committed401kSim.totalAnnualAddedRetirement
      : BASELINE_HOUSEHOLD_RETIREMENT;
  const retirementPct = Math.min(
    100,
    Math.round((retirementDisplayAmount / TARGET_HOUSEHOLD_RETIREMENT) * 100)
  );

  const filingTasksTotal = 3; // CO 529 (already verified) + TAX-01 + TAX-02
  const filingTasksDone =
    1 +
    (tax01Status === 'verified' || tax01Status === 'done' ? 1 : 0) +
    (tax02Status === 'verified' || tax02Status === 'done' ? 1 : 0);
  const filingPct = Math.round((filingTasksDone / filingTasksTotal) * 100);

  const nvdaCurrent = PORTFOLIO_CURRENT.breakdown[0].totalPct;
  const nvdaPhase1ab = PORTFOLIO_PHASE1AB.breakdown[0].totalPct;
  const etfProgressed =
    prt04Status === 'approved' || prt04Status === 'done' || prt04Status === 'verified';
  const nvdaShown = prt04Status === 'verified' ? nvdaPhase1ab : nvdaCurrent;

  const cashReservePct = Math.round(
    (HOUSEHOLD_CONSTANTS.liquidCashReserve / TARGET_CASH_RESERVE) * 100
  );

  const handleApprove = (alertId: string, rationale: string) => {
    const alert = INITIAL_ALERTS.find((a) => a.id === alertId);
    if (!alert) return;

    if (alertId === 'alert-401k-match') {
      setApprovedDevonRatePct(previewDevonRatePct);
    }

    setAlertStatuses((prev) => ({ ...prev, [alertId]: 'approved' }));
    setDismissReasons((prev) => {
      const next = { ...prev };
      delete next[alertId];
      return next;
    });

    const chosenSim = simulateDevon401k(previewDevonRatePct);
    const impactText =
      alertId === 'alert-401k-match'
        ? `+$${chosenSim.deltaMatch.toLocaleString()}/yr match · -$${chosenSim.annualTaxDeferral.toLocaleString()}/yr deferral (${previewDevonRatePct.toFixed(
            1
          )}%)`
        : alert.headlineValue;

    setJournal((prev) => [
      {
        id: `jrn-${Date.now()}`,
        timestamp: formatSnapshotActionTime(),
        recordRef: makeRecordRef(),
        category: alert.category,
        title: `${alert.code}: ${alert.title}`,
        decision: 'Approved',
        estimatedImpact: impactText,
        actor: 'Maya & Devon Patel (Demo User)',
        rationale,
        professionalFlag: alert.professionalRole,
        alertId,
      },
      ...prev,
    ]);
  };

  const handleDismiss = (alertId: string, rationale: string) => {
    const alert = INITIAL_ALERTS.find((a) => a.id === alertId);
    if (!alert) return;

    setAlertStatuses((prev) => ({ ...prev, [alertId]: 'dismissed' }));
    setDismissReasons((prev) => ({ ...prev, [alertId]: rationale }));

    setJournal((prev) => [
      {
        id: `jrn-${Date.now()}`,
        timestamp: formatSnapshotActionTime(),
        recordRef: makeRecordRef(),
        category: alert.category,
        title: `${alert.code}: ${alert.title}`,
        decision: 'Dismissed',
        estimatedImpact: alert.headlineValue,
        actor: 'Maya & Devon Patel (Demo User)',
        rationale,
        alertId,
      },
      ...prev,
    ]);
  };

  const handleMarkDone = (alertId: string) => {
    const alert = INITIAL_ALERTS.find((a) => a.id === alertId);
    if (!alert) return;

    setAlertStatuses((prev) => ({ ...prev, [alertId]: 'done' }));
    setJournal((prev) => [
      {
        id: `jrn-${Date.now()}`,
        timestamp: formatSnapshotActionTime(),
        recordRef: makeRecordRef(),
        category: alert.category,
        title: `${alert.code}: ${alert.title}`,
        decision: 'Marked Done',
        estimatedImpact: alert.headlineValue,
        actor: 'Maya & Devon Patel (Demo User)',
        rationale: 'User marked action executed in external portal; awaiting next ledger sync to verify.',
        alertId,
      },
      ...prev,
    ]);
  };

  const handleSimulateVerify = (alertId: string) => {
    const alert = INITIAL_ALERTS.find((a) => a.id === alertId);
    if (!alert) return;

    setAlertStatuses((prev) => ({ ...prev, [alertId]: 'verified' }));
    setJournal((prev) => [
      {
        id: `jrn-${Date.now()}`,
        timestamp: formatSnapshotActionTime(),
        recordRef: makeRecordRef(),
        category: alert.category,
        title: `${alert.code}: ${alert.title}`,
        decision: 'Confirmed',
        estimatedImpact: alert.headlineValue,
        actor: 'MoneyAdvisor (Simulated Sync)',
        rationale: 'Next paystub / statement import confirmed execution (simulated); value counted in demo goals.',
        alertId,
      },
      ...prev,
    ]);
  };

  const handleReopen = (alertId: string) => {
    const alert = INITIAL_ALERTS.find((a) => a.id === alertId);
    if (!alert) return;

    if (alertId === 'alert-401k-match') {
      setApprovedDevonRatePct(null);
    }

    setAlertStatuses((prev) => ({ ...prev, [alertId]: 'pending' }));
    setJournal((prev) => [
      {
        id: `jrn-${Date.now()}`,
        timestamp: formatSnapshotActionTime(),
        recordRef: makeRecordRef(),
        category: alert.category,
        title: `${alert.code}: ${alert.title}`,
        decision: 'Reopened',
        estimatedImpact: alert.headlineValue,
        actor: 'Maya & Devon Patel (Demo User)',
        rationale: 'Reopened alert for further review.',
        alertId,
      },
      ...prev,
    ]);
  };

  const handleResetDemo = () => {
    setAlertStatuses(INITIAL_STATUSES);
    setDismissReasons({});
    setApprovedDevonRatePct(null);
    setPreviewDevonRatePct(6.0);
    setJournal(INITIAL_JOURNAL);
    setAlertFilter('all');
    setTourStep(null);
    setExpandedAlerts({
      'alert-safe-harbor': true,
      'alert-401k-match': false,
      'alert-tax-credit': false,
      'alert-tlh-vxus': false,
      'alert-etf-concentration': false,
    });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const jumpToAlert = (alertId: string) => {
    setActiveTab('dashboard');
    setAlertFilter('all');
    setExpandedAlerts((prev) => ({ ...prev, [alertId]: true }));
    setTimeout(() => {
      const el = document.getElementById(alertId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const runTourStep = (stepIndex: number) => {
    setTourStep(stepIndex);
    const step = TOUR_STEPS[stepIndex];
    if (!step) return;
    if (step.targetAlert === 'brief') {
      setBriefOpen(true);
    } else {
      jumpToAlert(step.targetAlert);
    }
  };

  const toggleAllAlerts = (expand: boolean) => {
    const next: Record<string, boolean> = {};
    INITIAL_ALERTS.forEach((a) => {
      next[a.id] = expand;
    });
    setExpandedAlerts(next);
  };

  const visibleAlerts =
    alertFilter === 'all'
      ? INITIAL_ALERTS
      : INITIAL_ALERTS.filter((a) => a.category === alertFilter);

  // Active expanded pending alert for mobile sticky Approve/Dismiss bar
  const stickyMobileAlert = useMemo(() => {
    if (activeTab !== 'dashboard') return null;
    return (
      visibleAlerts.find(
        (a) => expandedAlerts[a.id] && alertStatuses[a.id] === 'pending'
      ) ?? null
    );
  }, [activeTab, visibleAlerts, expandedAlerts, alertStatuses]);

  const pillars: { key: AlertCategory; title: string; accent: string }[] = [
    { key: 'benefits', title: 'Benefits & Payroll', accent: 'text-teal-700' },
    { key: 'tax', title: 'Tax Optimization', accent: 'text-indigo-700' },
    { key: 'portfolio', title: 'Portfolio & Risk', accent: 'text-amber-800' },
  ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F7F9] text-slate-900">
      {/* Public Demo Disclosure Bar */}
      <div className="border-b border-teal-900/20 bg-slate-900 px-4 py-2 text-center text-xs font-medium text-slate-200">
        <span className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
            Demo Snapshot · {HOUSEHOLD_PROFILE.snapshotDate}
          </span>
          <span>Fictional household data ({HOUSEHOLD_PROFILE.names})</span>
          <span className="hidden text-slate-600 sm:inline">·</span>
          <span>No login &amp; no bank credentials</span>
          <span className="hidden text-slate-600 sm:inline">·</span>
          <span>Approval-gated writes</span>
        </span>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand (Clean — no CPA/CFP® marks in product name/badge per §5) */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="font-serif-editorial text-xl font-semibold tracking-tight text-slate-900">
                MoneyAdvisor
              </span>
              <p className="text-xs text-slate-500">
                Continuous Financial Setup Agent
              </p>
            </div>
          </div>

          {/* Utility Buttons */}
          <div className="flex items-center gap-2 lg:order-3">
            <button
              type="button"
              onClick={() => setBriefOpen(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200 transition hover:bg-indigo-100"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Pro Brief</span>
              <span className="rounded-full bg-indigo-700 px-1.5 py-0.5 text-[11px] text-white tabular-nums">
                {briefCount}
              </span>
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              title="Reset demo state"
              className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>

          {/* Nav Tabs — wraps cleanly into 2x2 grid on 390px mobile so nothing hides off-screen (§5) */}
          <nav
            aria-label="Primary sections"
            className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center lg:order-2"
          >
            {(
              [
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'xray', label: 'ETF X-Ray', icon: Layers },
                { id: 'journal', label: `Journal (${journal.length})`, icon: BookOpen },
                { id: 'architecture', label: 'Architecture', icon: Cpu },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'border border-slate-200/80 bg-slate-50/70 text-slate-700 hover:bg-slate-100 hover:text-slate-900 sm:border-transparent sm:bg-transparent'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Guided 2-Minute Tour Bar (when active) */}
      {tourStep !== null && (
        <div className="sticky top-[116px] z-20 border-b border-teal-200 bg-teal-50/95 px-4 py-3 backdrop-blur-md sm:top-[68px]">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                {TOUR_STEPS[tourStep].step}
              </span>
              <div className="text-xs">
                <div className="font-bold text-teal-950">
                  Guided Tour ({tourStep + 1}/{TOUR_STEPS.length}): {TOUR_STEPS[tourStep].title}
                </div>
                <p className="text-teal-900">{TOUR_STEPS[tourStep].detail}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {tourStep > 0 && (
                <button
                  type="button"
                  onClick={() => runTourStep(tourStep - 1)}
                  className="min-h-[36px] rounded-lg border border-teal-300 bg-white px-3 py-1 text-xs font-semibold text-teal-900 hover:bg-teal-100"
                >
                  Back
                </button>
              )}
              {tourStep < TOUR_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => runTourStep(tourStep + 1)}
                  className="min-h-[36px] rounded-lg bg-teal-700 px-3.5 py-1 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Next Step →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setTourStep(null)}
                  className="min-h-[36px] rounded-lg bg-teal-700 px-3.5 py-1 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Finish Tour
                </button>
              )}
              <button
                type="button"
                onClick={() => setTourStep(null)}
                aria-label="Close tour"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-teal-800 hover:bg-teal-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 ${
          stickyMobileAlert ? 'pb-28 md:pb-8' : ''
        }`}
      >
        {activeTab === 'dashboard' && (
          <div className="space-y-7">
            {/* Hero + Scope + Deadlines + Above-the-Fold Privacy/Open Strip (§4, §5) */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 font-semibold text-teal-800 ring-1 ring-teal-200">
                      <span className="h-2 w-2 rounded-full bg-teal-500" />
                      {HOUSEHOLD_PROFILE.scopeLabel}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
                      Snapshot: {HOUSEHOLD_PROFILE.snapshotDate} (Pre-Tax Season)
                    </span>
                  </div>

                  <h1 className="mt-3 font-serif-editorial text-2xl font-semibold leading-tight text-slate-900 sm:text-3xl">
                    Households lose money quietly between advisor meetings.
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    <strong>MoneyAdvisor</strong> is a financial specialist agent that continuously
                    checks your tax, portfolio, and benefits setup—<GlossaryTerm term="401(k)" />{' '}
                    match pacing, <GlossaryTerm term="DCFSA" /> elections,{' '}
                    <GlossaryTerm term="tax-loss harvest" /> wash-sale guards, and{' '}
                    <GlossaryTerm term="ETF look-through" /> overlap—and prepares concise items to
                    confirm with your <GlossaryTerm term="CPA" /> or{' '}
                    <GlossaryTerm term="CFP®" /> professional. <strong>You approve every change.</strong>
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    <strong>v1 Scope:</strong> US households (Federal + Colorado).{' '}
                    <strong>Roadmap beyond v1:</strong> pluggable rule packs for US expats in
                    Dubai/UAE (<GlossaryTerm term="FBAR" />, <GlossaryTerm term="PFIC" />,
                    gratuity/DEWS), UK, and GCC.
                  </p>

                  {/* Household metadata line with acronym glosses */}
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    Simulated Household: <strong className="text-slate-900">{HOUSEHOLD_PROFILE.names}</strong>{' '}
                    (<GlossaryTerm term="MFJ" />, {HOUSEHOLD_PROFILE.location}) · Combined W-2{' '}
                    <strong className="tabular-nums text-slate-900">
                      ${HOUSEHOLD_PROFILE.combinedIncome.toLocaleString()}
                    </strong>{' '}
                    · Marginal Shield <strong className="tabular-nums text-slate-900">28.4%</strong>{' '}
                    (24% Fed + 4.4% CO) · Portfolio{' '}
                    <strong className="tabular-nums text-slate-900">
                      ${HOUSEHOLD_PROFILE.totalPortfolioValue.toLocaleString()}
                    </strong>
                  </p>
                </div>

                {/* Start Here CTA */}
                <div className="flex flex-col gap-2 sm:flex-row lg:flex-col shrink-0">
                  <button
                    type="button"
                    onClick={() => runTourStep(0)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
                  >
                    <Compass className="h-4 w-4" />
                    Start 60-Second Guided Path
                  </button>
                  <button
                    type="button"
                    onClick={() => setBriefOpen(true)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100"
                  >
                    <FileText className="h-4 w-4" />
                    Preview CPA / CFP® Brief
                  </button>
                </div>
              </div>

              {/* Upcoming Deadlines Strip (§3, §4) */}
              <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-900">
                  <CalendarClock className="h-4 w-4 text-amber-700" />
                  Key Deadlines (from Jan 6, 2027):
                </span>
                <button
                  type="button"
                  onClick={() => jumpToAlert('alert-safe-harbor')}
                  className="rounded-md bg-white px-2.5 py-1 font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50"
                >
                  Jan 15: Q4 1040-ES Safe Harbor ($3,480)
                </button>
                <button
                  type="button"
                  onClick={() => jumpToAlert('alert-401k-match')}
                  className="rounded-md bg-white px-2.5 py-1 font-semibold text-teal-800 ring-1 ring-teal-200 hover:bg-teal-50"
                >
                  Next Paycheck (PP02): 401(k) 6% Match
                </button>
                <button
                  type="button"
                  onClick={() => jumpToAlert('alert-tax-credit')}
                  className="rounded-md bg-white px-2.5 py-1 font-semibold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50"
                >
                  Apr 15: 2026 Form 2441 ($1,200) &amp; IRA/HSA
                </button>
              </div>

              {/* Above-the-Fold Data Protection & Architecture Strip with 1-click repo + license links */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-slate-700">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                    <Lock className="h-3.5 w-3.5 text-teal-700" />
                    Local-first mifo ledger (open release planned)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-teal-700" />
                    Auditable rules &amp; modular context skills
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
                    Private deploy or hosted · Any model API · Zero bank logins
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 font-semibold">
                  <a
                    href={REPO_URLS.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-teal-800 hover:underline"
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    Demo Repo
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={REPO_URLS.license}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-slate-800 hover:text-teal-800 hover:underline"
                  >
                    MIT License
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={REPO_URLS.tests}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-slate-800 hover:text-teal-800 hover:underline"
                  >
                    Unit Tests
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveTab('architecture')}
                    className="text-indigo-700 hover:underline"
                  >
                    Full Architecture →
                  </button>
                </div>
              </div>

              {/* Split Value KPI Strip (Never mixes recurring / 2026 one-off / deferral; zero simulator leakage!) */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 p-3.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-teal-800">
                    Recurring Annual (2027+)
                  </div>
                  <div className="mt-1 tabular-nums text-2xl font-bold text-teal-900">
                    +${committed401kSim.deltaMatch.toLocaleString()}
                    <span className="text-xs font-medium text-teal-700"> / yr match</span>
                  </div>
                  <div className="mt-1 text-xs text-teal-800 tabular-nums">
                    + ${DEPENDENT_CARE_CALC.dcfsaTotalSavings.toLocaleString()}/yr queued (OBBBA
                    $7.5k DCFSA)
                  </div>
                </div>

                <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-indigo-800">
                    2026 Filing (One-Time)
                  </div>
                  <div className="mt-1 tabular-nums text-2xl font-bold text-indigo-950">
                    +${DEPENDENT_CARE_CALC.form2441Credit2026.toLocaleString()}
                    <span className="text-xs font-medium text-indigo-700"> credit</span>
                  </div>
                  <div className="mt-1 text-xs text-indigo-900 tabular-nums">
                    + ~${SAFE_HARBOR_CALC.estimatedPenaltyAvoided} penalty risk avoided (Jan 15)
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Tax Deferral Identified
                  </div>
                  <div className="mt-1 tabular-nums text-2xl font-bold text-slate-900">
                    ≈${(committed401kSim.annualTaxDeferral + TLH_CALC.currentYearTaxDeferral).toLocaleString()}
                  </div>
                  <div className="mt-1 text-xs text-slate-600 tabular-nums">
                    ${committed401kSim.annualTaxDeferral.toLocaleString()}/yr 401(k) + $
                    {TLH_CALC.currentYearTaxDeferral} TLH (+${TLH_CALC.carryforwardLoss.toLocaleString()} c/f)
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Approval → Confirmation
                  </div>
                  <div className="mt-1 tabular-nums text-2xl font-bold text-slate-900">
                    {verifiedCount}
                    <span className="text-xs font-medium text-slate-600">
                      {' '}
                      confirmed / {INITIAL_ALERTS.length} alerts
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-600 tabular-nums">
                    {approvedOrDoneCount} approved/done · {pendingCount} pending review
                  </div>
                </div>
              </div>
            </section>

            {/* Continuous Agent Runs Timeline (§1 Continuity) */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <Activity className="h-4 w-4 text-teal-700" />
                  Continuous Agent Runs · What Changed Since Last Run
                </h2>
                <span className="text-xs text-slate-500">
                  Scheduled weekly checks on local mifo ledger imports
                </span>
              </div>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {AGENT_RUN_HISTORY.map((run) => (
                  <div
                    key={run.id}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-slate-900">{run.date}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          run.tone === 'alert'
                            ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                            : run.tone === 'resolved'
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                        }`}
                      >
                        {run.deltaBadge}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-slate-700">{run.trigger}</div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{run.summary}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Household Goals Strip (Driven strictly by financialModel & verified state — §2.12, §6) */}
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-1.5">
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                  <Target className="h-4 w-4 text-teal-700" />
                  Household Goals (Updates Only When Confirmed)
                </h2>
                <span className="text-xs text-slate-600">
                  Approve → Mark Done → Simulate Statement Sync to confirm progress
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">2027 Retirement + Match</span>
                    <span className="tabular-nums font-bold text-teal-700">{retirementPct}%</span>
                  </div>
                  <div className="mt-1.5 tabular-nums text-lg font-bold text-slate-900">
                    ${retirementDisplayAmount.toLocaleString()}
                    <span className="text-xs font-normal text-slate-500">
                      {' '}
                      / ${TARGET_HOUSEHOLD_RETIREMENT.toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-all duration-500"
                      style={{ width: `${retirementPct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    {ben01Status === 'verified'
                      ? 'Confirmed on simulated PP02 paystub — full match captured'
                      : ben01Status === 'approved' || ben01Status === 'done'
                      ? `Queued (${(approvedDevonRatePct ?? 6).toFixed(1)}%) — awaiting paystub sync`
                      : `Missing $${RECOMMENDED_401K_SIM.deltaMatch.toLocaleString()}/yr match (BEN-01)`}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">Emergency Cash Reserve</span>
                    <span className="tabular-nums font-bold text-indigo-700">{cashReservePct}%</span>
                  </div>
                  <div className="mt-1.5 tabular-nums text-lg font-bold text-slate-900">
                    {CURRENT_CASH_MONTHS.toFixed(1)} mo
                    <span className="text-xs font-normal text-slate-500">
                      {' '}
                      (${(HOUSEHOLD_CONSTANTS.liquidCashReserve / 1000).toFixed(0)}k / $
                      {(TARGET_CASH_RESERVE / 1000).toFixed(0)}k)
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${cashReservePct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-500 tabular-nums">
                    12-mo runway @ 6.0% match: <strong>{RECOMMENDED_401K_SIM.reserve12MoMonths} mo</strong>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">2026 Tax Return Readiness</span>
                    <span className="tabular-nums font-bold text-teal-700">{filingPct}%</span>
                  </div>
                  <div className="mt-1.5 tabular-nums text-lg font-bold text-slate-900">
                    {filingTasksDone} / {filingTasksTotal}
                    <span className="text-xs font-normal text-slate-500"> items ready</span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${filingPct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    CO 529 ready · Safe Harbor (Jan 15) &amp; Form 2441 open
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">Single-Issuer Cap</span>
                    <span
                      className={`font-bold ${
                        prt04Status === 'verified' ? 'text-amber-700' : 'text-rose-700'
                      }`}
                    >
                      {prt04Status === 'verified'
                        ? 'Phase 1 Done'
                        : etfProgressed
                        ? 'Phase 1 Queued'
                        : 'Over Cap'}
                    </span>
                  </div>
                  <div className="mt-1.5 tabular-nums text-lg font-bold text-slate-900">
                    {nvdaShown.toFixed(1)}%
                    <span className="text-xs font-normal text-slate-500"> NVDA (≤ 6.0% cap)</span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        prt04Status === 'verified' ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.min(100, (nvdaShown / 12) * 100)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {prt04Status === 'verified'
                      ? 'Phase 1 dropped NVDA to 7.6%; Phase 2 CFP® plan open'
                      : 'Phase 1 trims to 7.6%; Phase 2 needed for ≤6%'}
                  </p>
                </div>
              </div>
            </section>

            {/* Continuous Tax / Portfolio / Benefits Checklist */}
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                  <Sparkles className="h-4 w-4 text-teal-700" />
                  Continuous Setup Checklist (Tax · Portfolio · Benefits)
                </h2>
                <span className="text-xs text-slate-500">
                  Click any flagged item to inspect its agent trace &amp; evidence
                </span>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                {pillars.map((pillar) => {
                  const items = INITIAL_CHECKLIST.filter((c) => c.pillar === pillar.key);
                  return (
                    <div
                      key={pillar.key}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                        <h3 className={`text-xs font-bold uppercase tracking-wider ${pillar.accent}`}>
                          {pillar.title}
                        </h3>
                        <span className="text-xs text-slate-600">{items.length} checks</span>
                      </div>

                      <ul className="mt-3 space-y-2.5">
                        {items.map((item) => {
                          const linkedStatus = item.linkedAlertId
                            ? alertStatuses[item.linkedAlertId]
                            : undefined;

                          const effectiveStatus =
                            linkedStatus === 'verified'
                              ? 'verified'
                              : linkedStatus === 'done'
                              ? 'done'
                              : linkedStatus === 'approved'
                              ? 'approved'
                              : linkedStatus === 'dismissed'
                              ? 'monitoring'
                              : item.status;

                          const summaryText =
                            linkedStatus === 'verified' && item.summaryVerified
                              ? item.summaryVerified
                              : (linkedStatus === 'approved' || linkedStatus === 'done') &&
                                item.summaryApproved
                              ? item.summaryApproved
                              : item.summaryPending;

                          return (
                            <li key={item.id}>
                              <button
                                type="button"
                                disabled={!item.linkedAlertId}
                                onClick={() => item.linkedAlertId && jumpToAlert(item.linkedAlertId)}
                                className={`min-h-[44px] w-full rounded-xl border p-3 text-left transition ${
                                  item.linkedAlertId
                                    ? 'cursor-pointer border-slate-200/90 hover:border-teal-300 hover:bg-slate-50'
                                    : 'cursor-default border-slate-100 bg-slate-50/40'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-xs font-semibold text-slate-900">
                                    {item.title}
                                  </span>
                                  {effectiveStatus === 'action' && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">
                                      <AlertCircle className="h-3 w-3" /> Action
                                    </span>
                                  )}
                                  {effectiveStatus === 'approved' && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200">
                                      <CheckCircle2 className="h-3 w-3" /> Approved
                                    </span>
                                  )}
                                  {effectiveStatus === 'done' && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                                      <CheckCheck className="h-3 w-3" /> Done
                                    </span>
                                  )}
                                  {effectiveStatus === 'verified' && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                      <ShieldCheck className="h-3 w-3" /> Confirmed
                                    </span>
                                  )}
                                  {effectiveStatus === 'optimal' && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                      <CheckCircle2 className="h-3 w-3" /> On Track
                                    </span>
                                  )}
                                  {effectiveStatus === 'monitoring' && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                      <Clock className="h-3 w-3" /> Watching
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-xs leading-snug text-slate-600">
                                  {summaryText}
                                </p>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Specialist Agent Alerts Workspace */}
            <section>
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Specialist Agent Alerts ({visibleAlerts.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Every alert shows the agent’s tool trace, simulated evidence, 4-way impact,
                    CPA/CFP® questions, and 3-stage approval lifecycle.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                    {(
                      [
                        ['all', 'All'],
                        ['benefits', 'Benefits'],
                        ['tax', 'Tax'],
                        ['portfolio', 'Portfolio'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setAlertFilter(key)}
                        className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition ${
                          alertFilter === key
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleAllAlerts(true)}
                    className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Expand all
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleAllAlerts(false)}
                    className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Collapse all
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {visibleAlerts.map((alert, index) => (
                  <AlertCard
                    key={alert.id}
                    alert={alert}
                    status={alertStatuses[alert.id]}
                    isFirstAlert={index === 0}
                    isExpanded={!!expandedAlerts[alert.id]}
                    onToggleExpand={() =>
                      setExpandedAlerts((prev) => ({ ...prev, [alert.id]: !prev[alert.id] }))
                    }
                    onApprove={handleApprove}
                    onDismiss={handleDismiss}
                    onMarkDone={handleMarkDone}
                    onSimulateVerify={handleSimulateVerify}
                    onReopen={handleReopen}
                    devonRatePct={previewDevonRatePct}
                    appliedDevonRatePct={approvedDevonRatePct}
                    onDevonRateChange={setPreviewDevonRatePct}
                    onResetDevonPreview={() =>
                      setPreviewDevonRatePct(approvedDevonRatePct ?? 6.0)
                    }
                  />
                ))}
              </div>
            </section>

            {/* Ask MoneyAdvisor (Tool-Grounded Q&A §1) */}
            <AskAgentBox />

            {/* Decision Journal */}
            <JournalSection entries={journal} />

            {/* Open & Private Architecture + Dubai Jurisdiction Roadmap */}
            <ArchitecturePanel />
          </div>
        )}

        {activeTab === 'xray' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
              <h1 className="font-serif-editorial text-2xl font-semibold text-slate-900 sm:text-3xl">
                Portfolio Look-Through Concentration X-Ray
              </h1>
              <p className="mt-1.5 max-w-3xl text-sm text-slate-600">
                Standard brokerage dashboards list fund tickers separately. MoneyAdvisor expands ETF
                constituents across all household accounts, computes exact multi-phase rebalance
                progress, and checks pending tax-loss harvest orders for Rev. Rul. 2008-5 wash
                sales.
              </p>
              <div className="mt-5">
                <EtfLookthroughChart />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'journal' && <JournalSection entries={journal} />}

        {activeTab === 'architecture' && <ArchitecturePanel />}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white px-4 py-6 text-xs text-slate-500 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <strong className="text-slate-800">MoneyAdvisor</strong> — Public Demo Prototype (
            {HOUSEHOLD_PROFILE.snapshotDate} snapshot). Educational simulation on fictional data;
            not individualized tax, legal, or investment advice.
          </div>
          <div className="flex flex-wrap items-center gap-3 font-medium">
            <a
              href={REPO_URLS.github}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-teal-800 hover:underline"
            >
              GitHub
            </a>
            <span>·</span>
            <a
              href={REPO_URLS.license}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-teal-800 hover:underline"
            >
              MIT License
            </a>
            <span>·</span>
            <a
              href={REPO_URLS.financialModel}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-teal-800 hover:underline"
            >
              Financial Model
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Approve / Dismiss Bar for Active Pending Alert */}
      {stickyMobileAlert && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md md:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                {stickyMobileAlert.code} · Pending Decision
              </div>
              <div className="truncate text-xs font-semibold text-slate-900">
                {stickyMobileAlert.title}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleDismiss(
                    stickyMobileAlert.id,
                    `Dismissed ${stickyMobileAlert.code} via mobile review bar.`
                  )
                }
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() =>
                  handleApprove(
                    stickyMobileAlert.id,
                    stickyMobileAlert.id === 'alert-401k-match'
                      ? `Approved raising Devon's 2027 401(k) election to ${previewDevonRatePct.toFixed(1)}% via mobile bar.`
                      : `Approved ${stickyMobileAlert.code} proposal via mobile bar.`
                  )
                }
                className="min-h-[44px] rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-800"
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CPA / CFP® Preparation Brief Modal */}
      <ProfessionalBriefModal
        isOpen={briefOpen}
        onClose={() => setBriefOpen(false)}
        alerts={INITIAL_ALERTS}
        statuses={alertStatuses}
        dismissReasons={dismissReasons}
        devonRatePct={approvedDevonRatePct ?? previewDevonRatePct}
      />
    </div>
  );
}

export default App;
