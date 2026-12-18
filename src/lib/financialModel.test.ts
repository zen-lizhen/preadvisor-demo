import { describe, expect, it } from 'vitest';
import {
  BASELINE_HOUSEHOLD_RETIREMENT,
  CO_529_TAX_SAVINGS,
  DEPENDENT_CARE_CALC,
  detectWashSaleConflict,
  HOUSEHOLD_CONSTANTS,
  MAYA_401K_EMPLOYEE,
  NVDA_TRIM_STACKED_TAX,
  PHASE1AB_DRAWDOWN_SAVINGS,
  PORTFOLIO_CURRENT,
  PORTFOLIO_PHASE1A,
  PORTFOLIO_PHASE1AB,
  PRIOR_CASH_SWEEP_GAIN,
  SAFE_HARBOR_CALC,
  simulateDevon401k,
  TARGET_HOUSEHOLD_RETIREMENT,
  TLH_CALC,
  TOTAL_PORTFOLIO_VALUE,
} from './financialModel';

describe('MoneyAdvisor Financial Model (Single Source of Truth)', () => {
  it('reconciles Maya 401(k), cash sweep, and 529 figures exactly', () => {
    expect(MAYA_401K_EMPLOYEE).toBe(24440); // 13% * $188,000
    expect(PRIOR_CASH_SWEEP_GAIN).toBe(1743); // $42,000 * (4.35% - 0.20%)
    expect(CO_529_TAX_SAVINGS).toBe(211); // $4,800 * 4.4%
    expect(BASELINE_HOUSEHOLD_RETIREMENT).toBe(41900);
    expect(TARGET_HOUSEHOLD_RETIREMENT).toBe(49000);
  });

  it('computes Devon 401(k) 6.0% match capture and cashflow impact accurately', () => {
    const sim = simulateDevon401k(6.0);
    expect(sim.currentEmp).toBe(4970);
    expect(sim.simEmp).toBe(8520);
    expect(sim.deltaMatch).toBe(3550);
    expect(sim.missedMatchRemaining).toBe(0);
    expect(sim.annualTaxDeferral).toBe(1008); // $3,550 * 28.4%
    expect(sim.biweeklyTakeHomeChange).toBe(-98);
    expect(sim.reserve12MoMonths).toBe(5.8);
    expect(sim.tenYearReserveDelta).toBeGreaterThan(98000);
  });

  it('flags 110% safe-harbor shortfall when prior-year AGI > $150k', () => {
    expect(SAFE_HARBOR_CALC.requiredSafeHarborPct).toBe(110);
    expect(SAFE_HARBOR_CALC.requiredSafeHarborAmount).toBe(63800);
    expect(SAFE_HARBOR_CALC.ytdPctOfPriorYear).toBe(104.0);
    expect(SAFE_HARBOR_CALC.shortfall).toBe(3480);
    expect(SAFE_HARBOR_CALC.estimatedPenaltyAvoided).toBeGreaterThan(150);
  });

  it('uses OBBBA $7,500 DCFSA limit and includes FICA savings on Devon payroll', () => {
    expect(DEPENDENT_CARE_CALC.form2441Credit2026).toBe(1200);
    expect(DEPENDENT_CARE_CALC.obbbaDcfsaLimit).toBe(7500);
    expect(DEPENDENT_CARE_CALC.optimalDcfsaElection).toBe(7400);
    expect(DEPENDENT_CARE_CALC.dcfsaIncomeTaxSavings).toBe(2102);
    expect(DEPENDENT_CARE_CALC.dcfsaFicaSavings).toBe(566);
    expect(DEPENDENT_CARE_CALC.dcfsaTotalSavings).toBe(2668);
    expect(DEPENDENT_CARE_CALC.incrementalOverForm2441).toBe(1468);
  });

  it('computes TLH $3,000 ordinary offset + carryforward and detects Rev. Rul. 2008-5 IRA wash-sale conflict', () => {
    expect(TLH_CALC.unrealizedLoss).toBe(-4847);
    expect(TLH_CALC.currentYearDeduction).toBe(3000);
    expect(TLH_CALC.carryforwardLoss).toBe(1847);
    expect(TLH_CALC.currentYearTaxDeferral).toBe(852); // $3,000 * 28.4%

    const conflict = detectWashSaleConflict('VXUS', [
      { alertCode: 'PRT-04', account: 'Roth IRA', isIra: true, ticker: 'VXUS', amount: 20000 },
    ]);
    expect(conflict.hasConflict).toBe(true);
    expect(conflict.hasPermanentIraConflict).toBe(true);

    const resolved = detectWashSaleConflict('VXUS', [
      { alertCode: 'PRT-04', account: 'Roth IRA', isIra: true, ticker: 'IXUS', amount: 20000 },
    ]);
    expect(resolved.hasConflict).toBe(false);
  });

  it('computes ETF look-through and multi-phase rebalance honestly without claiming full cap compliance prematurely', () => {
    expect(TOTAL_PORTFOLIO_VALUE).toBe(475000);

    const nvdaCurrent = PORTFOLIO_CURRENT.breakdown.find((b) => b.ticker === 'NVDA')!;
    const aaplCurrent = PORTFOLIO_CURRENT.breakdown.find((b) => b.ticker === 'AAPL')!;
    expect(nvdaCurrent.totalPct).toBeCloseTo(11.3, 1);
    expect(aaplCurrent.totalPct).toBeCloseTo(9.5, 1);
    expect(PORTFOLIO_CURRENT.top3CombinedPct).toBeCloseTo(26.8, 1);
    expect(PORTFOLIO_CURRENT.fullyInPolicy).toBe(false);

    // Phase 1a (Roth IRA $50k VGT -> $30k VTI + $20k IXUS, $0 tax)
    const nvda1a = PORTFOLIO_PHASE1A.breakdown.find((b) => b.ticker === 'NVDA')!;
    expect(nvda1a.totalPct).toBeCloseTo(10.1, 1);
    expect(PORTFOLIO_PHASE1A.estimatedTaxCost).toBe(0);
    expect(PORTFOLIO_PHASE1A.fullyInPolicy).toBe(false);

    // Phase 1a + 1b (+ $12k NVDA direct trim at 23.2% stacked LTCG+NIIT+CO)
    const nvda1ab = PORTFOLIO_PHASE1AB.breakdown.find((b) => b.ticker === 'NVDA')!;
    const aapl1ab = PORTFOLIO_PHASE1AB.breakdown.find((b) => b.ticker === 'AAPL')!;
    expect(nvda1ab.totalPct).toBeCloseTo(7.6, 1);
    expect(aapl1ab.totalPct).toBeCloseTo(8.2, 1);
    expect(PORTFOLIO_PHASE1AB.fullyInPolicy).toBe(false); // Honest: Phase 2 still needed!
    expect(HOUSEHOLD_CONSTANTS.stackedLtcgRate).toBeCloseTo(0.232, 3);
    expect(NVDA_TRIM_STACKED_TAX).toBe(1758);
    expect(PHASE1AB_DRAWDOWN_SAVINGS).toBeGreaterThan(14000);
  });
});
