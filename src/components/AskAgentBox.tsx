import React, { useState } from 'react';
import { CANNED_QUESTIONS } from '../data/householdData';
import { Bot, MessageSquareText, Terminal } from 'lucide-react';

export const AskAgentBox: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(CANNED_QUESTIONS[0].id);
  const active = CANNED_QUESTIONS.find((q) => q.id === selectedId) ?? CANNED_QUESTIONS[0];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
            <MessageSquareText className="h-3.5 w-3.5" />
            Ask MoneyAdvisor (Sample Tool-Grounded Responses)
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            See how the agent explains trade-offs and cross-alert rules
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          Pre-recorded agent answers (no live LLM API key required)
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-2 lg:flex-row">
        {CANNED_QUESTIONS.map((q) => {
          const isSelected = q.id === selectedId;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setSelectedId(q.id)}
              className={`min-h-[44px] flex-1 rounded-xl border p-3 text-left text-xs font-semibold leading-snug transition ${
                isSelected
                  ? 'border-teal-600 bg-teal-50/70 text-teal-950 ring-1 ring-teal-600'
                  : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 hover:bg-white'
              }`}
            >
              “{q.question}”
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-950 p-4 text-slate-100">
        <div className="flex flex-wrap items-center gap-2 text-xs text-teal-300">
          <Bot className="h-4 w-4 shrink-0" />
          <span className="font-semibold">MoneyAdvisor Reasoning</span>
          <span className="text-slate-600">·</span>
          <div className="flex flex-wrap gap-1.5">
            {active.toolsUsed.map((tool) => (
              <span
                key={tool}
                className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 font-mono-code text-[11px] text-slate-200"
              >
                <Terminal className="h-3 w-3 text-teal-400" />
                {tool}
              </span>
            ))}
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-100">{active.answer}</p>
        <div className="mt-3 border-t border-slate-800 pt-2 text-xs text-slate-300">
          Citation: {active.citation}
        </div>
      </div>
    </section>
  );
};
