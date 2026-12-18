import React from 'react';
import { HOUSEHOLD_CONSTANTS, simulateDevon401k } from '../lib/financialModel';
import { GlossaryTerm } from './GlossaryTerm';
import { AlertTriangle, CheckCircle2, Info, RotateCcw, Sparkles, TrendingUp } from 'lucide-react';

interface MatchSimulatorProps {
  ratePct: number;
  appliedRatePct: number | null;
  onRateChange: (rate: number) => void;
  onResetPreview: () => void;
  isApproved: boolean;
}

const PRESETS = [
  { label: 'Current', rate: 3.5 },
  { label: 'Full Match', rate: 6.0 },
  { label: 'Stretch', rate: 10.0 },
  { label: 'IRS Max', rate: 17.25 },
];

const fmtMoney = (n: number, showSign = false) => {
  const abs = Math.round(Math.abs(n)).toLocaleString('en-US');
  if (n < 0) return `-$${abs}`;
  if (showSign && n > 0) return `+$${abs}`;
  return `$${abs}`;
};

export const MatchSimulator: React.FC<MatchSimulatorProps> = ({
  ratePct,
  appliedRatePct,
  onRateChange,
  onResetPreview,
  isApproved,
}) => {
  const sim = simulateDevon401k(ratePct);
  const fullMatchReached = ratePct >= HOUSEHOLD_CONSTANTS.devonMatchCapPct;
  const cashRunwayTight = sim.reserve12MoMonths < 5.2;
  const isDirtyPreview =
    !isApproved || (appliedRatePct !== null && Math.abs(ratePct - appliedRatePct) > 0.01);

  const maxAnnualBar = 35000;
  const currentTotalRet = sim.currentEmp + sim.currentMatch;
  const simTotalRet = sim.simEmp + sim.simMatch;

  const baseReservePct = Math.min(100, (sim.reserve12MoBase / 72000) * 100);
  const simReservePct = Math.min(100, (sim.reserve12MoSim / 72000) * 100);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Take-Home vs. Reserve Simulator
            {isDirtyPreview && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold normal-case tracking-normal text-amber-900 ring-1 ring-amber-300">
                <Info className="h-3.5 w-3.5 text-amber-700" />
                Preview only — not applied
              </span>
            )}
            {Math.abs(ratePct - (appliedRatePct ?? 6.0)) > 0.01 && (
              <button
                type="button"
                onClick={onResetPreview}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold normal-case tracking-normal text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3 w-3" />
                Reset preview
              </button>
            )}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Slide Devon’s 2027 <GlossaryTerm term="401(k)" /> election to test take-home pay vs. reserve trade-offs before changing payroll.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
          {PRESETS.map((preset) => {
            const active = Math.abs(ratePct - preset.rate) < 0.05;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onRateChange(preset.rate)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:text-teal-800'
                }`}
              >
                {preset.label} ({preset.rate}%)
              </button>
            );
          })}
        </div>
      </div>

      {/* Slider */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label htmlFor="devon-401k-slider" className="text-sm font-medium text-slate-700">
            Devon’s 2027 401(k) Contribution Rate
          </label>
          <div className="flex items-baseline gap-2">
            <span className="tabular-nums text-2xl font-bold text-slate-900">
              {ratePct.toFixed(1)}%
            </span>
            <span className="tabular-nums text-xs text-slate-500">
              ({fmtMoney(sim.simEmp)}/yr of ${HOUSEHOLD_CONSTANTS.irs401kLimit2026.toLocaleString()} cap)
            </span>
          </div>
        </div>

        <input
          id="devon-401k-slider"
          type="range"
          min={3.5}
          max={17.25}
          step={0.25}
          value={ratePct}
          onChange={(e) => onRateChange(parseFloat(e.target.value))}
          className="advisor-slider mt-3 w-full"
        />

        {/* Non-colliding tick labels on 390px mobile */}
        <div className="mt-2 grid grid-cols-3 gap-1 text-xs font-medium text-slate-500 tabular-nums">
          <span className="text-left">3.5% Now</span>
          <span className="text-center font-semibold text-teal-700">6.0% Match</span>
          <span className="text-right">17.25% Max</span>
        </div>
      </div>

      {/* 4 Live Simulation KPIs */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="text-xs font-medium text-slate-500">Biweekly Take-Home</div>
          <div
            className={`mt-1 tabular-nums text-lg font-bold ${
              sim.biweeklyTakeHomeChange < -250
                ? 'text-amber-700'
                : sim.biweeklyTakeHomeChange < 0
                ? 'text-slate-900'
                : 'text-slate-500'
            }`}
          >
            {sim.biweeklyTakeHomeChange === 0
              ? '$0'
              : `${fmtMoney(sim.biweeklyTakeHomeChange)} / ck`}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {fmtMoney(sim.monthlyTakeHomeChange)}/mo after 28.4% shield
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="text-xs font-medium text-slate-500">Recurring Match (2027+)</div>
          <div
            className={`mt-1 tabular-nums text-lg font-bold ${
              sim.deltaMatch > 0 ? 'text-teal-700' : 'text-amber-700'
            }`}
          >
            {fmtMoney(sim.deltaMatch, true)} / yr
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {sim.missedMatchRemaining > 0
              ? `${fmtMoney(sim.missedMatchRemaining)} still missed`
              : '100% of $8,520 match captured'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="text-xs font-medium text-slate-500">Annual Tax Deferral</div>
          <div className="mt-1 tabular-nums text-lg font-bold text-teal-700">
            {fmtMoney(sim.annualTaxDeferral, true)} / yr
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Pre-tax deferral (Fed 24% + CO 4.4%)
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="text-xs font-medium text-slate-500">10-Yr Retirement Delta</div>
          <div className="mt-1 tabular-nums text-lg font-bold text-indigo-700">
            {fmtMoney(sim.tenYearReserveDelta, true)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {sim.immediateLeverage > 0
              ? `${sim.immediateLeverage.toFixed(2)}× net-pay leverage @ 7% real`
              : 'Baseline path (no change)'}
          </div>
        </div>
      </div>

      {/* Visual Trade-off Comparison Bars */}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-teal-600" />
              Annual Devon 401(k) Inflow
            </span>
            <span className="tabular-nums text-teal-700">{fmtMoney(simTotalRet)} / yr</span>
          </div>

          <div className="mt-3 space-y-2.5">
            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>Current (3.5% + match)</span>
                <span className="tabular-nums font-medium text-slate-700">
                  {fmtMoney(currentTotalRet)}
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="bg-slate-400 transition-all duration-300"
                  style={{ width: `${(sim.currentEmp / maxAnnualBar) * 100}%` }}
                />
                <div
                  className="bg-slate-300 transition-all duration-300"
                  style={{ width: `${(sim.currentMatch / maxAnnualBar) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-600">
                <span className="font-medium">Simulated ({ratePct.toFixed(1)}% + match)</span>
                <span className="tabular-nums font-semibold text-teal-700">
                  {fmtMoney(simTotalRet)} ({fmtMoney(simTotalRet - currentTotalRet, true)})
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="bg-teal-600 transition-all duration-300"
                  style={{ width: `${(sim.simEmp / maxAnnualBar) * 100}%` }}
                />
                <div
                  className="bg-emerald-400 transition-all duration-300"
                  style={{ width: `${(sim.simMatch / maxAnnualBar) * 100}%` }}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> Employee (
                  {fmtMoney(sim.simEmp)})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Match (
                  {fmtMoney(sim.simMatch)})
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>12-Month Cash Reserve Runway</span>
            <span
              className={`tabular-nums ${cashRunwayTight ? 'text-amber-700' : 'text-slate-900'}`}
            >
              {sim.reserve12MoMonths.toFixed(1)} mo / {HOUSEHOLD_CONSTANTS.targetCashMonths.toFixed(1)}{' '}
              mo goal
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>Baseline Cash in 12 mo</span>
                <span className="tabular-nums font-medium text-slate-700">
                  {fmtMoney(sim.reserve12MoBase)} (6.0 mo)
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-slate-300 transition-all duration-300"
                  style={{ width: `${baseReservePct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-600">
                <span className="font-medium">Simulated Cash in 12 mo</span>
                <span className="tabular-nums font-semibold text-slate-800">
                  {fmtMoney(sim.reserve12MoSim)} ({sim.reserve12MoMonths.toFixed(1)} mo)
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full transition-all duration-300 ${
                    cashRunwayTight ? 'bg-amber-500' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${simReservePct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed">
            {cashRunwayTight ? (
              <>
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span className="text-amber-900">
                  At {ratePct.toFixed(1)}%, cash reserve build slows to{' '}
                  <strong>{sim.reserve12MoMonths.toFixed(1)} mo</strong>. Consider stepping to 6.0%
                  first until cash hits 6.0 mo.
                </span>
              </>
            ) : fullMatchReached ? (
              <>
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <span className="text-slate-600">
                  Captures 100% of employer match while growing liquid reserves to{' '}
                  <strong className="text-slate-800">{sim.reserve12MoMonths.toFixed(1)} months</strong>{' '}
                  in 12 months.
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span className="text-amber-900">
                  Still forfeiting {fmtMoney(sim.missedMatchRemaining)}/yr in per-paycheck employer
                  match.
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
