import React, { useState } from 'react';
import {
  INITIAL_HOLDINGS,
  NVDA_TRIM_AMOUNT,
  NVDA_TRIM_EST_GAIN,
  NVDA_TRIM_STACKED_TAX,
  PHASE1A_DRAWDOWN_SAVINGS,
  PHASE1AB_DRAWDOWN_SAVINGS,
  PORTFOLIO_CURRENT,
  PORTFOLIO_PHASE1A,
  PORTFOLIO_PHASE1AB,
  TOTAL_PORTFOLIO_VALUE,
} from '../lib/financialModel';
import { GlossaryTerm } from './GlossaryTerm';
import { Eye, Info, Layers, ShieldAlert, SlidersHorizontal } from 'lucide-react';

interface EtfLookthroughChartProps {
  compact?: boolean;
}

type ViewMode = 'lookthrough' | 'surface' | 'phase1a' | 'phase1ab';

export const EtfLookthroughChart: React.FC<EtfLookthroughChartProps> = ({ compact = false }) => {
  const [mode, setMode] = useState<ViewMode>('lookthrough');

  const maxPct = 13.0;
  const policyCapPct = 6.0;

  const activePortfolio =
    mode === 'phase1a'
      ? PORTFOLIO_PHASE1A
      : mode === 'phase1ab'
      ? PORTFOLIO_PHASE1AB
      : PORTFOLIO_CURRENT;

  const drawdownSavings =
    mode === 'phase1a'
      ? PHASE1A_DRAWDOWN_SAVINGS
      : mode === 'phase1ab'
      ? PHASE1AB_DRAWDOWN_SAVINGS
      : 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700">
            <Layers className="h-3.5 w-3.5" />
            ETF Look-Through Concentration X-Ray (Computed Live)
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
            Expands VTI, QQQ, and VGT into underlying single-issuer weights across $
            {TOTAL_PORTFOLIO_VALUE.toLocaleString()} total portfolio.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-white p-1 sm:inline-flex sm:flex-wrap">
          {(
            [
              { id: 'lookthrough', label: 'Look-Through', icon: Layers },
              { id: 'surface', label: 'Surface View', icon: Eye },
              { id: 'phase1a', label: 'Phase 1a ($0 Tax)', icon: SlidersHorizontal },
              { id: 'phase1ab', label: 'Phase 1a+1b', icon: SlidersHorizontal },
            ] as const
          ).map((btn) => {
            const Icon = btn.icon;
            const active = mode === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setMode(btn.id)}
                className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? btn.id.startsWith('phase')
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary Risk Pills (Single Source of Truth) */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
          <div className="text-xs font-medium text-slate-500">Top-3 Issuers Combined</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`tabular-nums text-lg font-bold ${
                mode.startsWith('phase') ? 'text-teal-700' : 'text-amber-700'
              }`}
            >
              {activePortfolio.top3CombinedPct.toFixed(1)}%
            </span>
            <span className="text-xs text-slate-500">
              {mode.startsWith('phase')
                ? `down from ${PORTFOLIO_CURRENT.top3CombinedPct.toFixed(1)}%`
                : 'NVDA + AAPL + MSFT'}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
          <div className="text-xs font-medium text-slate-500">Info Tech Sector Weight</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`tabular-nums text-lg font-bold ${
                mode === 'surface'
                  ? 'text-slate-700'
                  : mode.startsWith('phase')
                  ? 'text-amber-700'
                  : 'text-rose-700'
              }`}
            >
              {mode === 'surface' ? '14.0%' : `${activePortfolio.techSectorPct.toFixed(1)}%`}
            </span>
            <span className="text-xs text-slate-500">
              {mode === 'surface'
                ? 'Only VGT visible on surface'
                : `IPS cap 28.0%${mode.startsWith('phase') ? ' (Phase 2 left)' : ''}`}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
          <div className="text-xs font-medium text-slate-500">Est. -30% Tech Shock</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`tabular-nums text-lg font-bold ${
                mode.startsWith('phase') ? 'text-teal-700' : 'text-slate-900'
              }`}
            >
              -${activePortfolio.techDrawdown30Pct.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">
              {drawdownSavings > 0
                ? `cuts -$${drawdownSavings.toLocaleString()} risk`
                : 'baseline stress test'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Chart Container */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
        {mode === 'lookthrough' && (
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                True Underlying Single-Issuer Weight (% of $475k Portfolio)
              </span>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Direct{' '}
                  <GlossaryTerm term="RSU" />/<GlossaryTerm term="ESPP" />
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" /> VTI
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" /> QQQ
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" /> VGT (Roth IRA)
                </span>
              </div>
            </div>

            <div className="relative space-y-3 pt-5">
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-10 border-l-2 border-dashed border-rose-400"
                style={{ left: `calc(68px + (100% - 148px) * ${policyCapPct / maxPct})` }}
              >
                <span className="absolute -top-0.5 -translate-x-1/2 whitespace-nowrap rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">
                  6.0% <GlossaryTerm term="IPS" /> Cap
                </span>
              </div>

              {PORTFOLIO_CURRENT.breakdown.slice(0, compact ? 5 : 6).map((issuer) => (
                <div key={issuer.ticker} className="flex items-center gap-3">
                  <div className="w-14 shrink-0">
                    <div className="text-xs font-bold text-slate-900">{issuer.ticker}</div>
                    <div className="truncate text-[11px] text-slate-500">{issuer.company}</div>
                  </div>

                  <div className="relative flex h-6 flex-1 overflow-hidden rounded-md bg-slate-100">
                    {issuer.directPct > 0 && (
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{ width: `${(issuer.directPct / maxPct) * 100}%` }}
                        title={`Direct equity: ${issuer.directPct.toFixed(1)}%`}
                      />
                    )}
                    {issuer.vtiPct > 0 && (
                      <div
                        className="h-full bg-teal-600 transition-all duration-300"
                        style={{ width: `${(issuer.vtiPct / maxPct) * 100}%` }}
                        title={`Via VTI: ${issuer.vtiPct.toFixed(1)}%`}
                      />
                    )}
                    {issuer.qqqPct > 0 && (
                      <div
                        className="h-full bg-blue-600 transition-all duration-300"
                        style={{ width: `${(issuer.qqqPct / maxPct) * 100}%` }}
                        title={`Via QQQ: ${issuer.qqqPct.toFixed(1)}%`}
                      />
                    )}
                    {issuer.vgtPct > 0 && (
                      <div
                        className="h-full bg-indigo-500 transition-all duration-300"
                        style={{ width: `${(issuer.vgtPct / maxPct) * 100}%` }}
                        title={`Via VGT: ${issuer.vgtPct.toFixed(1)}%`}
                      />
                    )}
                  </div>

                  <div className="w-18 shrink-0 text-right tabular-nums">
                    <div
                      className={`text-xs font-bold ${
                        issuer.overCap ? 'text-rose-700' : 'text-slate-800'
                      }`}
                    >
                      {issuer.totalPct.toFixed(1)}%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      ${(issuer.dollars / 1000).toFixed(1)}k
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50/80 px-3 py-2.5 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200/80">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Hidden overlap detected:</strong> NVDA looks like 5.0% in a brokerage list,
                yet VTI (+2.3%), QQQ (+1.9%), and VGT (+2.1%) more than double your true risk to{' '}
                <strong>
                  {PORTFOLIO_CURRENT.breakdown[0].totalPct.toFixed(1)}% ($
                  {PORTFOLIO_CURRENT.breakdown[0].dollars.toLocaleString()})
                </strong>
                .
              </span>
            </div>
          </div>
        )}

        {mode === 'surface' && (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Standard Brokerage Holdings View (What Balance Trackers Show)
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                Total: ${TOTAL_PORTFOLIO_VALUE.toLocaleString()}
              </span>
            </div>

            <div className="flex h-7 w-full overflow-hidden rounded-lg bg-slate-100">
              {INITIAL_HOLDINGS.map((h) => {
                const weightPct = (h.value / TOTAL_PORTFOLIO_VALUE) * 100;
                return (
                  <div
                    key={h.ticker}
                    style={{ width: `${weightPct}%`, backgroundColor: h.color }}
                    className="h-full border-r border-white/40 transition-all"
                    title={`${h.ticker}: ${weightPct.toFixed(1)}% ($${h.value.toLocaleString()})`}
                  />
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {INITIAL_HOLDINGS.map((h) => {
                const weightPct = (h.value / TOTAL_PORTFOLIO_VALUE) * 100;
                return (
                  <div
                    key={h.ticker}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-xs"
                        style={{ backgroundColor: h.color }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900">{h.ticker}</span>
                          <span className="truncate text-xs text-slate-500">{h.account}</span>
                        </div>
                        <div className="truncate text-xs text-slate-600">{h.name}</div>
                      </div>
                    </div>
                    <div className="shrink-0 pl-2 text-right tabular-nums">
                      <div className="text-xs font-bold text-slate-900">
                        {weightPct.toFixed(1)}%
                      </div>
                      <div className="text-xs text-slate-500">
                        ${(h.value / 1000).toFixed(1)}k
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {(mode === 'phase1a' || mode === 'phase1ab') && (
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                {mode === 'phase1a'
                  ? 'Phase 1a: Rotate $50k VGT → $30k VTI + $20k IXUS inside Roth IRA ($0 tax)'
                  : `Phase 1a + 1b: Roth IRA rotation + $${NVDA_TRIM_AMOUNT.toLocaleString()} NVDA RSU trim ($${NVDA_TRIM_STACKED_TAX.toLocaleString()} est. tax @ 23.2% stacked)`}
              </span>
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-slate-300" /> Current
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" /> Under 6% Cap
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Still Over Cap (Phase 2)
                </span>
              </div>
            </div>

            <div className="relative space-y-3 pt-5">
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-10 border-l-2 border-dashed border-rose-400"
                style={{ left: `calc(68px + (100% - 148px) * ${policyCapPct / maxPct})` }}
              >
                <span className="absolute -top-0.5 -translate-x-1/2 whitespace-nowrap rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">
                  6.0% Cap
                </span>
              </div>

              {activePortfolio.breakdown.slice(0, compact ? 5 : 6).map((issuer, idx) => {
                const baseline = PORTFOLIO_CURRENT.breakdown[idx];
                const delta = Number((issuer.totalPct - baseline.totalPct).toFixed(1));

                return (
                  <div key={issuer.ticker} className="flex items-center gap-3">
                    <div className="w-14 shrink-0">
                      <div className="text-xs font-bold text-slate-900">{issuer.ticker}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {delta < 0 ? `${delta.toFixed(1)} pts` : `+${delta.toFixed(1)} pts`}
                      </div>
                    </div>

                    <div className="flex-1 space-y-1">
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full bg-slate-300 transition-all duration-300"
                          style={{ width: `${(baseline.totalPct / maxPct) * 100}%` }}
                        />
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full transition-all duration-300 ${
                            issuer.overCap ? 'bg-amber-500' : 'bg-teal-600'
                          }`}
                          style={{ width: `${(issuer.totalPct / maxPct) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="w-18 shrink-0 text-right tabular-nums">
                      <div className="text-[11px] text-slate-400 line-through">
                        {baseline.totalPct.toFixed(1)}%
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          issuer.overCap ? 'text-amber-700' : 'text-teal-700'
                        }`}
                      >
                        {issuer.totalPct.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-lg bg-indigo-50/70 px-3 py-2.5 text-xs leading-relaxed text-indigo-950 ring-1 ring-indigo-200/80">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <div>
                <strong>Honest multi-phase progress:</strong>{' '}
                {mode === 'phase1a' ? (
                  <>
                    Phase 1a uses the Roth IRA (<strong>$0 tax</strong>) and buys{' '}
                    <strong>IXUS</strong> (not VXUS) to stay wash-sale safe with PRT-03. It brings
                    MSFT under 6.0% (4.9%), while NVDA (10.1%) and AAPL (8.2%) still need Phase 1b
                    / Phase 2 taxable trims.
                  </>
                ) : (
                  <>
                    Adding the ${NVDA_TRIM_AMOUNT.toLocaleString()} NVDA trim (~$
                    {NVDA_TRIM_EST_GAIN.toLocaleString()} <GlossaryTerm term="LTCG" /> × 23.2%
                    stacked: 15% Fed + 3.8% <GlossaryTerm term="NIIT" /> + 4.4% CO ={' '}
                    <strong>${NVDA_TRIM_STACKED_TAX.toLocaleString()}</strong>) drops NVDA to{' '}
                    <strong>7.6%</strong> and Top-3 to{' '}
                    <strong>{PORTFOLIO_PHASE1AB.top3CombinedPct.toFixed(1)}%</strong>. Reaching
                    ≤6.0% on NVDA &amp; AAPL still requires a Phase 2 multi-year/DAF plan with your{' '}
                    <GlossaryTerm term="CFP®" />.
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
