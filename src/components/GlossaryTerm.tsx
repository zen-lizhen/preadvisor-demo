import React, { useState } from 'react';

export const GLOSSARY: Record<string, string> = {
  '401(k)': 'US employer-sponsored retirement plan with tax-advantaged payroll deferrals and optional employer matching.',
  CPA: 'Certified Public Accountant — licensed US tax and accounting professional.',
  'CFP®': 'CERTIFIED FINANCIAL PLANNER™ — licensed personal financial planning professional.',
  DCFSA: 'Dependent Care Flexible Spending Account — pre-tax payroll account for eligible childcare (limit raised to $7,500 under OBBBA).',
  IPS: 'Investment Policy Statement — household risk rules such as single-stock and sector caps.',
  TLH: 'Tax-Loss Harvesting — selling an investment at a loss to offset taxable gains or up to $3,000 of ordinary income while staying invested.',
  'tax-loss harvest':
    'Selling an investment at a loss to offset taxable gains or up to $3,000 of ordinary income, then buying a non-substantially-identical replacement to stay invested.',
  'ETF look-through':
    'Expanding index funds and ETFs into their underlying individual stocks and sectors to reveal hidden overlap across accounts.',
  SpecID: 'Specific Identification — selecting an exact share lot to sell so you control which cost basis is realized.',
  DRIP: 'Dividend Reinvestment Plan — automatic reinvestment of dividends into shares, which can accidentally trigger a 30-day wash sale.',
  RSU: 'Restricted Stock Unit — employer stock compensation that vests over time and often creates single-stock concentration.',
  ESPP: 'Employee Stock Purchase Plan — payroll program to buy employer shares, often at a discount.',
  MFJ: 'Married Filing Jointly — US federal tax filing status for married couples.',
  SPD: 'Summary Plan Description — official employer document defining 401(k) match formulas, true-up rules, and vesting.',
  LTCG: 'Long-Term Capital Gains — gains on assets held over 1 year, taxed at preferential federal rates plus NIIT and state tax.',
  NIIT: 'Net Investment Income Tax — 3.8% US surtax on investment gains for MFJ households above $250,000 MAGI.',
  MMF: 'Money Market Fund — low-volatility short-term cash vehicle (Treasury MMFs are generally exempt from US state income tax).',
  OBBBA: '2025 US reconciliation law (H.R. 1) that raised the Dependent Care FSA limit to $7,500 starting in 2026.',
  FICA: 'Federal Insurance Contributions Act — US Social Security (6.2%) and Medicare (1.45%) payroll taxes (7.65% combined below the SS wage cap).',
  QLE: 'Qualifying Life Event — life change (e.g., new child or job change) allowing mid-year benefits election outside open enrollment.',
  '1040-ES': 'IRS estimated tax payment form used to meet safe-harbor withholding rules (110% of prior-year tax when AGI > $150k).',
  PFIC: 'Passive Foreign Investment Company — punitive US tax classification applied to most non-US mutual funds/ETFs held by US citizens abroad.',
  FBAR: 'Foreign Bank Account Report (FinCEN Form 114) — required annual US filing for Americans holding >$10,000 in foreign accounts.',
};

interface GlossaryTermProps {
  term: keyof typeof GLOSSARY | string;
  children?: React.ReactNode;
}

export const GlossaryTerm: React.FC<GlossaryTermProps> = ({ term, children }) => {
  const [open, setOpen] = useState(false);
  const definition = GLOSSARY[term];
  if (!definition) return <>{children ?? term}</>;

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onBlur={() => setOpen(false)}
        aria-label={`${term}: ${definition}`}
        className="cursor-help border-b border-dotted border-slate-400 font-medium text-inherit hover:border-teal-600 hover:text-teal-800 focus:outline-none"
      >
        {children ?? term}
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-50 mb-1.5 w-64 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-left text-xs font-normal leading-relaxed text-slate-100 shadow-lg ring-1 ring-slate-700"
        >
          <strong className="block font-semibold text-teal-300">{term}</strong>
          {definition}
        </span>
      )}
    </span>
  );
};
