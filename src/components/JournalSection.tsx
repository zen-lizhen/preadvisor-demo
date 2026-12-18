import React, { useState } from 'react';
import { JournalEntry } from '../types';
import {
  BookOpen,
  CheckCheck,
  CheckCircle2,
  GitCommitHorizontal,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';

interface JournalSectionProps {
  entries: JournalEntry[];
}

export const JournalSection: React.FC<JournalSectionProps> = ({ entries }) => {
  const [filter, setFilter] = useState<'all' | 'Approved' | 'Marked Done' | 'Confirmed' | 'Dismissed'>('all');

  const filtered =
    filter === 'all' ? entries : entries.filter((entry) => entry.decision === filter);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
            <BookOpen className="h-3.5 w-3.5" />
            Simulated Decision Journal (Browser-Persisted)
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            Every decision is human-approved and logged
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Your approvals, execution updates, and dismissals are saved in browser storage so they
            survive reloads. In a live local mifo deployment, these entries are committed to your
            git-tracked ledger.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'Approved', 'Marked Done', 'Confirmed', 'Dismissed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
                filter === tab
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'all' ? `All (${entries.length})` : tab}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            No journal entries match this filter yet. Approve, execute, verify, or dismiss an alert
            to record a new entry.
          </div>
        ) : (
          filtered.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col gap-2 rounded-xl border border-slate-200/90 bg-slate-50/50 p-3.5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">
                  {entry.decision === 'Confirmed' ? (
                    <ShieldCheck className="h-4.5 w-4.5 text-emerald-600" />
                  ) : entry.decision === 'Marked Done' ? (
                    <CheckCheck className="h-4.5 w-4.5 text-indigo-600" />
                  ) : entry.decision === 'Approved' ? (
                    <CheckCircle2 className="h-4.5 w-4.5 text-teal-600" />
                  ) : entry.decision === 'Dismissed' ? (
                    <XCircle className="h-4.5 w-4.5 text-slate-600" />
                  ) : (
                    <RotateCcw className="h-4.5 w-4.5 text-amber-600" />
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{entry.title}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        entry.decision === 'Confirmed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : entry.decision === 'Marked Done'
                          ? 'bg-indigo-100 text-indigo-800'
                          : entry.decision === 'Approved'
                          ? 'bg-teal-100 text-teal-800'
                          : entry.decision === 'Dismissed'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {entry.decision}
                    </span>
                    {entry.professionalFlag && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                        <UserCheck className="h-3 w-3" />
                        Confirm w/ {entry.professionalFlag}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{entry.rationale}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span>Actor: {entry.actor}</span>
                    <span>·</span>
                    <span className="font-medium text-teal-800">{entry.estimatedImpact}</span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500 sm:flex-col sm:items-end">
                <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 font-mono-code text-[11px] text-slate-600 ring-1 ring-slate-200">
                  <GitCommitHorizontal className="h-3 w-3 text-slate-600" />
                  {entry.recordRef}
                </span>
                <span className="tabular-nums">{entry.timestamp}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
