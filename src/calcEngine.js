'use strict';

/**
 * Invoice & Quotation Pro — Precision Financial Math, Tax, Terbilang & WhatsApp Formatter
 * Shared by Node.js backend and browser studio (window.CalcEngine).
 * Developed by Muhammad Ma'mun, S.Sos
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CalcEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const CURRENCIES = {
    IDR: { symbol: 'Rp', locale: 'id-ID', decimals: 0, wordId: 'Rupiah', wordEn: 'Indonesian Rupiah' },
    USD: { symbol: '$', locale: 'en-US', decimals: 2, wordId: 'Dolar Amerika Serikat', wordEn: 'US Dollars' },
    SGD: { symbol: 'S$', locale: 'en-SG', decimals: 2, wordId: 'Dolar Singapura', wordEn: 'Singapore Dollars' },
    EUR: { symbol: '€', locale: 'de-DE', decimals: 2, wordId: 'Euro', wordEn: 'Euros' }
  };

  function toNumber(val, fallback = 0) {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function roundCurrency(amount, currencyCode = 'IDR') {
    const cfg = CURRENCIES[currencyCode] || CURRENCIES.IDR;
    const factor = Math.pow(10, cfg.decimals);
    return Math.round((toNumber(amount, 0) + Number.EPSILON) * factor) / factor;
  }

  function formatMoney(amount, currencyCode = 'IDR') {
    const cfg = CURRENCIES[currencyCode] || CURRENCIES.IDR;
    const clean = roundCurrency(amount, currencyCode);
    const absVal = Math.abs(clean);
    const formatted = new Intl.NumberFormat(cfg.locale, {
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals
    }).format(absVal);

    const sign = clean < 0 ? '-' : '';
    return currencyCode === 'IDR'
      ? `${sign}${cfg.symbol} ${formatted}`
      : `${sign}${cfg.symbol}${formatted}`;
  }

  /**
   * Exact line-by-line & document-level totals calculation.
   */
  function calculateTotals(doc) {
    const safe = doc || {};
    const currency = CURRENCIES[safe.currency] ? safe.currency : 'IDR';
    const items = Array.isArray(safe.items) ? safe.items : [];
    const tax = safe.taxAndTerms || {};

    let subtotal = 0;
    let itemDiscountTotal = 0;

    const computedItems = items.map(raw => {
      const qty = Math.max(0, toNumber(raw.qty, 0));
      const unitPrice = Math.max(0, toNumber(raw.unitPrice, 0));
      const discountPct = Math.min(100, Math.max(0, toNumber(raw.discountPct, 0)));

      const grossLine = roundCurrency(qty * unitPrice, currency);
      const discLine = roundCurrency(grossLine * (discountPct / 100), currency);
      const netLine = roundCurrency(grossLine - discLine, currency);

      subtotal = roundCurrency(subtotal + netLine, currency);
      itemDiscountTotal = roundCurrency(itemDiscountTotal + discLine, currency);

      return {
        ...raw,
        qty,
        unitPrice,
        discountPct,
        grossLine,
        discLine,
        netLine
      };
    });

    // Global discount (either percentage or fixed nominal)
    const discountType = tax.discountType === 'amount' ? 'amount' : 'percent';
    const discountValue = Math.max(0, toNumber(tax.discountValue, 0));
    const globalDiscount =
      discountType === 'percent'
        ? roundCurrency(subtotal * (Math.min(100, discountValue) / 100), currency)
        : Math.min(subtotal, roundCurrency(discountValue, currency));

    const taxableBase = Math.max(0, roundCurrency(subtotal - globalDiscount, currency));

    // PPN / VAT (+)
    const ppnRate = Math.max(0, Math.min(100, toNumber(tax.ppnRate, 0)));
    const ppnAmount = roundCurrency(taxableBase * (ppnRate / 100), currency);

    // PPh 23 / Withholding (-) when deducted by client
    const pphRate = Math.max(0, Math.min(100, toNumber(tax.pphRate, 0)));
    const pphAmount = roundCurrency(taxableBase * (pphRate / 100), currency);

    // Additional fee / Stamp duty (Bea Materai / Shipping) (+)
    const extraFee = Math.max(0, roundCurrency(toNumber(tax.extraFee, 0), currency));

    const grandTotal = Math.max(
      0,
      roundCurrency(taxableBase + ppnAmount - pphAmount + extraFee, currency)
    );

    const amountPaid = Math.max(0, roundCurrency(toNumber(tax.amountPaid, 0), currency));
    const balanceDue = Math.max(0, roundCurrency(grandTotal - amountPaid, currency));

    return {
      currency,
      items: computedItems,
      subtotal,
      itemDiscountTotal,
      globalDiscount,
      taxableBase,
      ppnRate,
      ppnAmount,
      pphRate,
      pphAmount,
      extraFee,
      grandTotal,
      amountPaid,
      balanceDue,
      terbilangId: spellCurrencyId(balanceDue > 0 && amountPaid > 0 ? balanceDue : grandTotal, currency),
      terbilangEn: spellCurrencyEn(balanceDue > 0 && amountPaid > 0 ? balanceDue : grandTotal, currency)
    };
  }

  // ---------- TERBILANG BAHASA INDONESIA ----------
  const WORDS_ID = [
    '', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'
  ];

  function spellIntId(n) {
    const num = Math.floor(Math.abs(n));
    if (num === 0) return '';
    if (num < 12) return WORDS_ID[num];
    if (num < 20) return `${spellIntId(num - 10)} Belas`.trim();
    if (num < 100) return `${spellIntId(Math.floor(num / 10))} Puluh ${spellIntId(num % 10)}`.trim();
    if (num < 200) return `Seratus ${spellIntId(num - 100)}`.trim();
    if (num < 1000) return `${spellIntId(Math.floor(num / 100))} Ratus ${spellIntId(num % 100)}`.trim();
    if (num < 2000) return `Seribu ${spellIntId(num - 1000)}`.trim();
    if (num < 1_000_000) return `${spellIntId(Math.floor(num / 1000))} Ribu ${spellIntId(num % 1000)}`.trim();
    if (num < 1_000_000_000) return `${spellIntId(Math.floor(num / 1_000_000))} Juta ${spellIntId(num % 1_000_000)}`.trim();
    if (num < 1_000_000_000_000) return `${spellIntId(Math.floor(num / 1_000_000_000))} Miliar ${spellIntId(num % 1_000_000_000)}`.trim();
    return `${spellIntId(Math.floor(num / 1_000_000_000_000))} Triliun ${spellIntId(num % 1_000_000_000_000)}`.trim();
  }

  function spellCurrencyId(amount, currencyCode = 'IDR') {
    const cfg = CURRENCIES[currencyCode] || CURRENCIES.IDR;
    const clean = Math.max(0, roundCurrency(amount, currencyCode));
    const whole = Math.floor(clean);
    const cents = Math.round((clean - whole) * 100);

    const wholeWords = whole === 0 ? 'Nol' : spellIntId(whole).replace(/\s+/g, ' ');
    if (cfg.decimals > 0 && cents > 0) {
      return `${wholeWords} ${cfg.wordId} ${spellIntId(cents)} Sen`.replace(/\s+/g, ' ').trim();
    }
    return `${wholeWords} ${cfg.wordId}`.trim();
  }

  // ---------- AMOUNT IN WORDS (ENGLISH) ----------
  const ONES_EN = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const TENS_EN = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function spellBelowThousandEn(n) {
    if (n === 0) return '';
    if (n < 20) return ONES_EN[n];
    if (n < 100) {
      const rem = n % 10;
      return rem ? `${TENS_EN[Math.floor(n / 10)]}-${ONES_EN[rem]}` : TENS_EN[Math.floor(n / 10)];
    }
    const rem = n % 100;
    return rem ? `${ONES_EN[Math.floor(n / 100)]} Hundred ${spellBelowThousandEn(rem)}` : `${ONES_EN[Math.floor(n / 100)]} Hundred`;
  }

  function spellIntEn(n) {
    let num = Math.floor(Math.abs(n));
    if (num === 0) return 'Zero';
    const scales = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];
    const parts = [];
    let scaleIdx = 0;
    while (num > 0 && scaleIdx < scales.length) {
      const chunk = num % 1000;
      if (chunk > 0) {
        const chunkStr = spellBelowThousandEn(chunk);
        parts.unshift(scales[scaleIdx] ? `${chunkStr} ${scales[scaleIdx]}` : chunkStr);
      }
      num = Math.floor(num / 1000);
      scaleIdx++;
    }
    return parts.join(' ').trim();
  }

  function spellCurrencyEn(amount, currencyCode = 'USD') {
    const cfg = CURRENCIES[currencyCode] || CURRENCIES.USD;
    const clean = Math.max(0, roundCurrency(amount, currencyCode));
    const whole = Math.floor(clean);
    const cents = Math.round((clean - whole) * 100);

    const wholeWords = spellIntEn(whole);
    if (cfg.decimals > 0 && cents > 0) {
      return `${wholeWords} ${cfg.wordEn} and ${cents}/100`;
    }
    return `${wholeWords} ${cfg.wordEn}`;
  }

  /**
   * Generates a clean, ready-to-send WhatsApp message for the client.
   */
  function buildWhatsAppMessage(doc, totals) {
    const d = doc || {};
    const t = totals || calculateTotals(d);
    const lang = d.settings?.lang === 'en' ? 'en' : 'id';
    const docTypeMap = {
      quotation: lang === 'en' ? 'Quotation' : 'Penawaran Harga (Quotation)',
      invoice: 'Invoice',
      proforma: 'Proforma Invoice',
      receipt: lang === 'en' ? 'Official Receipt' : 'Kwitansi Pembayaran'
    };
    const labelType = docTypeMap[d.docType] || 'Invoice';
    const clientName = d.client?.name || (lang === 'en' ? 'Valued Client' : 'Bapak/Ibu');
    const senderName = d.sender?.businessName || 'Kami';

    if (lang === 'en') {
      return [
        `Hello ${clientName},`,
        '',
        `Please find the ${labelType} details from *${senderName}*:`,
        `• Document No: *${d.meta?.docNumber || '-'}*`,
        `• Subject: ${d.meta?.projectTitle || '-'}`,
        `• Total Amount: *${formatMoney(t.grandTotal, t.currency)}*`,
        t.amountPaid > 0 ? `• Balance Due: *${formatMoney(t.balanceDue, t.currency)}*` : null,
        d.meta?.dueDate ? `• Valid / Due Until: ${d.meta.dueDate}` : null,
        '',
        'The official PDF document is attached. Thank you for your trust and collaboration!'
      ]
        .filter(Boolean)
        .join('\n');
    }

    return [
      `Halo *${clientName}*,`,
      '',
      `Berikut kami sampaikan rincian *${labelType}* dari *${senderName}*:`,
      `• Nomor Dokumen: *${d.meta?.docNumber || '-'}*`,
      `• Pekerjaan / Proyek: ${d.meta?.projectTitle || '-'}`,
      `• Total Nilai: *${formatMoney(t.grandTotal, t.currency)}*`,
      t.amountPaid > 0 ? `• Sisa Tagihan: *${formatMoney(t.balanceDue, t.currency)}*` : null,
      d.meta?.dueDate
        ? `• ${d.docType === 'quotation' ? 'Berlaku s/d' : 'Jatuh Tempo'}: ${d.meta.dueDate}`
        : null,
      '',
      'Dokumen resmi dalam format PDF kami lampirkan bersama pesan ini. Terima kasih atas kepercayaan dan kerja samanya.'
    ]
      .filter(Boolean)
      .join('\n');
  }

  /**
   * Converts a Quotation document into a ready-to-bill Invoice document.
   */
  function convertQuotationToInvoice(doc, todayIso) {
    const clone = JSON.parse(JSON.stringify(doc || {}));
    const dateStr = todayIso || new Date().toISOString().slice(0, 10);
    const dueObj = new Date(dateStr + 'T00:00:00Z');
    dueObj.setUTCDate(dueObj.getUTCDate() + 14);
    const dueStr = dueObj.toISOString().slice(0, 10);

    clone.docType = 'invoice';
    clone.status = 'unpaid';
    clone.title = String(clone.title || 'Dokumen')
      .replace(/penawaran|quotation/gi, 'Invoice')
      .trim();
    if (!/invoice/i.test(clone.title)) {
      clone.title = `Invoice - ${clone.title}`;
    }

    if (clone.meta) {
      clone.meta.docNumber = String(clone.meta.docNumber || 'QUO/2026/001').replace(/^QUO/i, 'INV');
      if (!/^INV/i.test(clone.meta.docNumber)) {
        clone.meta.docNumber = `INV-${clone.meta.docNumber}`;
      }
      clone.meta.issueDate = dateStr;
      clone.meta.dueDate = dueStr;
    }
    return clone;
  }

  return {
    CURRENCIES,
    roundCurrency,
    formatMoney,
    calculateTotals,
    spellCurrencyId,
    spellCurrencyEn,
    buildWhatsAppMessage,
    convertQuotationToInvoice
  };
});
