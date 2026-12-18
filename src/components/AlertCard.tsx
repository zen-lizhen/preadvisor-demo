import React, { useState } from 'react';
import { AgentAlert, AlertLifecycleStatus } from '../types';
import { MatchSimulator } from './MatchSimulator';
import { EtfLookthroughChart } from './EtfLookthroughChart';
import { SafeHarborWidget, TaxCreditCompareWidget, TlhSwapWidget } from './AlertWidgets';
import {
  AlertTriangle,
  BookOpenCheck,
  Bot,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Database,
  GitCompareArrows,
  Lock,
  RotateCcw,
  ShieldCheck,
  Terminal,
  UserCheck,
  X,
} from 'lucide-react';

interface AlertCardProps {
  alert: AgentAlert;
  status: AlertLifecycleStatus;
  isFirstAlert?: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onApprove: (alertId: string, rationale: string) => void;
  onDismiss: (alertId: string, rationale: string) => void;
  onMarkDone: (alertId: string) => void;
  onSimulateVerify: (alertId: string) => void;
  onReopen: (alertId: string) => void;
  devonRatePct: number;
  appliedDevonRatePct: number | null;
  onDevonRateChange: (rate: number) => void;
  onResetDevonPreview: () => void;
}

const CATEGORY_STYLES = {
  benefits: { badge: 'bg-teal-50 text-teal-800 ring-teal-200', label: 'Benefits' },
  tax: { badge: 'bg-indigo-50 text-indigo-800 ring-indigo-200', label: 'Tax' },
  portfolio: { badge: 'bg-amber-50 text-amber-900 ring-amber-200', label: 'Portfolio' },
};

export const AlertCard: React.FC<AlertCardProps> = ({
  alert,
  status,
  isFirstAlert = false,
  isExpanded,
  onToggleExpand,
  onApprove,
  onDismiss,
  onMarkDone,
  onSimulateVerify,
  onReopen,
  devonRatePct,
  appliedDevonRatePct,
  onDevonRateChange,
  onResetDevonPreview,
}) => {
  const [rationale, setRationale] = useState('');
  const [showTrace, setShowTrace] = useState(isFirstAlert);
  const catStyle = CATEGORY_STYLES[alert.category];

  const handleApprove = () => {
    const defaultNote =
      alert.id === 'alert-401k-match'
        ? `Approved raising Devon's 2027 401(k) election to ${devonRatePct.toFixed(1)}% and staging CFP® review note.`
        : `Approved ${alert.code} proposal and staged professional review note.`;
    onApprove(alert.id, rationale.trim() || defaultNote);
    setRationale('');
  };

  const handleDismiss = () => {
    const defaultNote = `Dismissed ${alert.code} for now; continue watching in future runs.`;
    onDismiss(alert.id, rationale.trim() || defaultNote);
    setRationale('');
  };

  return (
    <article
      id={alert.id}
      className={`scroll-mt-24 overflow-hidden rounded-2xl border bg-white transition-all ${
        status === 'verified'
          ? 'border-emerald-300 shadow-xs'
          : status === 'approved' || status === 'done'
          ? 'border-teal-300 shadow-xs'
          : status === 'dismissed'
          ? 'border-slate-200 opacity-75'
          : 'border-slate-200/90 shadow-xs hover:border-slate-300'
      }`}
    >
      {/* Header */}
      <div
        role="button"
        tabIndex={0}
        onClick={onToggleExpand}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleExpand();
          }
        }}
        className="flex cursor-pointer flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${catStyle.badge}`}
            >
              {catStyle.label}
            </span>
            <span className="font-mono-code text-xs font-medium text-slate-500">{alert.code}</span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-500">{alert.ruleTag}</span>

            {alert.deadlineLabel && status === 'pending' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                <Clock className="h-3 w-3" /> {alert.deadlineLabel}
              </span>
            )}

            {status === 'approved' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                <Check className="h-3 w-3" /> Approved (Queued)
              </span>
            )}
            {status === 'done' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                <CheckCheck className="h-3 w-3" /> Done (Awaiting Sync)
              </span>
            )}
            {status === 'verified' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-0.5 text-xs font-semibold text-white">
                <ShieldCheck className="h-3 w-3" /> Confirmed (Simulated Sync)
              </span>
            )}
            {status === 'dismissed' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                <X className="h-3 w-3" /> Dismissed
              </span>
            )}
          </div>

          <h3 className="mt-2 text-base font-semibold text-slate-900 sm:text-lg">{alert.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{alert.subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-right">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Est. Impact
            </div>
            <div className="tabular-nums text-sm font-bold text-teal-800">
              {alert.headlineValue}
            </div>
          </div>
          <span className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900">
            {isExpanded ? (
              <>
                Collapse <ChevronUp className="h-4 w-4" />
              </>
            ) : (
              <>
                Inspect Trace &amp; Decide <ChevronDown className="h-4 w-4" />
              </>
            )}
          </span>
        </div>
      </div>

      {/* Expanded Body */}
      {isExpanded && (
        <div className="space-y-5 border-t border-slate-100 px-4 pb-5 pt-4 sm:px-5">
          {/* Disclaimer near first recommendation (§5) */}
          {isFirstAlert && (
            <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Educational simulation on fictional data.</strong> Not tax, legal, or
                investment advice. Confirm every action with a licensed CPA or CFP® professional.
              </span>
            </div>
          )}

          {/* Cross-Alert Reasoning Callout (§1 + §2.5) */}
          {alert.crossAlertCallout && (
            <div className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs leading-relaxed text-teal-950">
              <GitCompareArrows className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <div>
                <div className="font-bold uppercase tracking-wider text-teal-800">
                  Cross-Alert Agent Reasoning
                </div>
                <p className="mt-0.5">{alert.crossAlertCallout}</p>
              </div>
            </div>
          )}

          {/* How MoneyAdvisor Found This — Agent Execution Trace (§1) */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-slate-100">
            <button
              type="button"
              onClick={() => setShowTrace((v) => !v)}
              className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left transition hover:bg-slate-900"
            >
              <span className="flex items-center gap-2 text-xs font-semibold text-teal-300">
                <Bot className="h-4 w-4" />
                How MoneyAdvisor Found This · Agent Tool Trace ({alert.agentTrace.length} steps)
              </span>
              <span className="flex items-center gap-2 text-xs text-slate-300">
                <span className="hidden sm:inline">Simulated run replay</span>
                {showTrace ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </span>
            </button>
            {showTrace && (
              <div className="border-t border-slate-800 px-4 py-3 space-y-2.5">
                {alert.agentTrace.map((t) => (
                  <div
                    key={t.step}
                    className={`rounded-lg px-3 py-2 text-xs ${
                      t.highlight
                        ? 'bg-teal-950/70 ring-1 ring-teal-700/60'
                        : 'bg-slate-900/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono-code text-teal-300">
                        <Terminal className="h-3 w-3 shrink-0" />
                        {t.step}. {t.tool}
                      </span>
                      <span className="font-mono-code text-xs text-slate-300 tabular-nums">
                        {t.durationMs}ms
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-200">{t.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Domain Widget */}
          {alert.widgetType === 'match-sim' && (
            <MatchSimulator
              ratePct={devonRatePct}
              appliedRatePct={appliedDevonRatePct}
              onRateChange={onDevonRateChange}
              onResetPreview={onResetDevonPreview}
              isApproved={status === 'approved' || status === 'done' || status === 'verified'}
            />
          )}
          {alert.widgetType === 'safe-harbor' && <SafeHarborWidget />}
          {alert.widgetType === 'tax-credit-compare' && <TaxCreditCompareWidget />}
          {alert.widgetType === 'tlh-swap' && <TlhSwapWidget />}
          {alert.widgetType === 'etf-lookthrough' && <EtfLookthroughChart compact />}

          {/* 4-Dimension Estimated Impact */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Estimated Household Impact
            </h4>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {alert.impacts.map((imp) => (
                <div
                  key={imp.dimension}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-3"
                >
                  <div className="text-xs font-medium text-slate-500">{imp.dimension}</div>
                  <div
                    className={`mt-1 tabular-nums text-sm font-bold ${
                      imp.tone === 'positive'
                        ? 'text-teal-700'
                        : imp.tone === 'caution'
                        ? 'text-amber-700'
                        : 'text-slate-900'
                    }`}
                  >
                    {imp.value}
                  </div>
                  <div className="mt-1 text-xs leading-snug text-slate-600">{imp.detail}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Evidence & Recommended Action */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <Database className="h-3.5 w-3.5 text-slate-500" />
                  Evidence (Simulated Snapshot)
                </h4>
                <span className="font-mono-code rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                  {alert.ledgerRef}
                </span>
              </div>
              <dl className="mt-3 divide-y divide-slate-100 text-sm">
                {alert.evidence.map((ev) => (
                  <div
                    key={ev.label}
                    className="flex flex-col justify-between gap-0.5 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline"
                  >
                    <dt className="text-xs text-slate-500">{ev.label}</dt>
                    <dd className="text-left sm:text-right">
                      <span className="tabular-nums text-xs font-semibold text-slate-900">
                        {ev.value}
                      </span>
                      <span className="ml-1.5 text-xs text-slate-600">({ev.source})</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <ClipboardCheck className="h-3.5 w-3.5 text-teal-600" />
                  Recommended Action
                </h4>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  <Lock className="h-3 w-3" /> Approval-gated
                </span>
              </div>
              <p className="mt-2.5 text-sm font-semibold text-slate-900">{alert.actionTitle}</p>
              <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600">
                {alert.actionSteps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-teal-50 text-[11px] font-bold text-teal-700 ring-1 ring-teal-200">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Confirm with Professional */}
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-900">
                <UserCheck className="h-4 w-4 text-indigo-600" />
                Prepare to Confirm with Your {alert.professionalRole} Professional
              </h4>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200">
                Auto-staged in Professional Brief
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-indigo-950/90">
              {alert.professionalNote}
            </p>
            <ul className="mt-2.5 space-y-1.5">
              {alert.professionalQuestions.map((q, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-indigo-900/90">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                  <span>{q}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3-Stage Lifecycle Control Bar: Pending -> Approved -> Done -> Verified (§2.12) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:p-4">
            {status === 'pending' && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <label htmlFor={`note-${alert.id}`} className="sr-only">
                    Optional journal note
                  </label>
                  <input
                    id={`note-${alert.id}`}
                    type="text"
                    value={rationale}
                    onChange={(e) => setRationale(e.target.value)}
                    placeholder="Add optional rationale for your simulated Decision Journal..."
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" />
                    Dismiss
                  </button>
                  <button
                    type="button"
                    onClick={handleApprove}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
                  >
                    <BookOpenCheck className="h-3.5 w-3.5" />
                    Approve &amp; Queue
                  </button>
                </div>
              </div>
            )}

            {status === 'approved' && (
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="text-xs leading-relaxed text-slate-700">
                  <strong className="text-teal-800">Step 1/3 — Approved &amp; Queued:</strong>{' '}
                  Approving logs your intent without touching any bank or broker account. Once you
                  complete the action in your portal, mark it <strong>Done</strong>.
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onMarkDone(alert.id)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark Executed (Done)
                  </button>
                  <button
                    type="button"
                    onClick={() => onReopen(alert.id)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reopen
                  </button>
                </div>
              </div>
            )}

            {status === 'done' && (
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="text-xs leading-relaxed text-slate-700">
                  <strong className="text-indigo-800">Step 2/3 — Marked Executed:</strong> Value is
                  only counted as <em>Captured</em> once the next paystub or statement confirms it.
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSimulateVerify(alert.id)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Simulate Next Statement Sync (Confirm)
                  </button>
                  <button
                    type="button"
                    onClick={() => onReopen(alert.id)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reopen
                  </button>
                </div>
              </div>
            )}

            {status === 'verified' && (
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="text-xs leading-relaxed text-emerald-900">
                  <strong>Step 3/3 — Confirmed in Simulated Sync:</strong> Next statement import
                  confirmed execution. Value is now counted as captured in demo goals.
                </div>
                <button
                  type="button"
                  onClick={() => onReopen(alert.id)}
                  className="min-h-[40px] inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reopen
                </button>
              </div>
            )}

            {status === 'dismissed' && (
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="text-xs text-slate-700">
                  <strong>Dismissed &amp; logged.</strong> Your dismissal rationale is included in
                  the Professional Brief so your advisor has full context.
                </div>
                <button
                  type="button"
                  onClick={() => onReopen(alert.id)}
                  className="min-h-[40px] inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reopen Alert
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
};
