// UI wiring for Tiny Ledger. Entries are kept in this browser; every report is rebuilt from them.
import { $, h, money, readForm, onInput, kpis, table, rowEditor, store, ready, download, readFile } from './ui.js';
import { ACCOUNTS, SAMPLE, checkEntry, trialBalance, ledger, incomeStatement, balanceSheet } from './calc.js';

const form = $('#inputs');
const saved = store('tiny-ledger');
let entries = saved.get(SAMPLE);
const accountOptions = ACCOUNTS.map((a) => [a.code, `${a.code} ${a.name}`]);
const accountName = (code) => ACCOUNTS.find((a) => a.code === code)?.name || code;

$('#acct').append(...accountOptions.map(([v, t]) => h('option', { value: v, text: t })));

const lines = rowEditor($('#lines'), {
  columns: [
    { key: 'account', label: 'Account', type: 'select', options: accountOptions },
    { key: 'debit', label: 'Debit ($)', type: 'number', min: 0 },
    { key: 'credit', label: 'Credit ($)', type: 'number', min: 0 },
  ],
  rows: [{ account: '5000', debit: 86.4, credit: 0 }, { account: '1000', debit: 0, credit: 86.4 }],
  blank: { account: '1000', debit: 0, credit: 0 },
  addLabel: '+ Add line',
});

$('#post').addEventListener('click', () => {
  const v = readForm(form);
  const entry = { date: v.date, memo: v.memo, lines: lines.get() };
  const err = checkEntry(entry);
  $('#msg').textContent = err || 'Entry posted.';
  if (err) return;
  entries = [...entries, entry];
  saved.set(entries);
  render();
});

$('#export').addEventListener('click', () => download('ledger.json', JSON.stringify(entries, null, 2), 'application/json'));

$('#import').addEventListener('change', async (ev) => {
  const file = ev.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await readFile(file));
    const bad = Array.isArray(data) ? data.map((e) => checkEntry(e)).find(Boolean) : 'The file is not a list of entries.';
    if (bad) throw new Error(bad);
    entries = data;
    saved.set(entries);
    $('#msg').textContent = `Imported ${data.length} entries.`;
    render();
  } catch (err) {
    $('#msg').textContent = `Import failed: ${err.message}`;
  }
});

$('#reset').addEventListener('click', () => { saved.clear(); entries = SAMPLE; $('#msg').textContent = ''; render(); });

function render() {
  const v = readForm(form);
  const asOf = v.to || null;
  const live = asOf ? entries.filter((e) => e.date <= asOf) : entries;
  const is = incomeStatement(entries, v.from || null, asOf);
  const tb = trialBalance(entries, asOf);
  const bs = balanceSheet(entries, asOf);
  const cash = ledger(live, '1000');
  const booksOk = tb.balanced && bs.balanced;

  kpis($('#kpis'), [
    { label: 'Net income for the period', value: money(is.netIncome), tone: is.netIncome >= 0 ? 'good' : 'bad' },
    { label: 'Total assets at the end date', value: money(bs.totalAssets), tone: 'main' },
    { label: 'Chequing balance at the end date', value: money(cash.length ? cash.at(-1).balance : 0) },
    { label: 'Books', value: booksOk ? 'Balanced' : 'Out of balance', tone: booksOk ? 'good' : 'bad' },
  ]);
  $('#verdict').textContent = booksOk
    ? `Debits and credits both total ${money(tb.debit)}, and assets equal liabilities plus equity.`
    : 'The books do not balance. Check the journal for an entry that was edited by hand.';

  table($('#coa'), ['Code', 'Account', 'Type'], ACCOUNTS.map((a) => [a.code, a.name, a.type]));

  table($('#tb'), ['Code', 'Account', 'Debit', 'Credit'],
    [...tb.rows.map((r) => [r.code, r.name, r.debit ? money(r.debit) : '', r.credit ? money(r.credit) : '']),
      ['', 'Totals', money(tb.debit), money(tb.credit)]],
    { num: [2, 3], highlight: [tb.rows.length] });

  const pl = [
    ...is.revenue.map((r) => [`${r.code} ${r.name}`, money(r.amount)]),
    ['Total revenue', money(is.totalRevenue)],
    ...is.expenses.map((r) => [`${r.code} ${r.name}`, money(r.amount)]),
    ['Total expenses', money(is.totalExpenses)],
    ['Net income', money(is.netIncome)],
  ];
  table($('#pl'), ['Line', 'Amount'], pl, { num: [1], highlight: [pl.length - 1] });

  const sheet = [
    ...bs.assets.map((r) => [`${r.code} ${r.name}`, money(r.amount)]),
    ['Total assets', money(bs.totalAssets)],
    ...bs.liabilities.map((r) => [`${r.code} ${r.name}`, money(r.amount)]),
    ['Total liabilities', money(bs.totalLiabilities)],
    ...bs.equity.map((r) => [`${r.code} ${r.name}`, money(r.amount)]),
    ['Retained earnings (net income to date)', money(bs.retained)],
    ['Total equity', money(bs.totalEquity)],
    ['Liabilities and equity', money(bs.totalLiabilities + bs.totalEquity)],
  ];
  table($('#bs'), ['Line', 'Amount'], sheet, { num: [1] });

  table($('#ledger'), ['Date', 'Memo', 'Debit', 'Credit', 'Balance'],
    ledger(live, v.acct).map((x) => [x.date, x.memo, x.debit ? money(x.debit) : '', x.credit ? money(x.credit) : '', money(x.balance)]),
    { num: [2, 3, 4], tall: true });

  table($('#journal'), ['Date', 'Memo', 'Account', 'Debit', 'Credit'],
    [...entries].sort((a, b) => a.date.localeCompare(b.date))
      .flatMap((e) => e.lines.map((l) => [e.date, e.memo, `${l.account} ${accountName(l.account)}`, l.debit ? money(l.debit) : '', l.credit ? money(l.credit) : ''])),
    { num: [3, 4], tall: true });
}

onInput(form, render);
render();
ready();
