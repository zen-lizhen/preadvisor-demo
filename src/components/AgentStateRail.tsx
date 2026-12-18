import React, { useState } from 'react';
import {
  BriefLineItem,
  MemoryItem,
  StagedApprovalItem,
} from '../data/conversationScript';
import {
  Brain,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  FileCode2,
  FileText,
  Lock,
  Printer,
  ShieldCheck,
} from 'lucide-react';

export type RailTab = 'memory' | 'approvals' | 'brief';

interface AgentStateRailProps {
  activeTab: RailTab;
  onTabChange: (tab: RailTab) => void;
  memory: MemoryItem[];
  approvals: StagedApprovalItem[];
  briefItems: BriefLineItem[];
  approved: boolean;
  mifoDiff: string;
  briefMarkdown: string;
  onDownloadBrief: () => void;
}

export const AgentStateRail: React.FC<AgentStateRailProps> = ({
  activeTab,
  onTabChange,
  memory,
  approvals,
  briefItems,
  approved,
  mifoDiff,
  briefMarkdown,
  onDownloadBrief,
}) => {
  const [copied, setCopied] = useState(false);
  const [showDiff, setShowDiff] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(briefMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Rail Header */}
      <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
            Live Agent State
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-slate-200">
            <Lock className="h-3 w-3" /> Read-only mifo
          </span>
        </div>

        {/* 3 Quiet Tabs */}
        <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => onTabChange('memory')}
            className={`min-h-[36px] inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
              activeTab === 'memory'
                ? 'bg-slate-900 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Brain className="h-3.5 w-3.5 shrink-0" />
            <span>Memory</span>
            <span className="tabular-nums text-[11px] opacity-80">({memory.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('approvals')}
            className={`min-h-[36px] inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
              activeTab === 'approvals'
                ? 'bg-slate-900 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5 shrink-0" />
            <span>Plan</span>
            <span className="tabular-nums text-[11px] opacity-80">({approvals.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('brief')}
            className={`min-h-[36px] inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
              activeTab === 'brief'
                ? 'bg-indigo-700 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span>Brief</span>
            <span className="tabular-nums text-[11px] opacity-80">({briefItems.length})</span>
          </button>
        </div>
      </div>

      {/* Rail Body */}
      <div className="max-h-[68vh] overflow-y-auto p-4 space-y-3">
        {activeTab === 'memory' && (
          <>
            <p className="text-xs leading-relaxed text-slate-600">
              Preferences Maya &amp; Devon state in chat are written to{' '}
              <code className="font-mono-code text-[11px]">memory/household.md</code> so the agent
              respects trade-offs and avoids repeat nagging.
            </p>
            {memory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-600">
                No new preferences saved yet. Step through Scene 2 &amp; Scene 3 to watch
                MoneyAdvisor learn household constraints.
              </div>
            ) : (
              memory.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <code className="font-mono-code font-semibold text-indigo-900">{m.key}</code>
                    {m.usedInEpilogue && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        Applied Jan 20
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 font-medium text-slate-900">{m.value}</p>
                  <p className="mt-1 text-slate-600">{m.reason}</p>
                  <div className="mt-1.5 text-[11px] font-semibold text-indigo-800">
                    Revisit: {m.revisitWhen}
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === 'approvals' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                {approved ? 'Approved & Staged (0 Auto-Trades)' : 'Proposed Actions (Pending)'}
              </span>
              <button
                type="button"
                onClick={() => setShowDiff((v) => !v)}
                className="min-h-[32px] inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <FileCode2 className="h-3.5 w-3.5 text-teal-700" />
                {showDiff ? 'Hide' : 'View'} mifo Diff
              </button>
            </div>

            {showDiff && (
              <pre className="font-mono-code overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] leading-relaxed text-slate-200">
                <code>{mifoDiff}</code>
              </pre>
            )}

            <div className="space-y-2.5">
              {approvals.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3 text-xs ${
                    item.confirmedInEpilogue
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : approved
                      ? 'border-teal-200 bg-teal-50/40'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code font-bold text-slate-800">{item.code}</span>
                    {item.confirmedInEpilogue ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                        <ShieldCheck className="h-3 w-3" /> Confirmed (PP02)
                      </span>
                    ) : approved ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                        <CheckCircle2 className="h-3 w-3" /> Approved
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        Pending
                      </span>
                    )}
                  </div>
                  <div className="mt-1 font-semibold text-slate-900">{item.title}</div>
                  <div className="mt-0.5 font-medium text-teal-800 tabular-nums">{item.impact}</div>
                  <div className="mt-1 text-slate-600">{item.portalAction}</div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'brief' && (
          <>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs text-amber-950">
              Educational simulation on fictional data. Not tax, legal, or investment advice.
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[38px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy .md'}
              </button>
              <button
                type="button"
                onClick={onDownloadBrief}
                className="min-h-[38px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                title="Print or Save PDF"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {briefItems.map((b) => (
                <div key={b.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code font-bold text-slate-800">{b.code}</span>
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800 ring-1 ring-indigo-200">
                      Confirm w/ {b.role}
                    </span>
                  </div>
                  <div className="mt-1 font-semibold text-slate-900">{b.title}</div>
                  <p className="mt-1 leading-relaxed text-slate-700">{b.question}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
