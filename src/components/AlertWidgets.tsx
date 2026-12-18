import React, { useState } from 'react';
import { DEPENDENT_CARE_CALC, SAFE_HARBOR_CALC, TLH_CALC } from '../lib/financialModel';
import { GlossaryTerm } from './GlossaryTerm';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileSpreadsheet,
  ShieldCheck,
} from 'lucide-react';

export const SafeHarborWidget: React.FC = () => {
  const pctBar = Math.min(100, (SAFE_HARBOR_CALC.ytdWithholding / SAFE_HARBOR_CALC.requiredSafeHarborAmount) * 100);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-700">
          <CalendarClock className="h-3.5 w-3.5" />
          IRS Form <GlossaryTerm term="1040-ES" /> · 110% High-Earner Safe Harbor
        </div>
        <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
          Q4 Deadline: {SAFE_HARBOR_CALC.dueDate}
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="text-xs text-slate-500">Required (110% of 2025 Tax)</div>
          <div className="mt-1 tabular-nums text-lg font-bold text-slate-900">
            ${SAFE_HARBOR_CALC.requiredSafeHarborAmount.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500">
            2025 AGI ${SAFE_HARBOR_CALC.priorYearAgi.toLocaleString()} &gt; $150k cap
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="text-xs text-slate-500">2026 YTD Withholding</div>
          <div className="mt-1 tabular-nums text-lg font-bold text-amber-700">
            ${SAFE_HARBOR_CALC.ytdWithholding.toLocaleString()} ({SAFE_HARBOR_CALC.ytdPctOfPriorYear}%)
          </div>
          <div className="text-xs text-slate-500">Short of 110% safe harbor</div>
        </div>

        <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3">
          <div className="text-xs font-semibold text-rose-800">Q4 Safe-Harbor Gap</div>
          <div className="mt-1 tabular-nums text-lg font-bold text-rose-700">
            ${SAFE_HARBOR_CALC.shortfall.toLocaleString()}
          </div>
          <div className="text-xs text-rose-800">
            Est. ~${SAFE_HARBOR_CALC.estimatedPenaltyAvoided} penalty risk avoided
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex justify-between text-xs font-medium text-slate-600 tabular-nums">
          <span>Withheld: {SAFE_HARBOR_CALC.ytdPctOfPriorYear}% of 2025 tax</span>
          <span className="font-semibold text-rose-700">Target: 110.0%</span>
        </div>
        <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-amber-500" style={{ width: `${pctBar}%` }} />
        </div>
      </div>
    </div>
  );
};

export const TaxCreditCompareWidget: React.FC = () => {
  const [selectedPlan, setSelectedPlan] = useState<'2026' | 'dcfsa'>('2026');

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
          <FileSpreadsheet className="h-3.5 w-3.5" />
          2026 Form 2441 vs. <GlossaryTerm term="OBBBA" /> $7,500 <GlossaryTerm term="DCFSA" />
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 self-start">
          <button
            type="button"
            onClick={() => setSelectedPlan('2026')}
            className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition ${
              selectedPlan === '2026'
                ? 'bg-teal-700 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2026 Filing (Form 2441)
          </button>
          <button
            type="button"
            onClick={() => setSelectedPlan('dcfsa')}
            className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition ${
              selectedPlan === 'dcfsa'
                ? 'bg-indigo-700 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Next Eligible Year ($7.5k DCFSA)
          </button>
        </div>
      </div>

      {selectedPlan === '2026' ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">2026 Ledger Childcare Spend</div>
            <div className="mt-1 tabular-nums text-lg font-bold text-slate-900">
              ${DEPENDENT_CARE_CALC.annualChildcareSpend.toLocaleString()}
            </div>
            <div className="text-xs text-slate-500">Oakridge Youth Care · EIN XX-XXX0482</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">Qualifying Cap (2 Kids)</div>
            <div className="mt-1 tabular-nums text-lg font-bold text-slate-900">
              ${DEPENDENT_CARE_CALC.form2441CapTwoKids.toLocaleString()} ×{' '}
              {DEPENDENT_CARE_CALC.form2441RatePct}%
            </div>
            <div className="text-xs text-slate-500">20% floor applies at $330k AGI</div>
          </div>
          <div className="rounded-lg border border-teal-200 bg-teal-50/60 p-3">
            <div className="text-xs font-semibold text-teal-800">2026 Direct Credit</div>
            <div className="mt-1 tabular-nums text-lg font-bold text-teal-700">
              +${DEPENDENT_CARE_CALC.form2441Credit2026.toLocaleString()}
            </div>
            <div className="text-xs text-teal-800">Claim on 2026 return (due Apr 15, 2027)</div>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="text-xs text-slate-500">Income Tax Savings (28.4%)</div>
              <div className="mt-1 tabular-nums text-lg font-bold text-slate-900">
                +${DEPENDENT_CARE_CALC.dcfsaIncomeTaxSavings.toLocaleString()}
              </div>
              <div className="text-xs text-slate-500">
                ${DEPENDENT_CARE_CALC.optimalDcfsaElection.toLocaleString()} election (OBBBA $
                {DEPENDENT_CARE_CALC.obbbaDcfsaLimit.toLocaleString()} cap)
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="text-xs text-slate-500">
                <GlossaryTerm term="FICA" /> Savings (7.65%)
              </div>
              <div className="mt-1 tabular-nums text-lg font-bold text-slate-900">
                +${DEPENDENT_CARE_CALC.dcfsaFicaSavings.toLocaleString()}
              </div>
              <div className="text-xs text-slate-500">Via Devon ($142k &lt; SS wage cap)</div>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-3">
              <div className="text-xs font-semibold text-indigo-800">Total Annual Savings</div>
              <div className="mt-1 tabular-nums text-lg font-bold text-indigo-700">
                +${DEPENDENT_CARE_CALC.dcfsaTotalSavings.toLocaleString()} / yr
              </div>
              <div className="text-xs text-indigo-800">
                +${DEPENDENT_CARE_CALC.incrementalOverForm2441.toLocaleString()}/yr vs. Form 2441
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-lg bg-amber-50/80 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200/80">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Enrollment timing:</strong> Because 2027 employer open enrollment has closed
              as of Jan 2027, mid-year enrollment requires a <GlossaryTerm term="QLE" />. Otherwise,
              MoneyAdvisor keeps this queued for <strong>Nov 2027 open enrollment (2028 plan year)</strong>.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export const TlhSwapWidget: React.FC = () => {
  const accounts = [
    { name: 'Joint Taxable', status: 'Pause VXUS DRIP first', warn: true },
    { name: 'Roth IRA (PRT-04)', status: 'Auto-routed to IXUS (safe)', warn: false },
    { name: 'Maya 401(k)', status: '0 VXUS buys (30d)', warn: false },
    { name: 'Devon 401(k)', status: '0 VXUS buys (30d)', warn: false },
    { name: 'Devon Trad IRA', status: '0 VXUS buys (30d)', warn: false },
    { name: 'Family HSA', status: '0 VXUS buys (30d)', warn: false },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          <GlossaryTerm term="TLH" /> Lot Blueprint &amp; Cross-Alert Wash-Sale Guard
        </div>
        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
          Rev. Rul. 2008-5 Protected
        </span>
      </div>

      {/* Swap Flow */}
      <div className="mt-3 flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
        <div className="flex-1 rounded-lg border border-rose-200 bg-white p-3">
          <div className="flex items-center justify-between">
            <span className="rounded bg-rose-50 px-2 py-0.5 text-[11px] font-bold uppercase text-rose-700">
              Sell (<GlossaryTerm term="SpecID" />)
            </span>
            <span className="font-mono-code text-xs text-slate-500">Lot #{TLH_CALC.lotId}</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-base font-bold text-slate-900">{TLH_CALC.sellTicker}</span>
            <span className="tabular-nums text-sm font-bold text-rose-700">
              -${TLH_CALC.absLoss.toLocaleString()} ST Loss
            </span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {TLH_CALC.shares} sh · ${TLH_CALC.costBasisPerShare.toFixed(2)} → $
            {TLH_CALC.currentPrice.toFixed(2)} · FTSE ex-US
          </div>
        </div>

        <div className="flex justify-center">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500">
            <ArrowRight className="h-4 w-4 rotate-90 sm:rotate-0" />
          </div>
        </div>

        <div className="flex-1 rounded-lg border border-teal-200 bg-white p-3">
          <div className="flex items-center justify-between">
            <span className="rounded bg-teal-50 px-2 py-0.5 text-[11px] font-bold uppercase text-teal-700">
              Buy Replacement
            </span>
            <span className="text-xs font-medium text-teal-700">0.99 Correlation</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-base font-bold text-slate-900">{TLH_CALC.replacementTicker}</span>
            <span className="tabular-nums text-sm font-bold text-teal-700">
              ~${TLH_CALC.marketValue.toLocaleString()}
            </span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            0.07% ER · MSCI ACWI ex-USA IMI (Distinct Index)
          </div>
        </div>
      </div>

      {/* Deferral Math Summary */}
      <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 tabular-nums">
        <strong>Tax deferral math (assuming $0 other realized gains):</strong> $
        {TLH_CALC.currentYearDeduction.toLocaleString()} ordinary-income cap × 28.4% ={' '}
        <strong className="text-teal-700">≈${TLH_CALC.currentYearTaxDeferral}</strong> this year +{' '}
        <strong>${TLH_CALC.carryforwardLoss.toLocaleString()}</strong> short-term loss carryforward.
        (Replacement lot carries lower basis.)
      </div>

      {/* 6-Account Wash-Sale Matrix */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {accounts.map((acc) => (
          <div
            key={acc.name}
            className={`flex items-start gap-2 rounded-md border px-2.5 py-2 text-xs ${
              acc.warn
                ? 'border-amber-200 bg-amber-50/80 text-amber-900'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {acc.warn ? (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
            )}
            <div className="min-w-0">
              <div className="truncate font-semibold text-slate-800">{acc.name}</div>
              <div className="truncate text-[11px]">{acc.status}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
