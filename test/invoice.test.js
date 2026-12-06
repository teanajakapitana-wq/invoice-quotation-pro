'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'inv-quo-pro-test-'));
process.env.INV_DATA_DIR = tmpDataDir;

const CalcEngine = require('../src/calcEngine');
const DocPresets = require('../src/presets');
const { createServer } = require('../server');

test('CalcEngine computes exact subtotal, discounts, PPN, PPh 23, Materai, and Balance Due', () => {
  const doc = {
    currency: 'IDR',
    items: [
      { name: 'Web App', qty: 1, unitPrice: 10_000_000, discountPct: 10 }, // 9,000,000
      { name: 'Training', qty: 2, unitPrice: 500_000, discountPct: 0 }     // 1,000,000
    ],
    taxAndTerms: {
      discountType: 'amount',
      discountValue: 1_000_000, // taxableBase = 9,000,000
      ppnRate: 11,              // +990,000
      pphRate: 2,               // -180,000
      extraFee: 10_000,         // +10,000 => grandTotal = 9,820,000
      amountPaid: 4_000_000     // balanceDue = 5,820,000
    }
  };

  const res = CalcEngine.calculateTotals(doc);
  assert.equal(res.subtotal, 10_000_000);
  assert.equal(res.taxableBase, 9_000_000);
  assert.equal(res.ppnAmount, 990_000);
  assert.equal(res.pphAmount, 180_000);
  assert.equal(res.grandTotal, 9_820_000);
  assert.equal(res.balanceDue, 5_820_000);
  assert.equal(res.terbilangId, 'Lima Juta Delapan Ratus Dua Puluh Ribu Rupiah');
});

test('CalcEngine spells Indonesian special numbers (Seratus, Seribu) and English cents accurately', () => {
  assert.equal(CalcEngine.spellCurrencyId(1_115_000, 'IDR'), 'Satu Juta Seratus Lima Belas Ribu Rupiah');
  assert.equal(CalcEngine.spellCurrencyId(1_000, 'IDR'), 'Seribu Rupiah');
  assert.equal(CalcEngine.spellCurrencyEn(1250.75, 'USD'), 'One Thousand Two Hundred Fifty US Dollars and 75/100');
});

test('CalcEngine converts Quotation to Invoice with incremented dates and INV number', () => {
  const quo = DocPresets.clonePreset('web_quo_id');
  const inv = CalcEngine.convertQuotationToInvoice(quo, '2026-12-07');
  assert.equal(inv.docType, 'invoice');
  assert.equal(inv.status, 'unpaid');
  assert.match(inv.meta.docNumber, /^INV\/2026\/12\/001$/);
  assert.equal(inv.meta.issueDate, '2026-12-07');
  assert.equal(inv.meta.dueDate, '2026-12-21');
});

test('DocPresets.sanitizeDocument blocks unsafe URLs and clamps negative values', () => {
  const dirty = {
    docType: 'hacked',
    status: 'unknown',
    currency: 'BTC',
    settings: { template: 'none', accent: 'red' },
    sender: { logoDataUrl: 'https://evil.example/logo.svg', showLogo: true },
    items: [{ name: 'Item', qty: -5, unitPrice: -1000, discountPct: 250 }]
  };
  const clean = DocPresets.sanitizeDocument(dirty);
  assert.equal(clean.docType, 'quotation');
  assert.equal(clean.currency, 'IDR');
  assert.equal(clean.sender.logoDataUrl, '');
  assert.equal(clean.items[0].qty, 0);
  assert.equal(clean.items[0].unitPrice, 0);
  assert.equal(clean.items[0].discountPct, 100);
});

test('HTTP Server serves Studio UI, verifies credit, calculates totals, and persists documents', async (t) => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.close();
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  });

  const healthRes = await fetch(`${base}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.match(health.credit, /Muhammad Ma'mun, S\.Sos/);

  const htmlRes = await fetch(`${base}/`);
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.match(html, /Invoice &amp; Quotation <span class="brand-pro">PRO<\/span>/);

  const sample = DocPresets.clonePreset('saas_inv_en');
  const saveRes = await fetch(`${base}/api/docs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: 'doc_usd_test', doc: sample })
  });
  assert.equal(saveRes.status, 200);

  const calcRes = await fetch(`${base}/api/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ doc: sample })
  });
  assert.equal(calcRes.status, 200);
  const calcData = await calcRes.json();
  assert.equal(calcData.totals.grandTotal, 3550);
  assert.match(calcData.whatsappText, /INV-2026-109/);

  const delRes = await fetch(`${base}/api/docs/doc_usd_test`, { method: 'DELETE' });
  assert.equal(delRes.status, 200);
});
