import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkEntry, trialBalance, ledger, incomeStatement, balanceSheet, SAMPLE } from '../js/calc.js';

const near = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);
const L = (account, debit = 0, credit = 0) => ({ account, debit, credit });

// Spec: owner invests 1000 (cash 1000, capital 1000), earns 500 revenue, pays 200 rent.
const OWNER = [
  { date: '2026-01-01', memo: 'Owner invests', lines: [L('1000', 1000), L('3000', 0, 1000)] },
  { date: '2026-01-02', memo: 'Job paid in cash', lines: [L('1000', 500), L('4000', 0, 500)] },
  { date: '2026-01-03', memo: 'Shop rent', lines: [L('5300', 200), L('1000', 0, 200)] },
];

test('owner example: cash 1300, net income 300, assets = liabilities + equity', () => {
  assert.equal(ledger(OWNER, '1000').at(-1).balance, 1300);
  assert.equal(incomeStatement(OWNER).netIncome, 300);
  const bs = balanceSheet(OWNER);
  assert.equal(bs.totalAssets, 1300);
  assert.equal(bs.totalLiabilities + bs.totalEquity, 1300);
  assert.equal(bs.balanced, true);
});

// Hand check: debits 100, credits 90, so the entry is rejected; 100 = 100 is accepted.
test('unbalanced entries are rejected, balanced ones pass', () => {
  const bad = { date: '2026-01-04', memo: 'Typo', lines: [L('5000', 100), L('2100', 0, 90)] };
  const good = { date: '2026-01-04', memo: 'Materials', lines: [L('5000', 100), L('2100', 0, 100)] };
  assert.match(checkEntry(bad), /do not balance/);
  assert.equal(checkEntry(good), '');
});

test('entries need a date, a memo, two lines and one side per line', () => {
  assert.match(checkEntry({ date: '4 Jan', memo: 'x', lines: [L('5000', 1), L('1000', 0, 1)] }), /YYYY-MM-DD/);
  assert.match(checkEntry({ date: '2026-01-04', memo: ' ', lines: [L('5000', 1), L('1000', 0, 1)] }), /memo/);
  assert.match(checkEntry({ date: '2026-01-04', memo: 'x', lines: [L('5000', 1)] }), /two lines/);
  assert.match(checkEntry({ date: '2026-01-04', memo: 'x', lines: [L('5000', 1, 1), L('1000', 0, 0)] }), /debit or a credit/);
});

// Hand check, January 2026 sample: revenue 2400 + 600 = 3000.
// Expenses 412.80 + 186.45 + 138.92 + 1350 + 350 = 2438.17, so net income = 561.83.
test('Lakeshore January 2026 income statement: revenue 3000, net income 561.83', () => {
  const is = incomeStatement(SAMPLE, '2026-01-01', '2026-01-31');
  near(is.totalRevenue, 3000);
  near(is.totalExpenses, 2438.17);
  near(is.netIncome, 561.83);
});

// Hand check: cash 8420.55 + 2712 - 186.45 - 1350 + 678 - 551.72 = 9722.38.
test('Lakeshore chequing balance at 31 January is 9722.38', () => {
  near(ledger(SAMPLE, '1000').at(-1).balance, 9722.38);
});

// Hand check: assets 9722.38 + 6150 + 18900 = 34772.38. Liabilities 350 + 390 = 740.
// Equity 33470.55 + 561.83 = 34032.38. 740 + 34032.38 = 34772.38.
test('Lakeshore balance sheet balances at 31 January', () => {
  const bs = balanceSheet(SAMPLE, '2026-01-31');
  near(bs.totalAssets, 34772.38);
  near(bs.totalLiabilities, 740);
  near(bs.totalEquity, 34032.38);
  assert.equal(bs.balanced, true);
});

// Hand check, net balance per account: debit side = cash 9722.38 + tools 6150 + van 18900
// + materials 412.80 + subcontractors 350 + vehicle 325.37 (186.45 + 138.92) + rent 1350 = 37210.55.
// Credit side = AP 350 + HST 390 + capital 33470.55 + revenue 3000 = 37210.55.
test('trial balance of the sample nets to 37210.55 on each side', () => {
  const tb = trialBalance(SAMPLE);
  near(tb.debit, 37210.55);
  near(tb.credit, 37210.55);
  assert.equal(tb.balanced, true);
});

// Hand check: to 14 January the revenue is the 2400 invoice only. Costs are 412.80 (6 Jan),
// 186.45 (12 Jan) and 138.92 (14 Jan): 738.17. Net income = 2400 - 738.17 = 1661.83.
test('income statement for 1-14 January covers only the entries in range', () => {
  const is = incomeStatement(SAMPLE, '2026-01-01', '2026-01-14');
  near(is.totalRevenue, 2400);
  near(is.netIncome, 1661.83);
});

test('an empty book shows zeros, never NaN', () => {
  const tb = trialBalance([]);
  assert.equal(tb.rows.length, 0);
  assert.equal(tb.balanced, true);
  assert.equal(balanceSheet([]).totalAssets, 0);
  assert.equal(incomeStatement([]).netIncome, 0);
});
