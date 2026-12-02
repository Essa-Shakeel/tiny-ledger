# Tiny Ledger

Double-entry bookkeeping in your browser: journal, trial balance, P&L and balance sheet.

**Live demo: [essa-shakeel.github.io/tiny-ledger/](https://essa-shakeel.github.io/tiny-ledger/)**

[![Tiny Ledger screenshot](assets/preview.png)](https://essa-shakeel.github.io/tiny-ledger/)

[![tests](https://github.com/Essa-Shakeel/tiny-ledger/actions/workflows/test.yml/badge.svg)](https://github.com/Essa-Shakeel/tiny-ledger/actions/workflows/test.yml) ![license: MIT](https://img.shields.io/badge/license-MIT-blue) ![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen)

Tool #84 of **[Finance 100](https://github.com/Essa-Shakeel/finance-100)**: 100 free, open-source money tools by [Essa Shakeel](https://www.essashakeel.com). Category: Business & Freelance.

## Features

- Chart of accounts with asset, liability, equity, revenue and expense types
- Refuses any entry whose debits and credits do not match
- Trial balance that must balance before the books count as balanced
- Income statement for any date range and balance sheet with retained earnings
- General ledger for each account, with a sample January 2026 business to start from

## How it works

Each entry posts equal debits and credits. Asset and expense accounts keep debit balances (`debits - credits`). Liability, equity and revenue accounts keep credit balances (`credits - debits`). Net income is revenue less expenses, and retained earnings are added to equity in the balance sheet, so `assets = liabilities + equity` must hold.

The full method, assumptions and limits are on the page under **How it works**.

## Run it locally

No build step and no dependencies. It is plain HTML, CSS and JavaScript modules.

```bash
git clone https://github.com/Essa-Shakeel/tiny-ledger.git
cd tiny-ledger
npx serve .            # or: python -m http.server 8000
```

Then open the URL it prints. Browsers block JavaScript modules on `file://`, so you need a local server rather than double-clicking `index.html`.

## Tests

```bash
node --test "test/*.test.mjs"
```

All the math lives in `js/calc.js` as pure functions with unit tests in `test/`. `js/app.js` connects them to the page, and GitHub Actions runs the tests on every push.

```
index.html        page and inputs
js/calc.js        the finance math (pure, tested)
js/app.js         UI wiring
js/fin.js         shared finance helpers (PMT, NPV, IRR, ...)
js/ui.js          formatting, forms, CSV, local storage
js/chart.js       tiny canvas charts, no libraries
test/             node:test unit tests
```

## Privacy

Everything runs in your browser. No accounts, no tracking, no server: nothing you type leaves your device.

## Disclaimer

This is an educational tool, not financial, tax, legal or investment advice. Check the results against official sources or a qualified professional before you make decisions.

## Contributing

Issues and pull requests are welcome. Keep the zero-dependency approach and add a test for any change to `js/calc.js`.

## License

[MIT](LICENSE) © 2026 [Essa Shakeel](https://www.essashakeel.com)
