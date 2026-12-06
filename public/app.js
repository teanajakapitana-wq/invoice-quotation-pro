'use strict';

/**
 * Invoice & Quotation Pro — Client Studio Controller
 * Developed by Muhammad Ma'mun, S.Sos
 */
(function () {
  const STORAGE_KEY = 'inv_quo_pro_store_v1';
  const ACTIVE_ID_KEY = 'inv_quo_pro_active_id_v1';
  const THEME_KEY = 'inv_quo_pro_theme_v1';

  let store = []; // [{ id, updatedAt, doc }]
  let activeId = '';
  let saveTimer = null;
  let zoomMode = 'fit';

  const el = {
    docSelect: document.getElementById('doc-select'),
    presetSelect: document.getElementById('preset-select'),
    saveIndicator: document.getElementById('save-indicator'),
    studioMain: document.getElementById('studio-main'),
    a4Sheet: document.getElementById('a4-sheet'),
    paperViewport: document.getElementById('paper-viewport'),
    paperScaleShell: document.getElementById('paper-scale-shell'),
    printLedgerReport: document.getElementById('print-ledger-report'),
    toast: document.getElementById('toast'),

    // Live strip
    liveGrandTotal: document.getElementById('live-grand-total'),
    livePaidTotal: document.getElementById('live-paid-total'),
    liveBalanceDue: document.getElementById('live-balance-due'),
    liveTerbilangText: document.getElementById('live-terbilang-text'),

    // Tab 1: Doc & Client
    title: document.getElementById('f-title'),
    docType: document.getElementById('f-doctype'),
    status: document.getElementById('f-status'),
    docNo: document.getElementById('f-docno'),
    currency: document.getElementById('f-currency'),
    issueDate: document.getElementById('f-issuedate'),
    dueDate: document.getElementById('f-duedate'),
    poNumber: document.getElementById('f-ponumber'),
    project: document.getElementById('f-project'),
    clientName: document.getElementById('f-client-name'),
    clientAttn: document.getElementById('f-client-attn'),
    clientAddress: document.getElementById('f-client-address'),
    clientEmail: document.getElementById('f-client-email'),
    clientPhone: document.getElementById('f-client-phone'),
    clientTax: document.getElementById('f-client-tax'),

    // Tab 2: Items
    itemsList: document.getElementById('items-list'),

    // Tab 3: Tax & DP
    discType: document.getElementById('f-disc-type'),
    discVal: document.getElementById('f-disc-val'),
    ppn: document.getElementById('f-ppn'),
    pph: document.getElementById('f-pph'),
    extraFee: document.getElementById('f-extrafee'),
    showTerbilang: document.getElementById('f-show-terbilang'),
    amountPaid: document.getElementById('f-amount-paid'),

    // Tab 4: Payment & Signature
    banksList: document.getElementById('banks-list'),
    showQris: document.getElementById('f-show-qris'),
    qrisFile: document.getElementById('f-qris-file'),
    qrisStatus: document.getElementById('qris-status'),
    notes: document.getElementById('f-notes'),
    showSig: document.getElementById('f-show-sig'),
    sigName: document.getElementById('f-sig-name'),
    sigRole: document.getElementById('f-sig-role'),
    sigCity: document.getElementById('f-sig-city'),
    sigFile: document.getElementById('f-sig-file'),
    sigStatus: document.getElementById('sig-status'),

    // Tab 5: Sender & Ledger
    showLogo: document.getElementById('f-show-logo'),
    senderName: document.getElementById('f-sender-name'),
    senderTagline: document.getElementById('f-sender-tagline'),
    senderAddress: document.getElementById('f-sender-address'),
    senderEmail: document.getElementById('f-sender-email'),
    senderPhone: document.getElementById('f-sender-phone'),
    senderTax: document.getElementById('f-sender-tax'),
    logoFile: document.getElementById('f-logo-file'),
    logoStatus: document.getElementById('logo-status'),
    ledgerTableWrap: document.getElementById('ledger-table-wrap'),

    // Design controls
    ctrlDensity: document.getElementById('ctrl-density'),
    ctrlCustomColor: document.getElementById('ctrl-custom-color'),
    ctrlZoom: document.getElementById('ctrl-zoom')
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.toast.hidden = true;
    }, 2600);
  }

  function getActiveRecord() {
    return store.find(item => item.id === activeId) || store[0];
  }

  function getActiveDoc() {
    const rec = getActiveRecord();
    return rec ? rec.doc : null;
  }

  function persistLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      localStorage.setItem(ACTIVE_ID_KEY, activeId);
    } catch {
      // Ignore quota
    }
  }

  async function syncRecordToServer(record) {
    try {
      const resp = await fetch('/api/docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: record.id, doc: record.doc })
      });
      el.saveIndicator.textContent = resp.ok ? 'Tersimpan' : 'Tersimpan Lokal';
    } catch {
      el.saveIndicator.textContent = 'Tersimpan Lokal';
    }
    el.saveIndicator.style.opacity = '1';
  }

  function scheduleSave() {
    const rec = getActiveRecord();
    if (!rec) return;
    rec.updatedAt = new Date().toISOString();
    el.saveIndicator.textContent = 'Menyimpan…';
    el.saveIndicator.style.opacity = '0.75';
    persistLocal();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => syncRecordToServer(rec), 350);
  }

  function refreshAllViews(rebuildForms = false) {
    renderDocDropdown();
    if (rebuildForms) {
      populateAllFormFields();
    }
    renderFinancialStripAndLinePills();
    renderA4Sheet();
    renderLedgerAndPrintableReport();
    scheduleSave();
  }

  // ---------- INIT ----------
  async function init() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
    document.documentElement.setAttribute('data-studio-theme', savedTheme);

    let loaded = [];
    try {
      const resp = await fetch('/api/docs');
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data.items) && data.items.length > 0) {
          loaded = data.items.map(r => ({
            id: r.id,
            updatedAt: r.updatedAt,
            doc: window.DocPresets.sanitizeDocument(r.doc)
          }));
        }
      }
    } catch {
      // Offline fallback
    }

    if (loaded.length === 0) {
      try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        if (Array.isArray(raw) && raw.length > 0) {
          loaded = raw.map(r => ({
            id: r.id || `doc_${Date.now()}`,
            updatedAt: r.updatedAt || new Date().toISOString(),
            doc: window.DocPresets.sanitizeDocument(r.doc)
          }));
        }
      } catch {
        // Ignore
      }
    }

    if (loaded.length === 0) {
      loaded = [
        {
          id: 'doc_quo_01',
          updatedAt: new Date().toISOString(),
          doc: window.DocPresets.clonePreset('web_quo_id')
        }
      ];
    }

    store = loaded;
    const savedActive = localStorage.getItem(ACTIVE_ID_KEY);
    activeId = store.some(r => r.id === savedActive) ? savedActive : store[0].id;

    bindStaticEvents();
    renderDocDropdown();
    populateAllFormFields();
    renderFinancialStripAndLinePills();
    renderA4Sheet();
    renderLedgerAndPrintableReport();
    updatePaperScale();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => updatePaperScale());
      ro.observe(el.paperViewport);
    } else {
      window.addEventListener('resize', updatePaperScale);
    }
  }

  function renderDocDropdown() {
    const prefixMap = { quotation: 'QUO', invoice: 'INV', proforma: 'PRO', receipt: 'KWT' };
    el.docSelect.innerHTML = store
      .map(rec => {
        const tag = prefixMap[rec.doc.docType] || 'DOC';
        const sel = rec.id === activeId ? 'selected' : '';
        return `<option value="${escapeHtml(rec.id)}" ${sel}>[${tag}] ${escapeHtml(rec.doc.title || 'Tanpa Judul')}</option>`;
      })
      .join('');
  }

  function syncSegmented(selector, dataKey, activeVal) {
    document.querySelectorAll(selector).forEach(btn => {
      btn.classList.toggle('active', btn.dataset[dataKey] === activeVal);
    });
  }

  function populateAllFormFields() {
    const d = getActiveDoc();
    if (!d) return;

    el.title.value = d.title || '';
    el.docType.value = d.docType || 'quotation';
    el.status.value = d.status || 'draft';
    el.docNo.value = d.meta.docNumber || '';
    el.currency.value = d.currency || 'IDR';
    el.issueDate.value = d.meta.issueDate || '';
    el.dueDate.value = d.meta.dueDate || '';
    el.poNumber.value = d.meta.poNumber || '';
    el.project.value = d.meta.projectTitle || '';

    el.clientName.value = d.client.name || '';
    el.clientAttn.value = d.client.attn || '';
    el.clientAddress.value = d.client.address || '';
    el.clientEmail.value = d.client.email || '';
    el.clientPhone.value = d.client.phone || '';
    el.clientTax.value = d.client.taxId || '';

    el.discType.value = d.taxAndTerms.discountType || 'percent';
    el.discVal.value = d.taxAndTerms.discountValue ?? 0;
    el.ppn.value = d.taxAndTerms.ppnRate ?? 0;
    el.pph.value = d.taxAndTerms.pphRate ?? 0;
    el.extraFee.value = d.taxAndTerms.extraFee ?? 0;
    el.showTerbilang.checked = d.settings.showTerbilang !== false;
    el.amountPaid.value = d.taxAndTerms.amountPaid ?? 0;

    el.showQris.checked = Boolean(d.payment.showQris);
    el.qrisStatus.textContent = d.payment.qrisDataUrl ? 'Gambar QRIS siap ditampilkan.' : 'Belum ada gambar QRIS.';
    el.notes.value = d.notes || '';

    el.showSig.checked = Boolean(d.signatory.showSignature);
    el.sigName.value = d.signatory.name || '';
    el.sigRole.value = d.signatory.role || '';
    el.sigCity.value = d.signatory.city || '';
    el.sigStatus.textContent = d.signatory.signatureDataUrl ? 'Gambar TTD siap ditampilkan.' : 'Belum ada gambar tanda tangan.';

    el.showLogo.checked = Boolean(d.sender.showLogo);
    el.senderName.value = d.sender.businessName || '';
    el.senderTagline.value = d.sender.tagline || '';
    el.senderAddress.value = d.sender.address || '';
    el.senderEmail.value = d.sender.email || '';
    el.senderPhone.value = d.sender.phone || '';
    el.senderTax.value = d.sender.taxId || '';
    el.logoStatus.textContent = d.sender.logoDataUrl ? 'Logo siap ditampilkan.' : 'Belum ada logo.';

    syncSegmented('[data-template]', 'template', d.settings.template);
    syncSegmented('[data-lang]', 'lang', d.settings.lang);
    el.ctrlDensity.value = d.settings.density || 'balanced';
    el.ctrlCustomColor.value = d.settings.accent || '#1d4ed8';

    renderItemsEditor();
    renderBanksEditor();
  }

  // ---------- DYNAMIC ITEMS & BANKS EDITORS ----------
  function renderItemsEditor() {
    const d = getActiveDoc();
    if (!d.items.length) {
      el.itemsList.innerHTML = `<div class="card-3d"><p class="helper-caption">Belum ada item. Klik <strong>+ Tambah Baris</strong> untuk memulai.</p></div>`;
      return;
    }

    const totals = window.CalcEngine.calculateTotals(d);

    el.itemsList.innerHTML = d.items
      .map((item, idx) => {
        const lineNet = totals.items[idx]?.netLine || 0;
        return `
          <div class="card-3d">
            <div class="item-card-header">
              <span class="item-badge-title">Item #${idx + 1}</span>
              <div class="version-bar">
                <span class="line-subtotal-pill" data-line-pill="${idx}">${escapeHtml(window.CalcEngine.formatMoney(lineNet, d.currency))}</span>
                ${idx > 0 ? `<button type="button" class="btn-tactile btn-sm" data-move-item="${idx}:-1" title="Geser naik">↑</button>` : ''}
                ${idx < d.items.length - 1 ? `<button type="button" class="btn-tactile btn-sm" data-move-item="${idx}:1" title="Geser turun">↓</button>` : ''}
                <button type="button" class="btn-tactile btn-sm btn-danger-ghost" data-del-item="${idx}">Hapus</button>
              </div>
            </div>
            <div class="form-grid" style="margin-bottom:8px">
              <div class="field-span-2">
                <label class="field-label">Nama Layanan / Produk</label>
                <input type="text" class="tactile-input" data-item-field="${idx}:name" value="${escapeHtml(item.name)}" placeholder="Mis. Pembuatan Aplikasi Web" />
              </div>
              <div class="field-span-2">
                <label class="field-label">Spesifikasi / Rincian (Opsional)</label>
                <input type="text" class="tactile-input" data-item-field="${idx}:spec" value="${escapeHtml(item.spec)}" placeholder="Detail cakupan pekerjaan atau spesifikasi…" />
              </div>
            </div>
            <div class="form-grid-4">
              <div>
                <label class="field-label">Qty</label>
                <input type="number" min="0" step="any" class="tactile-input" data-item-num="${idx}:qty" value="${item.qty}" />
              </div>
              <div>
                <label class="field-label">Satuan</label>
                <input type="text" class="tactile-input" data-item-field="${idx}:unit" value="${escapeHtml(item.unit)}" placeholder="Paket / Unit / Jam" />
              </div>
              <div>
                <label class="field-label">Harga Satuan</label>
                <input type="number" min="0" step="any" class="tactile-input" data-item-num="${idx}:unitPrice" value="${item.unitPrice}" />
              </div>
              <div>
                <label class="field-label">Diskon (%)</label>
                <input type="number" min="0" max="100" step="any" class="tactile-input" data-item-num="${idx}:discountPct" value="${item.discountPct}" />
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderBanksEditor() {
    const d = getActiveDoc();
    if (!d.payment.banks.length) {
      el.banksList.innerHTML = `<div class="card-3d"><p class="helper-caption">Belum ada rekening pembayaran.</p></div>`;
      return;
    }

    el.banksList.innerHTML = d.payment.banks
      .map(
        (b, idx) => `
        <div class="card-3d">
          <div class="item-card-header">
            <span class="item-badge-title">Rekening #${idx + 1}</span>
            <button type="button" class="btn-tactile btn-sm btn-danger-ghost" data-del-bank="${idx}">Hapus</button>
          </div>
          <div class="form-grid">
            <div>
              <label class="field-label">Nama Bank / Dompet Digital</label>
              <input type="text" class="tactile-input" data-bank-field="${idx}:bankName" value="${escapeHtml(b.bankName)}" placeholder="Bank BCA / Mandiri / Wise" />
            </div>
            <div>
              <label class="field-label">Nomor Rekening</label>
              <input type="text" class="tactile-input" data-bank-field="${idx}:accountNumber" value="${escapeHtml(b.accountNumber)}" placeholder="1234-567-890" />
            </div>
            <div class="field-span-2">
              <label class="field-label">Atas Nama</label>
              <input type="text" class="tactile-input" data-bank-field="${idx}:accountHolder" value="${escapeHtml(b.accountHolder)}" placeholder="PT / Nama Pemilik Rekening" />
            </div>
          </div>
        </div>
      `
      )
      .join('');
  }

  function renderFinancialStripAndLinePills() {
    const d = getActiveDoc();
    if (!d) return;
    const t = window.CalcEngine.calculateTotals(d);
    el.liveGrandTotal.textContent = window.CalcEngine.formatMoney(t.grandTotal, t.currency);
    el.livePaidTotal.textContent = window.CalcEngine.formatMoney(t.amountPaid, t.currency);
    el.liveBalanceDue.textContent = window.CalcEngine.formatMoney(t.balanceDue, t.currency);

    const terbilangStr = d.settings.lang === 'en' ? t.terbilangEn : t.terbilangId;
    el.liveTerbilangText.textContent = `"${terbilangStr}"`;

    document.querySelectorAll('[data-line-pill]').forEach(pill => {
      const idx = Number(pill.dataset.linePill);
      if (t.items[idx]) {
        pill.textContent = window.CalcEngine.formatMoney(t.items[idx].netLine, t.currency);
      }
    });
  }

  // ---------- RENDER LIVE A4 COMMERCIAL SHEET ----------
  function renderA4Sheet() {
    const d = getActiveDoc();
    if (!d) return;

    const tpl = d.settings.template || 'corporate';
    const lang = d.settings.lang === 'en' ? 'en' : 'id';
    const density = d.settings.density || 'balanced';
    const accent = d.settings.accent || '#1d4ed8';
    const L = window.DocPresets.DOC_LABELS[lang];
    const totals = window.CalcEngine.calculateTotals(d);
    const fmt = val => window.CalcEngine.formatMoney(val, totals.currency);

    el.a4Sheet.className = `a4-sheet tpl-${tpl} density-${density}`;
    el.a4Sheet.style.setProperty('--doc-accent', accent);

    const typeHeading = L.types[d.docType] || L.types.invoice;
    const statusLabel = L.statuses[d.status] || d.status.toUpperCase();
    const dueLabel = d.docType === 'quotation' ? L.dueDateQuo : L.dueDateInv;

    const logoHtml =
      d.sender.showLogo && d.sender.logoDataUrl
        ? `<img src="${escapeHtml(d.sender.logoDataUrl)}" alt="Logo" class="doc-logo" />`
        : '';

    const senderMetaLines = [
      d.sender.address,
      [d.sender.phone, d.sender.email].filter(Boolean).join(' · '),
      d.sender.taxId
    ].filter(Boolean);

    const hasAnyDiscountCol = totals.items.some(i => i.discountPct > 0);

    const itemsRowsHtml = totals.items.length
      ? totals.items
          .map(
            (item, idx) => `
            <tr>
              <td style="width:26px">${idx + 1}</td>
              <td>
                <div class="item-title-txt">${escapeHtml(item.name || '-')}</div>
                ${item.spec ? `<div class="item-spec-txt">${escapeHtml(item.spec)}</div>` : ''}
              </td>
              <td class="num-col">${item.qty}</td>
              <td>${escapeHtml(item.unit)}</td>
              <td class="num-col">${escapeHtml(fmt(item.unitPrice))}</td>
              ${hasAnyDiscountCol ? `<td class="num-col">${item.discountPct > 0 ? `${item.discountPct}%` : '-'}</td>` : ''}
              <td class="num-col" style="font-weight:700">${escapeHtml(fmt(item.netLine))}</td>
            </tr>
          `
          )
          .join('')
      : `<tr><td colspan="${hasAnyDiscountCol ? 7 : 6}" style="text-align:center;color:#64748b;padding:18px">Belum ada rincian item pekerjaan/barang.</td></tr>`;

    const terbilangText = lang === 'en' ? totals.terbilangEn : totals.terbilangId;

    const validBanks = (d.payment.banks || []).filter(b => b.bankName || b.accountNumber);
    const qrisHtml =
      d.payment.showQris && d.payment.qrisDataUrl
        ? `<img src="${escapeHtml(d.payment.qrisDataUrl)}" alt="QRIS" class="doc-qris-img" />`
        : '';

    const sigImgHtml =
      d.signatory.showSignature && d.signatory.signatureDataUrl
        ? `<img src="${escapeHtml(d.signatory.signatureDataUrl)}" alt="Tanda Tangan" class="doc-sig-img" />`
        : `<div class="doc-sig-spacer"></div>`;

    const cityDateLine = [d.signatory.city, d.meta.issueDate].filter(Boolean).join(', ');

    el.a4Sheet.innerHTML = `
      <div>
        <!-- HEADER -->
        <header class="doc-head">
          <div class="doc-brand-row">
            ${logoHtml}
            <div>
              <h1 class="doc-sender-name">${escapeHtml(d.sender.businessName || 'Nama Bisnis / Pengirim')}</h1>
              ${d.sender.tagline ? `<p class="doc-sender-sub">${escapeHtml(d.sender.tagline)}</p>` : ''}
              <div class="doc-sender-meta">
                ${senderMetaLines.map(l => `<div>${escapeHtml(l)}</div>`).join('')}
              </div>
            </div>
          </div>
          <div class="doc-title-block">
            <h2 class="doc-type-heading">${escapeHtml(typeHeading)}</h2>
            <span class="doc-stamp stamp-${escapeHtml(d.status)}">${escapeHtml(statusLabel)}</span>
          </div>
        </header>

        <!-- CLIENT & DOCUMENT METADATA -->
        <section class="doc-parties-grid">
          <div>
            <div class="doc-box-label">${escapeHtml(L.billedTo)}</div>
            <div class="doc-client-name">${escapeHtml(d.client.name || 'Nama Klien / Instansi')}</div>
            ${d.client.attn ? `<div style="font-weight:600;color:#334155;margin-top:2px">${escapeHtml(d.client.attn)}</div>` : ''}
            ${d.client.address ? `<div style="color:#475569;margin-top:3px;white-space:pre-line">${escapeHtml(d.client.address)}</div>` : ''}
            ${
              d.client.phone || d.client.email
                ? `<div style="color:#475569;margin-top:2px;font-size:8.6pt">${escapeHtml([d.client.phone, d.client.email].filter(Boolean).join(' · '))}</div>`
                : ''
            }
            ${d.client.taxId ? `<div style="color:#475569;margin-top:2px;font-size:8.5pt">${escapeHtml(d.client.taxId)}</div>` : ''}
          </div>
          <div>
            <table class="doc-meta-table">
              <tr><td>${escapeHtml(L.docNo)}</td><td>${escapeHtml(d.meta.docNumber || '-')}</td></tr>
              <tr><td>${escapeHtml(L.issueDate)}</td><td>${escapeHtml(d.meta.issueDate || '-')}</td></tr>
              ${d.meta.dueDate ? `<tr><td>${escapeHtml(dueLabel)}</td><td>${escapeHtml(d.meta.dueDate)}</td></tr>` : ''}
              ${d.meta.poNumber ? `<tr><td>${escapeHtml(L.poNumber)}</td><td>${escapeHtml(d.meta.poNumber)}</td></tr>` : ''}
            </table>
          </div>
        </section>

        ${
          d.meta.projectTitle
            ? `<div class="doc-subject-bar"><strong>${escapeHtml(L.project)}:</strong> ${escapeHtml(d.meta.projectTitle)}</div>`
            : ''
        }

        <!-- LINE ITEMS TABLE -->
        <table class="doc-items-table">
          <thead>
            <tr>
              <th>${escapeHtml(L.colNo)}</th>
              <th>${escapeHtml(L.colItem)}</th>
              <th class="num-col">${escapeHtml(L.colQty)}</th>
              <th>${escapeHtml(L.colUnit)}</th>
              <th class="num-col">${escapeHtml(L.colPrice)}</th>
              ${hasAnyDiscountCol ? `<th class="num-col">${escapeHtml(L.colDisc)}</th>` : ''}
              <th class="num-col">${escapeHtml(L.colAmount)}</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRowsHtml}
          </tbody>
        </table>

        <!-- SUMMARY & TOTALS -->
        <section class="doc-summary-grid">
          <div>
            ${
              d.settings.showTerbilang
                ? `
                <div class="doc-terbilang-box">
                  <div class="doc-box-label" style="margin-bottom:2px">${escapeHtml(L.terbilang)}</div>
                  <div style="font-style:italic;font-weight:700;color:#0f172a"># ${escapeHtml(terbilangText)} #</div>
                </div>
              `
                : ''
            }
            ${
              d.notes
                ? `
                <div>
                  <div class="doc-box-label">${escapeHtml(L.notesTerms)}</div>
                  <p class="doc-notes-pre">${escapeHtml(d.notes)}</p>
                </div>
              `
                : ''
            }
          </div>

          <div>
            <table class="doc-totals-table">
              <tr>
                <td>${escapeHtml(L.subtotal)}</td>
                <td>${escapeHtml(fmt(totals.subtotal))}</td>
              </tr>
              ${
                totals.globalDiscount > 0
                  ? `<tr><td>${escapeHtml(L.globalDiscount)}</td><td>- ${escapeHtml(fmt(totals.globalDiscount))}</td></tr>`
                  : ''
              }
              ${
                totals.ppnAmount > 0
                  ? `<tr><td>${escapeHtml(L.ppn)} (${totals.ppnRate}%)</td><td>+ ${escapeHtml(fmt(totals.ppnAmount))}</td></tr>`
                  : ''
              }
              ${
                totals.pphAmount > 0
                  ? `<tr><td>${escapeHtml(L.pph)} (${totals.pphRate}%)</td><td>- ${escapeHtml(fmt(totals.pphAmount))}</td></tr>`
                  : ''
              }
              ${
                totals.extraFee > 0
                  ? `<tr><td>${escapeHtml(L.extraFee)}</td><td>+ ${escapeHtml(fmt(totals.extraFee))}</td></tr>`
                  : ''
              }
              <tr class="row-grand-total">
                <td>${escapeHtml(L.grandTotal)}</td>
                <td>${escapeHtml(fmt(totals.grandTotal))}</td>
              </tr>
              ${
                totals.amountPaid > 0
                  ? `
                  <tr>
                    <td>${escapeHtml(L.amountPaid)}</td>
                    <td>- ${escapeHtml(fmt(totals.amountPaid))}</td>
                  </tr>
                  <tr class="row-balance-due">
                    <td>${escapeHtml(L.balanceDue)}</td>
                    <td>${escapeHtml(fmt(totals.balanceDue))}</td>
                  </tr>
                `
                  : ''
              }
            </table>
          </div>
        </section>
      </div>

      <!-- FOOTER: PAYMENT ACCOUNTS, QRIS & SIGNATURE -->
      <footer class="doc-footer-grid">
        <div>
          ${
            validBanks.length || qrisHtml
              ? `
              <div class="doc-box-label">${escapeHtml(L.paymentInfo)}</div>
              <div class="doc-pay-flex">
                ${qrisHtml}
                <div style="display:flex;flex-direction:column;gap:4px;font-size:8.8pt">
                  ${validBanks
                    .map(
                      b => `
                      <div>
                        <strong>${escapeHtml(b.bankName)}</strong>: <span style="font-family:Consolas,monospace;font-weight:700">${escapeHtml(b.accountNumber)}</span>
                        ${b.accountHolder ? `<span style="color:#475569"> a.n. ${escapeHtml(b.accountHolder)}</span>` : ''}
                      </div>
                    `
                    )
                    .join('')}
                </div>
              </div>
            `
              : ''
          }
        </div>

        <div class="doc-sig-box">
          <div style="font-size:8.6pt;color:#475569">${escapeHtml(cityDateLine || L.signatureHeader)}</div>
          ${cityDateLine ? `<div style="font-size:8.6pt;color:#475569">${escapeHtml(L.signatureHeader)}</div>` : ''}
          ${sigImgHtml}
          <div style="font-weight:800;color:#0f172a;border-top:1px solid #94a3b8;padding-top:3px;display:inline-block;min-width:140px">
            ${escapeHtml(d.signatory.name || d.sender.businessName || '____________________')}
          </div>
          ${d.signatory.role ? `<div style="font-size:8.4pt;color:#475569">${escapeHtml(d.signatory.role)}</div>` : ''}
        </div>
      </footer>
    `;
  }

  // ---------- LEDGER TABLE & PRINTABLE LEDGER REPORT ----------
  function renderLedgerAndPrintableReport() {
    const rows = store.map(rec => {
      const d = rec.doc;
      const t = window.CalcEngine.calculateTotals(d);
      return {
        id: rec.id,
        docNo: d.meta.docNumber || '-',
        docType: d.docType.toUpperCase(),
        client: d.client.name || '-',
        status: d.status.toUpperCase(),
        currency: t.currency,
        grandTotal: t.grandTotal,
        balanceDue: t.balanceDue,
        fmtTotal: window.CalcEngine.formatMoney(t.grandTotal, t.currency),
        fmtDue: window.CalcEngine.formatMoney(t.balanceDue, t.currency)
      };
    });

    el.ledgerTableWrap.innerHTML = `
      <table class="ledger-table">
        <thead>
          <tr>
            <th>No. Dokumen</th>
            <th>Tipe</th>
            <th>Klien</th>
            <th>Status</th>
            <th style="text-align:right">Total Nilai</th>
            <th style="text-align:right">Sisa Tagihan</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              r => `
              <tr class="ledger-row" data-open-doc="${escapeHtml(r.id)}">
                <td style="font-family:Consolas,monospace;font-weight:700">${escapeHtml(r.docNo)}</td>
                <td>${escapeHtml(r.docType)}</td>
                <td>${escapeHtml(r.client)}</td>
                <td>${escapeHtml(r.status)}</td>
                <td style="text-align:right;font-variant-numeric:tabular-nums">${escapeHtml(r.fmtTotal)}</td>
                <td style="text-align:right;font-variant-numeric:tabular-nums">${escapeHtml(r.fmtDue)}</td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    `;

    el.printLedgerReport.innerHTML = `
      <div style="border-bottom:2px solid #0284c7;padding-bottom:10px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:baseline">
        <div>
          <h1 style="margin:0;font-size:17pt;color:#0f172a">Laporan Buku Rekap Penawaran &amp; Invoice</h1>
          <p style="margin:4px 0 0;font-size:9.5pt;color:#475569">Total Dokumen Tercatat: <strong>${rows.length}</strong> · Tanggal Cetak: ${new Date().toISOString().slice(0, 10)}</p>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:9.5pt">
        <thead>
          <tr style="background:#f1f5f9;border-bottom:2px solid #94a3b8">
            <th style="padding:7px;text-align:left">No. Dokumen</th>
            <th style="padding:7px;text-align:left">Tipe</th>
            <th style="padding:7px;text-align:left">Klien</th>
            <th style="padding:7px;text-align:left">Status</th>
            <th style="padding:7px;text-align:right">Total Nilai</th>
            <th style="padding:7px;text-align:right">Sisa Tagihan</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              r => `
              <tr style="border-bottom:1px solid #cbd5e1">
                <td style="padding:6px 7px;font-family:Consolas,monospace">${escapeHtml(r.docNo)}</td>
                <td style="padding:6px 7px">${escapeHtml(r.docType)}</td>
                <td style="padding:6px 7px">${escapeHtml(r.client)}</td>
                <td style="padding:6px 7px">${escapeHtml(r.status)}</td>
                <td style="padding:6px 7px;text-align:right">${escapeHtml(r.fmtTotal)}</td>
                <td style="padding:6px 7px;text-align:right">${escapeHtml(r.fmtDue)}</td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
      <footer style="margin-top:26px;padding-top:10px;border-top:1px solid #cbd5e1;font-size:9pt;color:#475569;display:flex;justify-content:space-between">
        <span>Dicetak dari Invoice &amp; Quotation Pro</span>
        <strong>Developed by Muhammad Ma'mun, S.Sos</strong>
      </footer>
    `;
  }

  // ---------- PAPER SCALING & IMAGE RESIZER ----------
  function updatePaperScale() {
    if (!el.paperViewport || !el.a4Sheet) return;
    const sheetWidthPx = 794;
    let scale = 1;
    if (zoomMode === 'fit') {
      const avail = el.paperViewport.clientWidth - 36;
      if (avail > 180) {
        scale = Math.min(1, Math.max(0.36, avail / sheetWidthPx));
      }
    } else {
      scale = parseFloat(zoomMode) || 1;
    }
    el.paperScaleShell.style.transform = `scale(${scale.toFixed(3)})`;
    const rawHeight = el.a4Sheet.offsetHeight || 1123;
    el.paperScaleShell.style.height = `${Math.ceil(rawHeight * scale)}px`;
  }

  function resizeUploadedImage(file, maxDim = 360, asPng = true) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(asPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.86));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // ---------- EVENTS ----------
  function bindStaticEvents() {
    // Tabs
    document.querySelectorAll('.ed-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const target = tabBtn.dataset.tab;
        document.querySelectorAll('.ed-tab').forEach(b => {
          const active = b.dataset.tab === target;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        document.querySelectorAll('.tab-panel').forEach(p => {
          p.classList.toggle('active', p.id === `panel-${target}`);
        });
      });
    });

    // Mobile mode switcher
    document.querySelectorAll('.mobile-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.viewMode;
        document.querySelectorAll('.mobile-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
        if (mode === 'preview') {
          el.studioMain.setAttribute('data-mobile-view', 'preview');
          setTimeout(updatePaperScale, 30);
        } else {
          el.studioMain.removeAttribute('data-mobile-view');
          if (mode === 'ledger') {
            document.querySelector('.ed-tab[data-tab="sender"]').click();
          }
        }
      });
    });

    // Document switcher & lifecycle actions
    el.docSelect.addEventListener('change', () => {
      activeId = el.docSelect.value;
      persistLocal();
      populateAllFormFields();
      renderFinancialStripAndLinePills();
      renderA4Sheet();
      updatePaperScale();
    });

    document.getElementById('btn-duplicate-doc').addEventListener('click', () => {
      const copy = JSON.parse(JSON.stringify(getActiveDoc()));
      copy.title = `${copy.title} (Salinan)`;
      const newRec = { id: `doc_${Date.now().toString(36)}`, updatedAt: new Date().toISOString(), doc: copy };
      store.unshift(newRec);
      activeId = newRec.id;
      refreshAllViews(true);
      showToast('Dokumen berhasil diduplikasi.');
    });

    document.getElementById('btn-convert-inv').addEventListener('click', () => {
      const cur = getActiveDoc();
      const converted = window.CalcEngine.convertQuotationToInvoice(cur);
      const newRec = { id: `doc_${Date.now().toString(36)}`, updatedAt: new Date().toISOString(), doc: converted };
      store.unshift(newRec);
      activeId = newRec.id;
      refreshAllViews(true);
      showToast('Quotation berhasil dikonversi menjadi Invoice baru!');
    });

    document.getElementById('btn-delete-doc').addEventListener('click', async () => {
      if (store.length <= 1) {
        showToast('Minimal harus ada 1 dokumen aktif.');
        return;
      }
      const deleted = activeId;
      store = store.filter(r => r.id !== deleted);
      activeId = store[0].id;
      persistLocal();
      try {
        await fetch(`/api/docs/${encodeURIComponent(deleted)}`, { method: 'DELETE' });
      } catch {
        // Offline ok
      }
      refreshAllViews(true);
      showToast('Dokumen dihapus.');
    });

    el.presetSelect.addEventListener('change', () => {
      const key = el.presetSelect.value;
      if (!key) return;
      const preset = window.DocPresets.clonePreset(key);
      const newRec = { id: `doc_${Date.now().toString(36)}`, updatedAt: new Date().toISOString(), doc: preset };
      store.unshift(newRec);
      activeId = newRec.id;
      el.presetSelect.value = '';
      refreshAllViews(true);
      updatePaperScale();
      showToast('Dokumen baru dari preset siap diedit.');
    });

    document.getElementById('btn-theme').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-studio-theme') || 'dark';
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-studio-theme', next);
      localStorage.setItem(THEME_KEY, next);
    });

    // Auto document number & +14d button
    document.getElementById('btn-auto-docno').addEventListener('click', () => {
      const d = getActiveDoc();
      const prefixMap = { quotation: 'QUO', invoice: 'INV', proforma: 'PRO', receipt: 'KWT' };
      const pfx = prefixMap[d.docType] || 'INV';
      const now = new Date();
      const ym = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
      const seq = String(store.length + 1).padStart(3, '0');
      d.meta.docNumber = `${pfx}/${ym}/${seq}`;
      el.docNo.value = d.meta.docNumber;
      refreshAllViews(false);
    });

    document.querySelectorAll('[data-net-days]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = getActiveDoc();
        const baseStr = d.meta.issueDate || new Date().toISOString().slice(0, 10);
        const dt = new Date(baseStr + 'T00:00:00Z');
        dt.setUTCDate(dt.getUTCDate() + Number(btn.dataset.netDays));
        d.meta.dueDate = dt.toISOString().slice(0, 10);
        el.dueDate.value = d.meta.dueDate;
        refreshAllViews(false);
      });
    });

    // Direct field bindings
    const directInputs = [
      [el.title, v => { getActiveDoc().title = v; }],
      [el.docType, v => { getActiveDoc().docType = v; }],
      [el.status, v => { getActiveDoc().status = v; }],
      [el.docNo, v => { getActiveDoc().meta.docNumber = v; }],
      [el.currency, v => { getActiveDoc().currency = v; }],
      [el.issueDate, v => { getActiveDoc().meta.issueDate = v; }],
      [el.dueDate, v => { getActiveDoc().meta.dueDate = v; }],
      [el.poNumber, v => { getActiveDoc().meta.poNumber = v; }],
      [el.project, v => { getActiveDoc().meta.projectTitle = v; }],
      [el.clientName, v => { getActiveDoc().client.name = v; }],
      [el.clientAttn, v => { getActiveDoc().client.attn = v; }],
      [el.clientAddress, v => { getActiveDoc().client.address = v; }],
      [el.clientEmail, v => { getActiveDoc().client.email = v; }],
      [el.clientPhone, v => { getActiveDoc().client.phone = v; }],
      [el.clientTax, v => { getActiveDoc().client.taxId = v; }],
      [el.discType, v => { getActiveDoc().taxAndTerms.discountType = v; }],
      [el.discVal, v => { getActiveDoc().taxAndTerms.discountValue = Math.max(0, Number(v) || 0); }],
      [el.ppn, v => { getActiveDoc().taxAndTerms.ppnRate = Math.max(0, Number(v) || 0); }],
      [el.pph, v => { getActiveDoc().taxAndTerms.pphRate = Math.max(0, Number(v) || 0); }],
      [el.extraFee, v => { getActiveDoc().taxAndTerms.extraFee = Math.max(0, Number(v) || 0); }],
      [el.amountPaid, v => { getActiveDoc().taxAndTerms.amountPaid = Math.max(0, Number(v) || 0); }],
      [el.notes, v => { getActiveDoc().notes = v; }],
      [el.sigName, v => { getActiveDoc().signatory.name = v; }],
      [el.sigRole, v => { getActiveDoc().signatory.role = v; }],
      [el.sigCity, v => { getActiveDoc().signatory.city = v; }],
      [el.senderName, v => { getActiveDoc().sender.businessName = v; }],
      [el.senderTagline, v => { getActiveDoc().sender.tagline = v; }],
      [el.senderAddress, v => { getActiveDoc().sender.address = v; }],
      [el.senderEmail, v => { getActiveDoc().sender.email = v; }],
      [el.senderPhone, v => { getActiveDoc().sender.phone = v; }],
      [el.senderTax, v => { getActiveDoc().sender.taxId = v; }]
    ];

    for (const [node, setter] of directInputs) {
      node.addEventListener('input', () => {
        setter(node.value);
        refreshAllViews(false);
        updatePaperScale();
      });
    }

    // Quick tax / materai / DP buttons
    document.querySelectorAll('[data-set-ppn]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rate = Number(btn.dataset.setPpn);
        getActiveDoc().taxAndTerms.ppnRate = rate;
        el.ppn.value = rate;
        refreshAllViews(false);
      });
    });

    document.querySelectorAll('[data-set-pph]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rate = Number(btn.dataset.setPph);
        getActiveDoc().taxAndTerms.pphRate = rate;
        el.pph.value = rate;
        refreshAllViews(false);
      });
    });

    document.getElementById('btn-materai-10k').addEventListener('click', () => {
      getActiveDoc().taxAndTerms.extraFee = 10000;
      el.extraFee.value = 10000;
      refreshAllViews(false);
    });

    document.getElementById('btn-materai-zero').addEventListener('click', () => {
      getActiveDoc().taxAndTerms.extraFee = 0;
      el.extraFee.value = 0;
      refreshAllViews(false);
    });

    document.getElementById('btn-dp-50').addEventListener('click', () => {
      const d = getActiveDoc();
      const t = window.CalcEngine.calculateTotals(d);
      const half = window.CalcEngine.roundCurrency(t.grandTotal * 0.5, d.currency);
      d.taxAndTerms.amountPaid = half;
      d.status = 'partial';
      el.amountPaid.value = half;
      el.status.value = 'partial';
      refreshAllViews(false);
    });

    document.getElementById('btn-paid-full').addEventListener('click', () => {
      const d = getActiveDoc();
      const t = window.CalcEngine.calculateTotals(d);
      d.taxAndTerms.amountPaid = t.grandTotal;
      d.status = 'paid';
      el.amountPaid.value = t.grandTotal;
      el.status.value = 'paid';
      refreshAllViews(false);
    });

    document.getElementById('btn-paid-zero').addEventListener('click', () => {
      const d = getActiveDoc();
      d.taxAndTerms.amountPaid = 0;
      el.amountPaid.value = 0;
      refreshAllViews(false);
    });

    el.showTerbilang.addEventListener('change', () => {
      getActiveDoc().settings.showTerbilang = el.showTerbilang.checked;
      refreshAllViews(false);
    });

    // Image Uploads (Logo, QRIS, Signature)
    el.showLogo.addEventListener('change', () => {
      getActiveDoc().sender.showLogo = el.showLogo.checked;
      refreshAllViews(false);
    });

    el.logoFile.addEventListener('change', async () => {
      const file = el.logoFile.files?.[0];
      if (!file) return;
      try {
        const url = await resizeUploadedImage(file, 360, true);
        const d = getActiveDoc();
        d.sender.logoDataUrl = url;
        d.sender.showLogo = true;
        el.showLogo.checked = true;
        el.logoStatus.textContent = 'Logo siap ditampilkan.';
        refreshAllViews(false);
        showToast('Logo bisnis berhasil dimuat.');
      } catch {
        showToast('Gagal memuat logo.');
      }
      el.logoFile.value = '';
    });

    document.getElementById('btn-clear-logo').addEventListener('click', () => {
      const d = getActiveDoc();
      d.sender.logoDataUrl = '';
      d.sender.showLogo = false;
      el.showLogo.checked = false;
      el.logoStatus.textContent = 'Belum ada logo.';
      refreshAllViews(false);
    });

    el.showQris.addEventListener('change', () => {
      getActiveDoc().payment.showQris = el.showQris.checked;
      refreshAllViews(false);
    });

    el.qrisFile.addEventListener('change', async () => {
      const file = el.qrisFile.files?.[0];
      if (!file) return;
      try {
        const url = await resizeUploadedImage(file, 360, true);
        const d = getActiveDoc();
        d.payment.qrisDataUrl = url;
        d.payment.showQris = true;
        el.showQris.checked = true;
        el.qrisStatus.textContent = 'Gambar QRIS siap ditampilkan.';
        refreshAllViews(false);
        showToast('Gambar QRIS berhasil dimuat.');
      } catch {
        showToast('Gagal memuat gambar QRIS.');
      }
      el.qrisFile.value = '';
    });

    document.getElementById('btn-clear-qris').addEventListener('click', () => {
      const d = getActiveDoc();
      d.payment.qrisDataUrl = '';
      d.payment.showQris = false;
      el.showQris.checked = false;
      el.qrisStatus.textContent = 'Belum ada gambar QRIS.';
      refreshAllViews(false);
    });

    el.showSig.addEventListener('change', () => {
      getActiveDoc().signatory.showSignature = el.showSig.checked;
      refreshAllViews(false);
    });

    el.sigFile.addEventListener('change', async () => {
      const file = el.sigFile.files?.[0];
      if (!file) return;
      try {
        const url = await resizeUploadedImage(file, 360, true);
        const d = getActiveDoc();
        d.signatory.signatureDataUrl = url;
        d.signatory.showSignature = true;
        el.showSig.checked = true;
        el.sigStatus.textContent = 'Gambar TTD siap ditampilkan.';
        refreshAllViews(false);
        showToast('Tanda tangan / stempel berhasil dimuat.');
      } catch {
        showToast('Gagal memuat gambar tanda tangan.');
      }
      el.sigFile.value = '';
    });

    document.getElementById('btn-clear-sig').addEventListener('click', () => {
      const d = getActiveDoc();
      d.signatory.signatureDataUrl = '';
      d.signatory.showSignature = false;
      el.showSig.checked = false;
      el.sigStatus.textContent = 'Belum ada gambar tanda tangan.';
      refreshAllViews(false);
    });

    // Delegated inputs for items & banks
    document.getElementById('editor-scroll').addEventListener('input', e => {
      const t = e.target;
      const d = getActiveDoc();
      if (!d) return;

      if (t.dataset.itemField) {
        const [idx, key] = t.dataset.itemField.split(':');
        d.items[Number(idx)][key] = t.value;
        refreshAllViews(false);
        updatePaperScale();
      } else if (t.dataset.itemNum) {
        const [idx, key] = t.dataset.itemNum.split(':');
        d.items[Number(idx)][key] = Math.max(0, Number(t.value) || 0);
        refreshAllViews(false);
      } else if (t.dataset.bankField) {
        const [idx, key] = t.dataset.bankField.split(':');
        d.payment.banks[Number(idx)][key] = t.value;
        refreshAllViews(false);
      }
    });

    // Delegated clicks for items, banks, and ledger rows
    document.getElementById('editor-scroll').addEventListener('click', e => {
      const row = e.target.closest('[data-open-doc]');
      if (row) {
        activeId = row.dataset.openDoc;
        persistLocal();
        populateAllFormFields();
        renderDocDropdown();
        renderFinancialStripAndLinePills();
        renderA4Sheet();
        showToast('Dokumen dibuka.');
        return;
      }

      const btn = e.target.closest('button');
      if (!btn) return;
      const d = getActiveDoc();

      if (btn.dataset.delItem !== undefined) {
        d.items.splice(Number(btn.dataset.delItem), 1);
        renderItemsEditor();
        refreshAllViews(false);
      } else if (btn.dataset.moveItem) {
        const [idxStr, dirStr] = btn.dataset.moveItem.split(':');
        const idx = Number(idxStr);
        const nextIdx = idx + Number(dirStr);
        if (d.items[nextIdx]) {
          const tmp = d.items[idx];
          d.items[idx] = d.items[nextIdx];
          d.items[nextIdx] = tmp;
          renderItemsEditor();
          refreshAllViews(false);
        }
      } else if (btn.dataset.delBank !== undefined) {
        d.payment.banks.splice(Number(btn.dataset.delBank), 1);
        renderBanksEditor();
        refreshAllViews(false);
      }
    });

    document.getElementById('btn-add-item').addEventListener('click', () => {
      getActiveDoc().items.push({ name: '', spec: '', qty: 1, unit: 'Paket', unitPrice: 0, discountPct: 0 });
      renderItemsEditor();
      refreshAllViews(false);
      updatePaperScale();
    });

    document.getElementById('btn-add-bank').addEventListener('click', () => {
      getActiveDoc().payment.banks.push({ bankName: '', accountNumber: '', accountHolder: '' });
      renderBanksEditor();
      refreshAllViews(false);
    });

    // Design Ribbon
    document.querySelectorAll('[data-template]').forEach(btn => {
      btn.addEventListener('click', () => {
        getActiveDoc().settings.template = btn.dataset.template;
        syncSegmented('[data-template]', 'template', btn.dataset.template);
        refreshAllViews(false);
        updatePaperScale();
      });
    });

    document.querySelectorAll('[data-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        getActiveDoc().settings.lang = btn.dataset.lang;
        syncSegmented('[data-lang]', 'lang', btn.dataset.lang);
        refreshAllViews(false);
      });
    });

    el.ctrlDensity.addEventListener('change', () => {
      getActiveDoc().settings.density = el.ctrlDensity.value;
      refreshAllViews(false);
      updatePaperScale();
    });

    document.querySelectorAll('.color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        const c = dot.dataset.accent;
        getActiveDoc().settings.accent = c;
        el.ctrlCustomColor.value = c;
        refreshAllViews(false);
      });
    });

    el.ctrlCustomColor.addEventListener('input', () => {
      getActiveDoc().settings.accent = el.ctrlCustomColor.value;
      refreshAllViews(false);
    });

    el.ctrlZoom.addEventListener('change', () => {
      zoomMode = el.ctrlZoom.value;
      updatePaperScale();
    });

    // WhatsApp, CSV, JSON & Print Actions
    document.getElementById('btn-copy-wa').addEventListener('click', async () => {
      const d = getActiveDoc();
      const msg = window.CalcEngine.buildWhatsAppMessage(d);
      try {
        await navigator.clipboard.writeText(msg);
        showToast('Pesan pengantar WhatsApp berhasil disalin!');
      } catch {
        showToast('Gagal menyalin pesan WhatsApp.');
      }
    });

    document.getElementById('btn-export-csv').addEventListener('click', () => {
      const header = ['No_Dokumen', 'Tipe', 'Status', 'Tanggal', 'Jatuh_Tempo', 'Klien', 'Mata_Uang', 'Total_Nilai', 'Telah_Dibayar', 'Sisa_Tagihan'];
      const lines = [header.join(',')];
      for (const rec of store) {
        const d = rec.doc;
        const t = window.CalcEngine.calculateTotals(d);
        const cols = [
          d.meta.docNumber,
          d.docType,
          d.status,
          d.meta.issueDate,
          d.meta.dueDate,
          d.client.name,
          t.currency,
          t.grandTotal,
          t.amountPaid,
          t.balanceDue
        ].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`);
        lines.push(cols.join(','));
      }
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rekap-invoice-quotation-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('File Rekap CSV berhasil diunduh.');
    });

    document.getElementById('btn-export-json').addEventListener('click', () => {
      const d = getActiveDoc();
      const slug = (d.meta.docNumber || d.title || 'dokumen')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug}-backup.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup JSON berhasil diunduh.');
    });

    document.getElementById('input-import-json').addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const clean = window.DocPresets.sanitizeDocument(parsed);
          const newRec = { id: `doc_${Date.now().toString(36)}`, updatedAt: new Date().toISOString(), doc: clean };
          store.unshift(newRec);
          activeId = newRec.id;
          refreshAllViews(true);
          updatePaperScale();
          showToast('Dokumen JSON berhasil diimpor.');
        } catch {
          showToast('File JSON tidak valid.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('btn-print-doc').addEventListener('click', () => {
      document.body.classList.remove('printing-ledger');
      window.print();
    });

    document.getElementById('btn-print-ledger').addEventListener('click', () => {
      renderLedgerAndPrintableReport();
      document.body.classList.add('printing-ledger');
      window.print();
      setTimeout(() => {
        document.body.classList.remove('printing-ledger');
      }, 400);
    });
  }

  init();
})();
