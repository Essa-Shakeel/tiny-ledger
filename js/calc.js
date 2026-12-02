// Double-entry bookkeeping core: chart of accounts, entry checks, ledger, trial balance and statements.
// Money is summed in whole cents so totals never drift. No DOM: unit-tested in Node.

/** Chart of accounts. type decides the normal balance: asset and expense are debit, the rest credit. */
export const ACCOUNTS = [
  { code: '1000', name: 'Chequing account', type: 'asset' },
  { code: '1100', name: 'Accounts receivable', type: 'asset' },
  { code: '1500', name: 'Tools and equipment', type: 'asset' },
  { code: '1600', name: 'Work van', type: 'asset' },
  { code: '2000', name: 'Accounts payable', type: 'liability' },
  { code: '2100', name: 'Credit card payable', type: 'liability' },
  { code: '2200', name: 'HST payable', type: 'liability' },
  { code: '3000', name: "Owner's capital", type: 'equity' },
  { code: '3100', name: "Owner's draws", type: 'equity' },
  { code: '4000', name: 'Service revenue', type: 'revenue' },
  { code: '5000', name: 'Materials', type: 'expense' },
  { code: '5100', name: 'Subcontractors', type: 'expense' },
  { code: '5200', name: 'Vehicle expenses', type: 'expense' },
  { code: '5300', name: 'Rent', type: 'expense' },
];

const DEBIT_NORMAL = { asset: true, expense: true };
const cents = (x) => Math.round((Number(x) || 0) * 100);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const L = (account, debit = 0, credit = 0) => ({ account, debit, credit });

/** '' when the entry may be posted, otherwise the reason it may not. */
export function checkEntry(entry) {
  if (!DATE.test(entry.date || '')) return 'Enter the date as YYYY-MM-DD.';
  if (!String(entry.memo || '').trim()) return 'Add a memo to say what the entry is for.';
  const lines = entry.lines || [];
  if (lines.length < 2) return 'An entry needs at least two lines.';
  let dr = 0, cr = 0;
  for (const l of lines) {
    if (!ACCOUNTS.some((a) => a.code === String(l.account))) return `Account ${l.account} is not in the chart.`;
    const d = Number(l.debit) || 0, c = Number(l.credit) || 0;
    if (d < 0 || c < 0) return 'Amounts cannot be negative.';
    if ((d > 0) === (c > 0)) return 'Each line needs a debit or a credit, and only one of them.';
    dr += cents(d); cr += cents(c);
  }
  if (dr !== cr) return `Debits of ${(dr / 100).toFixed(2)} and credits of ${(cr / 100).toFixed(2)} do not balance.`;
  return '';
}

/** Debit and credit totals in cents per account for entries dated from..to (inclusive, null = open). */
function sumLines(entries, from, to) {
  const t = {};
  for (const e of entries) {
    if ((from && e.date < from) || (to && e.date > to)) continue;
    for (const l of e.lines) {
      const a = (t[l.account] ??= { debit: 0, credit: 0 });
      a.debit += cents(l.debit); a.credit += cents(l.credit);
    }
  }
  return t;
}

/** Balance in cents, in the account's normal direction. */
function net(acc, t = { debit: 0, credit: 0 }) {
  return DEBIT_NORMAL[acc.type] ? t.debit - t.credit : t.credit - t.debit;
}

/** Trial balance at asOf: each account's net balance on its debit or credit side. */
export function trialBalance(entries, asOf = null) {
  const t = sumLines(entries, null, asOf);
  const rows = [];
  let dr = 0, cr = 0;
  for (const a of ACCOUNTS) {
    const n = t[a.code] ? t[a.code].debit - t[a.code].credit : 0;
    if (!n) continue;
    rows.push({ code: a.code, name: a.name, debit: n > 0 ? n / 100 : 0, credit: n < 0 ? -n / 100 : 0 });
    if (n > 0) dr += n; else cr -= n;
  }
  return { rows, debit: dr / 100, credit: cr / 100, balanced: dr === cr };
}

/** Running ledger for one account, entries in date order. */
export function ledger(entries, code) {
  const acc = ACCOUNTS.find((a) => a.code === code);
  if (!acc) return [];
  const out = [];
  let bal = 0;
  for (const e of [...entries].sort((x, y) => x.date.localeCompare(y.date))) {
    for (const l of e.lines) {
      if (l.account !== code) continue;
      const d = cents(l.debit), c = cents(l.credit);
      bal += DEBIT_NORMAL[acc.type] ? d - c : c - d;
      out.push({ date: e.date, memo: e.memo, debit: d / 100, credit: c / 100, balance: bal / 100 });
    }
  }
  return out;
}

/** Revenue less expenses for from..to. Amounts are dollars. */
export function incomeStatement(entries, from = null, to = null) {
  const t = sumLines(entries, from, to);
  const rows = (type) => ACCOUNTS.filter((a) => a.type === type)
    .map((a) => ({ code: a.code, name: a.name, amount: net(a, t[a.code]) / 100 }))
    .filter((r) => r.amount);
  const revenue = rows('revenue'), expenses = rows('expense');
  const sumC = (rs) => rs.reduce((s, r) => s + cents(r.amount), 0);
  const totalRevenue = sumC(revenue) / 100, totalExpenses = sumC(expenses) / 100;
  return { revenue, expenses, totalRevenue, totalExpenses, netIncome: (sumC(revenue) - sumC(expenses)) / 100 };
}

/** Assets against liabilities plus equity. Net income to asOf is added to equity as retained earnings. */
export function balanceSheet(entries, asOf = null) {
  const t = sumLines(entries, null, asOf);
  const side = (type) => ACCOUNTS.filter((a) => a.type === type)
    .map((a) => ({ code: a.code, name: a.name, amount: net(a, t[a.code]) / 100 }))
    .filter((r) => r.amount);
  const assets = side('asset'), liabilities = side('liability'), equity = side('equity');
  const retained = incomeStatement(entries, null, asOf).netIncome;
  const sumC = (rs) => rs.reduce((s, r) => s + cents(r.amount), 0);
  const ta = sumC(assets), tl = sumC(liabilities), te = sumC(equity) + cents(retained);
  return {
    assets, liabilities, equity, retained,
    totalAssets: ta / 100, totalLiabilities: tl / 100, totalEquity: te / 100,
    balanced: ta === tl + te,
  };
}

/** January 2026 for Lakeshore Plumbing Ltd., a small Ontario plumbing business. */
export const SAMPLE = [
  { date: '2026-01-02', memo: 'Opening balances, 31 Dec 2025', lines: [L('1000', 8420.55), L('1500', 6150), L('1600', 18900), L('3000', 0, 33470.55)] },
  { date: '2026-01-05', memo: 'Water heater install, Harris residence', lines: [L('1100', 2712), L('4000', 0, 2400), L('2200', 0, 312)] },
  { date: '2026-01-06', memo: 'Pipe fittings and valves, Home Depot', lines: [L('5000', 412.8), L('2100', 0, 412.8)] },
  { date: '2026-01-09', memo: 'Payment received, Harris residence', lines: [L('1000', 2712), L('1100', 0, 2712)] },
  { date: '2026-01-12', memo: 'Van insurance, January instalment', lines: [L('5200', 186.45), L('1000', 0, 186.45)] },
  { date: '2026-01-14', memo: 'Fuel, Esso on Dougall Avenue', lines: [L('5200', 138.92), L('2100', 0, 138.92)] },
  { date: '2026-01-15', memo: 'Shop rent, January', lines: [L('5300', 1350), L('1000', 0, 1350)] },
  { date: '2026-01-19', memo: 'Drain clean-out, cash job', lines: [L('1000', 678), L('4000', 0, 600), L('2200', 0, 78)] },
  { date: '2026-01-22', memo: 'Drain camera inspection, subcontractor', lines: [L('5100', 350), L('2000', 0, 350)] },
  { date: '2026-01-28', memo: 'Card payment, fuel and pipe fittings', lines: [L('2100', 551.72), L('1000', 0, 551.72)] },
];
