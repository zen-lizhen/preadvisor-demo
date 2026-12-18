/**
 * Single source of truth for all MoneyAdvisor demo calculations.
 * Every figure rendered in KPIs, alerts, simulators, charts, and briefs
 * is derived here and verified by unit tests in financialModel.test.ts.
 */

export const HOUSEHOLD_CONSTANTS = {
  names: 'Maya & Devon Patel',
  filingStatus: 'Married Filing Jointly (MFJ)',
  location: 'Denver, CO',
  scopeLabel: 'US Households · Federal + Colorado · 2026 Filing / 2027 Planning',
  snapshotDate: 'Jan 6, 2027',
  snapshotTimeLabel: 'Jan 6, 2027 · 08:42 AM MT',
  dependents: 2,
  mayaSalary: 188000,
  maya401kPct: 13.0, // 13% * $188,000 = $24,440 (vs $24,500 IRS 2026 cap)
  mayaEmployerMatchPct: 4.0, // $7,520
  devonSalary: 142000,
  devonCurrent401kPct: 3.5, // $4,970
  devonMatchCapPct: 6.0, // $8,520
  irs401kLimit2026: 24500,
  irsHsaFamilyLimit2026: 8750,
  payPeriods: 26,
  federalMarginalRate: 0.24,
  stateMarginalRate: 0.044, // Colorado flat income tax
  combinedIncomeTaxRate: 0.284,
  ficaRate: 0.0765, // Devon's $142k W-2 is below Social Security wage base
  federalLtcgRate: 0.15,
  niitRate: 0.038, // MAGI $330k > $250k MFJ threshold
  stackedLtcgRate: 0.232, // 15.0% Fed LTCG + 3.8% NIIT + 4.4% CO
  monthlyEssentialSpend: 12000,
  liquidCashReserve: 54000,
  targetCashMonths: 6.0,
  monthlyCashSavingsRate: 1500,
  expectedRealReturn: 0.07,
  projectionYears: 10,
  priorCashSweepPrincipal: 42000,
  priorCheckingApy: 0.002,
  treasuryMmfApy: 0.0435,
  co529Contribution: 4800,
  ledgerVersion: 'mifo v0.9.4 (local-first)',
  rulesVersion: 'US-Tax-Rules 2027.01 (OBBBA updated)',
};

export const COMBINED_INCOME =
  HOUSEHOLD_CONSTANTS.mayaSalary + HOUSEHOLD_CONSTANTS.devonSalary;

export const MAYA_401K_EMPLOYEE = Math.round(
  (HOUSEHOLD_CONSTANTS.mayaSalary * HOUSEHOLD_CONSTANTS.maya401kPct) / 100
); // $24,440

export const MAYA_401K_MATCH = Math.round(
  (HOUSEHOLD_CONSTANTS.mayaSalary * HOUSEHOLD_CONSTANTS.mayaEmployerMatchPct) / 100
); // $7,520

export const PRIOR_CASH_SWEEP_GAIN = Math.round(
  HOUSEHOLD_CONSTANTS.priorCashSweepPrincipal *
    (HOUSEHOLD_CONSTANTS.treasuryMmfApy - HOUSEHOLD_CONSTANTS.priorCheckingApy)
); // $1,743

export const CO_529_TAX_SAVINGS = Math.round(
  HOUSEHOLD_CONSTANTS.co529Contribution * HOUSEHOLD_CONSTANTS.stateMarginalRate
); // $211

export const TARGET_CASH_RESERVE =
  HOUSEHOLD_CONSTANTS.monthlyEssentialSpend * HOUSEHOLD_CONSTANTS.targetCashMonths; // $72,000

export const CURRENT_CASH_MONTHS =
  HOUSEHOLD_CONSTANTS.liquidCashReserve / HOUSEHOLD_CONSTANTS.monthlyEssentialSpend; // 4.5

/**
 * 1. Devon 401(k) Match Shortfall Simulator (BEN-01)
 */
export function simulateDevon401k(ratePct: number) {
  const {
    devonSalary,
    payPeriods,
    devonCurrent401kPct,
    devonMatchCapPct,
    irs401kLimit2026,
    combinedIncomeTaxRate,
    expectedRealReturn,
    projectionYears,
    monthlyCashSavingsRate,
    liquidCashReserve,
    monthlyEssentialSpend,
  } = HOUSEHOLD_CONSTANTS;

  const clampedRate = Math.max(devonCurrent401kPct, Math.min(17.25, ratePct));
  const currentEmp = Math.min(irs401kLimit2026, (devonSalary * devonCurrent401kPct) / 100);
  const simEmp = Math.min(irs401kLimit2026, (devonSalary * clampedRate) / 100);
  const deltaEmp = Math.max(0, simEmp - currentEmp);

  const currentMatch = (devonSalary * Math.min(devonCurrent401kPct, devonMatchCapPct)) / 100;
  const simMatch = (devonSalary * Math.min(clampedRate, devonMatchCapPct)) / 100;
  const deltaMatch = Math.max(0, simMatch - currentMatch);
  const missedMatchRemaining = Math.max(0, (devonSalary * devonMatchCapPct) / 100 - simMatch);

  const annualTaxDeferral = deltaEmp * combinedIncomeTaxRate;
  const annualTakeHomeReduction = deltaEmp - annualTaxDeferral;
  const biweeklyTakeHomeChange = -(annualTakeHomeReduction / payPeriods);
  const monthlyTakeHomeChange = -(annualTakeHomeReduction / 12);

  const totalAnnualAddedRetirement = deltaEmp + deltaMatch;
  const fvFactor = (Math.pow(1 + expectedRealReturn, projectionYears) - 1) / expectedRealReturn;
  const tenYearReserveDelta = totalAnnualAddedRetirement * fvFactor;

  const baseAnnualCashSaved = monthlyCashSavingsRate * 12;
  const adjustedAnnualCashSaved = Math.max(0, baseAnnualCashSaved - annualTakeHomeReduction);
  const reserve12MoBase = liquidCashReserve + baseAnnualCashSaved;
  const reserve12MoSim = liquidCashReserve + adjustedAnnualCashSaved;
  const reserve12MoMonths = reserve12MoSim / monthlyEssentialSpend;

  const immediateLeverage =
    annualTakeHomeReduction > 0 ? totalAnnualAddedRetirement / annualTakeHomeReduction : 0;

  return {
    ratePct: clampedRate,
    currentEmp: Math.round(currentEmp),
    simEmp: Math.round(simEmp),
    deltaEmp: Math.round(deltaEmp),
    currentMatch: Math.round(currentMatch),
    simMatch: Math.round(simMatch),
    deltaMatch: Math.round(deltaMatch),
    missedMatchRemaining: Math.round(missedMatchRemaining),
    annualTaxDeferral: Math.round(annualTaxDeferral),
    annualTakeHomeReduction: Math.round(annualTakeHomeReduction),
    biweeklyTakeHomeChange: Math.round(biweeklyTakeHomeChange),
    monthlyTakeHomeChange: Math.round(monthlyTakeHomeChange),
    totalAnnualAddedRetirement: Math.round(totalAnnualAddedRetirement),
    tenYearReserveDelta: Math.round(tenYearReserveDelta),
    reserve12MoBase: Math.round(reserve12MoBase),
    reserve12MoSim: Math.round(reserve12MoSim),
    reserve12MoMonths: Number(reserve12MoMonths.toFixed(1)),
    immediateLeverage: Number(immediateLeverage.toFixed(2)),
  };
}

export const RECOMMENDED_401K_SIM = simulateDevon401k(6.0);
export const BASELINE_HOUSEHOLD_RETIREMENT =
  MAYA_401K_EMPLOYEE +
  MAYA_401K_MATCH +
  RECOMMENDED_401K_SIM.currentEmp +
  RECOMMENDED_401K_SIM.currentMatch; // $41,900
export const TARGET_HOUSEHOLD_RETIREMENT =
  BASELINE_HOUSEHOLD_RETIREMENT + RECOMMENDED_401K_SIM.totalAnnualAddedRetirement; // $49,000

/**
 * 2. 2026 Safe-Harbor Estimated Tax Check (TAX-01 — Due Jan 15, 2027)
 * Prior-year AGI > $150,000 MFJ requires 110% of prior-year tax (IRS Form 1040-ES).
 */
export function computeSafeHarbor() {
  const priorYearAgi = 315000;
  const priorYearTax = 58000;
  const requiredSafeHarborRate = priorYearAgi > 150000 ? 1.1 : 1.0;
  const requiredSafeHarborAmount = Math.round(priorYearTax * requiredSafeHarborRate); // $63,800
  const ytdWithholding = 60320; // 104.0%
  const ytdPctOfPriorYear = Number(((ytdWithholding / priorYearTax) * 100).toFixed(1));
  const shortfall = Math.max(0, requiredSafeHarborAmount - ytdWithholding); // $3,480
  // Illustrative IRS annualized underpayment rate (~7% over ~3 quarters weighted)
  const estimatedPenaltyAvoided = Math.round(shortfall * 0.07 * 0.75); // $183

  return {
    priorYearAgi,
    priorYearTax,
    requiredSafeHarborPct: Math.round(requiredSafeHarborRate * 100),
    requiredSafeHarborAmount,
    ytdWithholding,
    ytdPctOfPriorYear,
    shortfall,
    estimatedPenaltyAvoided,
    dueDate: 'Jan 15, 2027',
  };
}

export const SAFE_HARBOR_CALC = computeSafeHarbor();

/**
 * 3. Dependent Care Credit (Form 2441) vs OBBBA $7,500 DCFSA (TAX-02)
 * H.R. 1 (OBBBA) raised the DCFSA limit to $7,500 for plan years after Dec 31, 2025.
 * High earners ($330k AGI) remain at the 20% Form 2441 credit floor on $6,000 (2 dependents).
 */
export function computeDependentCareComparison() {
  const annualChildcareSpend = 7400;
  const form2441CapTwoKids = 6000;
  const form2441Rate = 0.2;
  const form2441Credit2026 = Math.round(
    Math.min(annualChildcareSpend, form2441CapTwoKids) * form2441Rate
  ); // $1,200

  const obbbaDcfsaLimit = 7500;
  const optimalDcfsaElection = Math.min(annualChildcareSpend, obbbaDcfsaLimit); // $7,400
  const dcfsaIncomeTaxSavings = Math.round(
    optimalDcfsaElection * HOUSEHOLD_CONSTANTS.combinedIncomeTaxRate
  ); // $2,102
  const dcfsaFicaSavings = Math.round(optimalDcfsaElection * HOUSEHOLD_CONSTANTS.ficaRate); // $566
  const dcfsaTotalSavings = dcfsaIncomeTaxSavings + dcfsaFicaSavings; // $2,668
  const incrementalOverForm2441 = dcfsaTotalSavings - form2441Credit2026; // +$1,468

  return {
    annualChildcareSpend,
    form2441CapTwoKids,
    form2441RatePct: Math.round(form2441Rate * 100),
    form2441Credit2026,
    obbbaDcfsaLimit,
    optimalDcfsaElection,
    dcfsaIncomeTaxSavings,
    dcfsaFicaSavings,
    dcfsaTotalSavings,
    incrementalOverForm2441,
  };
}

export const DEPENDENT_CARE_CALC = computeDependentCareComparison();

/**
 * 4. Tax-Loss Harvest Candidate + Cross-Alert Rev. Rul. 2008-5 Wash-Sale Guard (PRT-03)
 */
export interface PlannedBuyOrder {
  alertCode: string;
  account: string;
  isIra: boolean;
  ticker: string;
  amount: number;
}

export function detectWashSaleConflict(sellTicker: string, plannedBuys: PlannedBuyOrder[]) {
  const conflicts = plannedBuys.filter((order) => order.ticker === sellTicker);
  const hasPermanentIraConflict = conflicts.some((c) => c.isIra);
  return {
    hasConflict: conflicts.length > 0,
    hasPermanentIraConflict,
    conflicts,
  };
}

export function computeTlhAnalysis() {
  const shares = 655;
  const costBasisPerShare = 64.8;
  const currentPrice = 57.4;
  const totalBasis = Math.round(shares * costBasisPerShare); // $42,444
  const marketValue = Math.round(shares * currentPrice); // $37,597
  const unrealizedLoss = marketValue - totalBasis; // -$4,847
  const absLoss = Math.abs(unrealizedLoss);
  const ordinaryIncomeCap = 3000;
  const currentYearDeduction = Math.min(absLoss, ordinaryIncomeCap); // $3,000
  const carryforwardLoss = Math.max(0, absLoss - ordinaryIncomeCap); // $1,847
  const currentYearTaxDeferral = Math.round(
    currentYearDeduction * HOUSEHOLD_CONSTANTS.combinedIncomeTaxRate
  ); // $852

  return {
    lotId: 'TLH-4418',
    sellTicker: 'VXUS',
    replacementTicker: 'IXUS',
    shares,
    costBasisPerShare,
    currentPrice,
    totalBasis,
    marketValue,
    unrealizedLoss,
    absLoss,
    currentYearDeduction,
    carryforwardLoss,
    currentYearTaxDeferral,
  };
}

export const TLH_CALC = computeTlhAnalysis();

/**
 * 5. Portfolio Look-Through Concentration & Rebalance Engine (PRT-04)
 * All surface weights, look-through issuer breakdowns, tech sector weights,
 * stress tests, and stacked LTCG taxes are computed programmatically here.
 */
export type HoldingTicker = 'VTI' | 'QQQ' | 'VGT' | 'VXUS' | 'IXUS' | 'NVDA' | 'AAPL' | 'BND';

export interface PortfolioHolding {
  ticker: HoldingTicker;
  name: string;
  account: string;
  value: number;
  category: 'Broad US' | 'Growth / Tech' | 'International' | 'Direct Equity' | 'Fixed Income';
  color: string;
}

export const INITIAL_HOLDINGS: PortfolioHolding[] = [
  {
    ticker: 'VTI',
    name: 'Vanguard Total Stock Market ETF',
    account: 'Joint Taxable + 401(k)',
    value: 180500,
    category: 'Broad US',
    color: '#0f766e',
  },
  {
    ticker: 'QQQ',
    name: 'Invesco Nasdaq-100 ETF',
    account: 'Joint Taxable',
    value: 104500,
    category: 'Growth / Tech',
    color: '#2563eb',
  },
  {
    ticker: 'VXUS',
    name: 'Vanguard Total International ETF',
    account: 'Joint Taxable + Trad IRA',
    value: 76000,
    category: 'International',
    color: '#64748b',
  },
  {
    ticker: 'VGT',
    name: 'Vanguard Information Tech ETF',
    account: 'Roth IRA',
    value: 66500,
    category: 'Growth / Tech',
    color: '#4f46e5',
  },
  {
    ticker: 'NVDA',
    name: 'NVIDIA Corp. (Legacy RSU)',
    account: 'Joint Taxable',
    value: 23750,
    category: 'Direct Equity',
    color: '#d97706',
  },
  {
    ticker: 'AAPL',
    name: 'Apple Inc. (Legacy ESPP)',
    account: 'Joint Taxable',
    value: 14250,
    category: 'Direct Equity',
    color: '#ea580c',
  },
  {
    ticker: 'BND',
    name: 'Vanguard Total Bond Market ETF',
    account: 'Traditional IRA',
    value: 9500,
    category: 'Fixed Income',
    color: '#94a3b8',
  },
];

export const TOTAL_PORTFOLIO_VALUE = INITIAL_HOLDINGS.reduce((sum, h) => sum + h.value, 0); // $475,000

export type TrackedIssuer = 'NVDA' | 'AAPL' | 'MSFT' | 'AVGO' | 'AMZN' | 'META';

export const ISSUER_METADATA: Record<
  TrackedIssuer,
  { company: string; sector: string; policyCapPct: number }
> = {
  NVDA: { company: 'NVIDIA Corp.', sector: 'Information Technology', policyCapPct: 6.0 },
  AAPL: { company: 'Apple Inc.', sector: 'Information Technology', policyCapPct: 6.0 },
  MSFT: { company: 'Microsoft Corp.', sector: 'Information Technology', policyCapPct: 6.0 },
  AVGO: { company: 'Broadcom Inc.', sector: 'Information Technology', policyCapPct: 6.0 },
  AMZN: { company: 'Amazon.com Inc.', sector: 'Consumer Discretionary', policyCapPct: 6.0 },
  META: { company: 'Meta Platforms Inc.', sector: 'Communication Services', policyCapPct: 6.0 },
};

// Underlying constituent weights (decimal) inside each ETF/direct holding
const CONSTITUENT_WEIGHTS: Record<HoldingTicker, Partial<Record<TrackedIssuer, number>>> = {
  VTI: { NVDA: 0.061, AAPL: 0.063, MSFT: 0.058, AVGO: 0.024, AMZN: 0.039, META: 0.029 },
  QQQ: { NVDA: 0.086, AAPL: 0.086, MSFT: 0.082, AVGO: 0.05, AMZN: 0.055, META: 0.045 },
  VGT: { NVDA: 0.15, AAPL: 0.157, MSFT: 0.143, AVGO: 0.086 },
  VXUS: {},
  IXUS: {},
  NVDA: { NVDA: 1.0 },
  AAPL: { AAPL: 1.0 },
  BND: {},
};

// Info Tech sector share inside each holding
const TECH_SECTOR_WEIGHT: Record<HoldingTicker, number> = {
  VTI: 0.315,
  QQQ: 0.51,
  VGT: 0.98,
  VXUS: 0.135,
  IXUS: 0.135,
  NVDA: 1.0,
  AAPL: 1.0,
  BND: 0.0,
};

export type RebalanceScenario = 'current' | 'phase1a' | 'phase1ab';

export interface ComputedIssuerBreakdown {
  ticker: TrackedIssuer;
  company: string;
  sector: string;
  policyCapPct: number;
  directPct: number;
  vtiPct: number;
  qqqPct: number;
  vgtPct: number;
  totalPct: number;
  dollars: number;
  overCap: boolean;
}

export const NVDA_TRIM_AMOUNT = 12000;
export const NVDA_COST_BASIS_RATIO = 0.3684; // ~$8,750 basis on $23,750 lot -> 63.16% embedded LTCG
export const NVDA_TRIM_EST_GAIN = Math.round(NVDA_TRIM_AMOUNT * (1 - NVDA_COST_BASIS_RATIO)); // $7,579
export const NVDA_TRIM_STACKED_TAX = Math.round(
  NVDA_TRIM_EST_GAIN * HOUSEHOLD_CONSTANTS.stackedLtcgRate
); // $1,758 at 23.2% (15% Fed + 3.8% NIIT + 4.4% CO)

function getScenarioHoldingValues(scenario: RebalanceScenario): Record<HoldingTicker, number> {
  const base: Record<HoldingTicker, number> = {
    VTI: 180500,
    QQQ: 104500,
    VXUS: 76000,
    IXUS: 0,
    VGT: 66500,
    NVDA: 23750,
    AAPL: 14250,
    BND: 9500,
  };

  if (scenario === 'phase1a' || scenario === 'phase1ab') {
    // Rotate $50,000 of VGT inside Roth IRA -> $30,000 VTI + $20,000 IXUS ($0 tax, wash-sale safe!)
    base.VGT -= 50000;
    base.VTI += 30000;
    base.IXUS += 20000;
  }

  if (scenario === 'phase1ab') {
    // Optional Phase 1b: Trim $12,000 direct NVDA RSU in taxable -> $12,000 IXUS
    base.NVDA -= NVDA_TRIM_AMOUNT;
    base.IXUS += NVDA_TRIM_AMOUNT;
  }

  return base;
}

export function computePortfolioLookthrough(scenario: RebalanceScenario) {
  const values = getScenarioHoldingValues(scenario);
  const totalValue = Object.values(values).reduce((s, v) => s + v, 0);
  const issuers: TrackedIssuer[] = ['NVDA', 'AAPL', 'MSFT', 'AVGO', 'AMZN', 'META'];

  const breakdown: ComputedIssuerBreakdown[] = issuers.map((issuer) => {
    const directDollars =
      (issuer === 'NVDA' ? values.NVDA : issuer === 'AAPL' ? values.AAPL : 0) * 1.0;
    const vtiDollars = values.VTI * (CONSTITUENT_WEIGHTS.VTI[issuer] ?? 0);
    const qqqDollars = values.QQQ * (CONSTITUENT_WEIGHTS.QQQ[issuer] ?? 0);
    const vgtDollars = values.VGT * (CONSTITUENT_WEIGHTS.VGT[issuer] ?? 0);
    const totalDollars = directDollars + vtiDollars + qqqDollars + vgtDollars;

    const toPct = (d: number) => Number(((d / totalValue) * 100).toFixed(1));
    const totalPct = Number(((totalDollars / totalValue) * 100).toFixed(1));

    return {
      ticker: issuer,
      company: ISSUER_METADATA[issuer].company,
      sector: ISSUER_METADATA[issuer].sector,
      policyCapPct: ISSUER_METADATA[issuer].policyCapPct,
      directPct: toPct(directDollars),
      vtiPct: toPct(vtiDollars),
      qqqPct: toPct(qqqDollars),
      vgtPct: toPct(vgtDollars),
      totalPct,
      dollars: Math.round(totalDollars),
      overCap: totalPct > ISSUER_METADATA[issuer].policyCapPct,
    };
  });

  const techDollars = (Object.keys(values) as HoldingTicker[]).reduce(
    (sum, t) => sum + values[t] * TECH_SECTOR_WEIGHT[t],
    0
  );
  const techSectorPct = Number(((techDollars / totalValue) * 100).toFixed(1));
  const techDrawdown30Pct = Math.round(techDollars * 0.3);

  const top3CombinedPct = Number(
    breakdown
      .slice(0, 3)
      .reduce((sum, item) => sum + item.totalPct, 0)
      .toFixed(1)
  );

  const issuersStillOverCap = breakdown.filter((b) => b.overCap).map((b) => b.ticker);
  const estimatedTaxCost = scenario === 'phase1ab' ? NVDA_TRIM_STACKED_TAX : 0;

  return {
    scenario,
    totalValue,
    breakdown,
    top3CombinedPct,
    techSectorPct,
    techSectorCapPct: 28.0,
    techDrawdown30Pct,
    issuersStillOverCap,
    fullyInPolicy: issuersStillOverCap.length === 0 && techSectorPct <= 28.0,
    estimatedTaxCost,
  };
}

export const PORTFOLIO_CURRENT = computePortfolioLookthrough('current');
export const PORTFOLIO_PHASE1A = computePortfolioLookthrough('phase1a');
export const PORTFOLIO_PHASE1AB = computePortfolioLookthrough('phase1ab');

export const PHASE1AB_DRAWDOWN_SAVINGS =
  PORTFOLIO_CURRENT.techDrawdown30Pct - PORTFOLIO_PHASE1AB.techDrawdown30Pct;
export const PHASE1A_DRAWDOWN_SAVINGS =
  PORTFOLIO_CURRENT.techDrawdown30Pct - PORTFOLIO_PHASE1A.techDrawdown30Pct;
