import React, { useEffect, useState } from 'react';
import { AgentAlert, AlertLifecycleStatus } from '../types';
import { HOUSEHOLD_PROFILE } from '../data/householdData';
import { simulateDevon401k } from '../lib/financialModel';
import { Check, Copy, Download, FileText, Printer, UserCheck, X } from 'lucide-react';

interface ProfessionalBriefModalProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: AgentAlert[];
  statuses: Record<string, AlertLifecycleStatus>;
  dismissReasons: Record<string, string>;
  devonRatePct: number;
}

const STATUS_LABELS: Record<AlertLifecycleStatus, string> = {
  pending: 'Pending User Review',
  approved: 'User Approved (Queued)',
  done: 'Executed (Awaiting Sync)',
  verified: 'Confirmed (Simulated Sync)',
  dismissed: 'Dismissed by User',
};

export const ProfessionalBriefModal: React.FC<ProfessionalBriefModalProps> = ({
  isOpen,
  onClose,
  alerts,
  statuses,
  dismissReasons,
  devonRatePct,
}) => {
  const [copied, setCopied] = useState(false);

  // Close on Escape key (§5)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeItems = alerts.filter((a) => statuses[a.id] !== 'dismissed');
  const dismissedItems = alerts.filter((a) => statuses[a.id] === 'dismissed');
  const sim401k = simulateDevon401k(devonRatePct);

  const generateMarkdown = () => {
    const lines = [
      `# MoneyAdvisor — CPA / CFP® Preparation Brief`,
      `> **Disclaimer:** Educational simulation on fictional household data. Not tax, legal, or investment advice. Confirm every item with a licensed CPA or CFP® professional.`,
      '',
      `**Household:** ${HOUSEHOLD_PROFILE.names} (${HOUSEHOLD_PROFILE.filingStatus}, ${HOUSEHOLD_PROFILE.location})`,
      `**Demo Snapshot:** ${HOUSEHOLD_PROFILE.snapshotDate} | **Scope:** ${HOUSEHOLD_PROFILE.scopeLabel}`,
      `**Ledger:** ${HOUSEHOLD_PROFILE.ledgerVersion} | **Rules:** ${HOUSEHOLD_PROFILE.rulesVersion}`,
      `**Selected Devon 2027 401(k) Rate:** ${devonRatePct.toFixed(1)}% ($${sim401k.simEmp.toLocaleString()}/yr employee + $${sim401k.simMatch.toLocaleString()}/yr match; ${sim401k.biweeklyTakeHomeChange}/paycheck net)`,
      '',
      `## Active Items to Confirm (${activeItems.length})`,
      '',
    ];

    activeItems.forEach((a) => {
      const st = STATUS_LABELS[statuses[a.id] ?? 'pending'];
      lines.push(`### [${a.code}] ${a.title} (${a.professionalRole})`);
      lines.push(`- **Workflow Status:** ${st}`);
      if (a.id === 'alert-401k-match') {
        lines.push(`- **User-Selected 401(k) Rate:** ${devonRatePct.toFixed(1)}%`);
      }
      lines.push(`- **Estimated Impact:** ${a.headlineValue}`);
      lines.push(`- **Simulated Ledger Ref:** \`${a.ledgerRef}\` (${a.ruleTag})`);
      lines.push(`- **Context:** ${a.professionalNote}`);
      lines.push(`- **Questions for ${a.professionalRole}:**`);
      a.professionalQuestions.forEach((q) => lines.push(`  - ${q}`));
      lines.push('');
    });

    if (dismissedItems.length > 0) {
      lines.push(`## Dismissed Items (${dismissedItems.length})`);
      lines.push('');
      dismissedItems.forEach((a) => {
        lines.push(
          `- **[${a.code}] ${a.title}** — Reason: ${
            dismissReasons[a.id] || 'Dismissed without additional comment.'
          }`
        );
      });
      lines.push('');
    }

    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generateMarkdown());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadMd = () => {
    const md = generateMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'moneyadvisor-cpa-cfp-brief-2027-01-06.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="brief-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 id="brief-modal-title" className="text-base font-bold text-slate-900">
                CPA / CFP® Preparation Brief
              </h2>
              <p className="text-xs text-slate-500">
                Structured agenda generated from MoneyAdvisor snapshot &amp; decisions (Esc to close)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close brief"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {/* Disclaimer inside brief */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
            <strong>Disclaimer:</strong> Educational simulation on fictional data (
            {HOUSEHOLD_PROFILE.names}, snapshot {HOUSEHOLD_PROFILE.snapshotDate}). Not tax, legal,
            or investment advice. Confirm every item with a licensed professional.
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
            <div className="flex flex-wrap justify-between gap-2">
              <span>
                <strong className="text-slate-900">Household:</strong> {HOUSEHOLD_PROFILE.names}{' '}
                (MFJ, {HOUSEHOLD_PROFILE.location})
              </span>
              <span>
                <strong className="text-slate-900">Ruleset:</strong> {HOUSEHOLD_PROFILE.rulesVersion}
              </span>
            </div>
            <div>
              <strong className="text-slate-900">Selected Devon 2027 401(k) Rate:</strong>{' '}
              <span className="tabular-nums font-semibold text-teal-800">
                {devonRatePct.toFixed(1)}%
              </span>{' '}
              (${sim401k.simEmp.toLocaleString()}/yr employee + $
              {sim401k.simMatch.toLocaleString()}/yr match)
            </div>
          </div>

          {activeItems.map((alert) => {
            const status = statuses[alert.id] ?? 'pending';
            return (
              <div key={alert.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono-code text-xs font-semibold text-slate-700">
                      {alert.code}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{alert.title}</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      <UserCheck className="h-3 w-3" /> {alert.professionalRole}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        status === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : status === 'approved' || status === 'done'
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {STATUS_LABELS[status]}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {alert.professionalNote}
                </p>
                <ul className="mt-2.5 space-y-1 text-xs text-slate-800">
                  {alert.professionalQuestions.map((q, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-semibold text-indigo-600">Q{i + 1}.</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          {dismissedItems.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Dismissed Items &amp; User Rationales ({dismissedItems.length})
              </h3>
              <ul className="mt-2 space-y-2 text-xs text-slate-700">
                {dismissedItems.map((alert) => (
                  <li key={alert.id}>
                    <strong>
                      [{alert.code}] {alert.title}:
                    </strong>{' '}
                    {dismissReasons[alert.id] || 'Dismissed without additional note.'}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <span className="text-xs text-slate-500">
            Fictional household data · Safe to export
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? 'Copied' : 'Copy .md'}
            </button>
            <button
              type="button"
              onClick={handleDownloadMd}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              Download .md
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
