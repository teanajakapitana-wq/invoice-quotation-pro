'use strict';

/**
 * Invoice & Quotation Pro — Bilingual Labels, Starter Presets & Schema Sanitizer
 * Shared by Node.js backend and browser studio (window.DocPresets).
 * Developed by Muhammad Ma'mun, S.Sos
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DocPresets = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DOC_LABELS = {
    id: {
      types: {
        quotation: 'PENAWARAN HARGA',
        invoice: 'INVOICE TAGIHAN',
        proforma: 'PROFORMA INVOICE',
        receipt: 'KWITANSI PEMBAYARAN'
      },
      statuses: {
        draft: 'DRAF',
        sent: 'TERKIRIM',
        approved: 'DISETUJUI',
        unpaid: 'BELUM DIBAYAR',
        partial: 'DP TERBAYAR',
        paid: 'LUNAS'
      },
      docNo: 'No. Dokumen',
      issueDate: 'Tanggal Terbit',
      dueDateQuo: 'Berlaku s/d',
      dueDateInv: 'Jatuh Tempo',
      poNumber: 'Ref / No. PO',
      billedTo: 'Ditujukan Kepada',
      project: 'Perihal / Proyek',
      colNo: '#',
      colItem: 'Deskripsi Layanan / Barang',
      colQty: 'Qty',
      colUnit: 'Satuan',
      colPrice: 'Harga Satuan',
      colDisc: 'Diskon',
      colAmount: 'Jumlah',
      subtotal: 'Subtotal',
      globalDiscount: 'Diskon Tambahan',
      ppn: 'PPN',
      pph: 'Potongan PPh 23',
      extraFee: 'Biaya Materai / Lainnya',
      grandTotal: 'Total Nilai',
      amountPaid: 'Telah Dibayar / DP',
      balanceDue: 'Sisa Tagihan',
      terbilang: 'Terbilang',
      paymentInfo: 'Rekening & Kanal Pembayaran',
      notesTerms: 'Catatan & Syarat Ketentuan',
      signatureHeader: 'Hormat Kami,'
    },
    en: {
      types: {
        quotation: 'QUOTATION',
        invoice: 'INVOICE',
        proforma: 'PROFORMA INVOICE',
        receipt: 'OFFICIAL RECEIPT'
      },
      statuses: {
        draft: 'DRAFT',
        sent: 'SENT',
        approved: 'APPROVED',
        unpaid: 'UNPAID',
        partial: 'PARTIALLY PAID',
        paid: 'PAID IN FULL'
      },
      docNo: 'Document No.',
      issueDate: 'Issue Date',
      dueDateQuo: 'Valid Until',
      dueDateInv: 'Due Date',
      poNumber: 'Ref / PO No.',
      billedTo: 'Prepared For / Bill To',
      project: 'Project / Subject',
      colNo: '#',
      colItem: 'Item & Description',
      colQty: 'Qty',
      colUnit: 'Unit',
      colPrice: 'Unit Price',
      colDisc: 'Disc',
      colAmount: 'Amount',
      subtotal: 'Subtotal',
      globalDiscount: 'Discount',
      ppn: 'VAT / Tax',
      pph: 'Withholding Tax',
      extraFee: 'Stamp Duty / Extra Fee',
      grandTotal: 'Grand Total',
      amountPaid: 'Amount Paid / Deposit',
      balanceDue: 'Balance Due',
      terbilang: 'Amount in Words',
      paymentInfo: 'Payment Instructions',
      notesTerms: 'Notes & Terms',
      signatureHeader: 'Authorized Signature,'
    }
  };

  const PRESETS = {
    web_quo_id: {
      title: 'Penawaran Sistem Digital Sekolah (QUO)',
      docType: 'quotation',
      status: 'sent',
      currency: 'IDR',
      settings: {
        template: 'corporate',
        lang: 'id',
        accent: '#1d4ed8',
        density: 'balanced',
        showTerbilang: true
      },
      sender: {
        businessName: 'Nusantara Digital Solusi',
        tagline: 'Software Development · Cloud Deployment · IT Consultant',
        address: 'Jl. Pajajaran No. 48, Bogor, Jawa Barat 16143',
        email: 'halo@nusantaradigital.id',
        phone: '+62 812-8800-9911',
        taxId: 'NPWP: 91.240.881.2-403.000',
        logoDataUrl: '',
        showLogo: false
      },
      client: {
        name: 'Yayasan Pendidikan Islam Al-Hikmah',
        attn: 'Bpk. Drs. H. Suryadi, M.Pd. (Kepala Madrasah)',
        address: 'Jl. Raya Pendidikan No. 12, Kab. Bogor, Jawa Barat',
        email: 'sekretariat@alhikmah.sch.id',
        phone: '+62 857-1122-3344',
        taxId: ''
      },
      meta: {
        docNumber: 'QUO/2026/12/001',
        issueDate: '2026-12-07',
        dueDate: '2026-12-21',
        poNumber: 'RFP-PKKM-2026',
        projectTitle: 'Pengembangan Portal Absensi Digital Real-Time & E-Arsip PKKM'
      },
      items: [
        {
          name: 'Aplikasi Web Presensi Siswa & Guru Real-Time',
          spec: 'Dashboard admin, scan QR/kartu, rekap bulanan PDF/Excel otomatis untuk 500+ siswa.',
          qty: 1,
          unit: 'Paket',
          unitPrice: 7500000,
          discountPct: 0
        },
        {
          name: 'Modul E-Arsip Evaluasi Mutu & Bukti Fisik (5 Komponen)',
          spec: 'Manajemen unggah dokumen bukti fisik, indikator kesiapan, dan cetak laporan pengawas.',
          qty: 1,
          unit: 'Paket',
          unitPrice: 5500000,
          discountPct: 10
        },
        {
          name: 'Setup Cloud Server, Domain SSL & Pelatihan Operator',
          spec: 'Konfigurasi server produksi 1 tahun + sesi pelatihan tatap muka 2 hari untuk guru & staf.',
          qty: 1,
          unit: 'Paket',
          unitPrice: 2000000,
          discountPct: 0
        }
      ],
      taxAndTerms: {
        discountType: 'percent',
        discountValue: 0,
        ppnRate: 11,
        pphRate: 0,
        extraFee: 10000,
        amountPaid: 0
      },
      payment: {
        banks: [
          { bankName: 'Bank BCA', accountNumber: '7310-889-421', accountHolder: 'PT Nusantara Digital Solusi' },
          { bankName: 'Bank Syariah Indonesia (BSI)', accountNumber: '7199-440-118', accountHolder: 'PT Nusantara Digital Solusi' }
        ],
        qrisDataUrl: '',
        showQris: false
      },
      notes: '1. Penawaran harga berlaku selama 14 hari kalender sejak tanggal diterbitkan.\n2. Termin pembayaran: DP 50% saat SPK ditandatangani, pelunasan 50% setelah serah terima (UAT).\n3. Garansi pemeliharaan teknis & perbaikan bug gratis selama 3 bulan pasca go-live.',
      signatory: {
        name: "Muhammad Ma'mun, S.Sos",
        role: 'Principal Consultant',
        city: 'Bogor',
        signatureDataUrl: '',
        showSignature: false
      }
    },

    agency_inv_id: {
      title: 'Invoice Produksi Konten & Otomasi AI (DP 50%)',
      docType: 'invoice',
      status: 'partial',
      currency: 'IDR',
      settings: {
        template: 'executive',
        lang: 'id',
        accent: '#0f766e',
        density: 'balanced',
        showTerbilang: true
      },
      sender: {
        businessName: 'MUSE Creative & Automation Studio',
        tagline: 'Short-Form Video Engine · AI Workflow · Brand Growth',
        address: 'South Quarter Tower A Lt. 18, Jakarta Selatan',
        email: 'billing@musestudio.id',
        phone: '+62 811-9044-2210',
        taxId: '',
        logoDataUrl: '',
        showLogo: false
      },
      client: {
        name: 'PT Kopi Kenangan Nusantara',
        attn: 'Divisi Brand & Digital Marketing',
        address: 'SCBD Lot 9, Jakarta Selatan',
        email: 'finance@kopinusantara.co.id',
        phone: '+62 21-5099-1122',
        taxId: 'NPWP: 02.889.112.4-012.000'
      },
      meta: {
        docNumber: 'INV/2026/12/018',
        issueDate: '2026-12-07',
        dueDate: '2026-12-14',
        poNumber: 'PO-MKT-2026-884',
        projectTitle: 'Paket Produksi 30 Video Reels/Shorts Kampanye Akhir Tahun + Hook Testing'
      },
      items: [
        {
          name: 'Produksi & Editing 30 Video Vertikal (Reels / Shorts / TikTok)',
          spec: 'Riset viral hook, scriptwriting, motion caption dinamis, sound design, dan color grading.',
          qty: 30,
          unit: 'Video',
          unitPrice: 450000,
          discountPct: 0
        },
        {
          name: 'Setup Dashboard Otomasi Jadwal Upload & Analitik Retensi',
          spec: 'Integrasi pelaporan performa mingguan & bank 100 variasi hook pembuka.',
          qty: 1,
          unit: 'Paket',
          unitPrice: 3500000,
          discountPct: 0
        }
      ],
      taxAndTerms: {
        discountType: 'amount',
        discountValue: 500000,
        ppnRate: 0,
        pphRate: 2,
        extraFee: 10000,
        amountPaid: 8000000
      },
      payment: {
        banks: [
          { bankName: 'Bank Mandiri', accountNumber: '133-00-2298441-0', accountHolder: 'MUSE Creative Studio' },
          { bankName: 'Bank BCA', accountNumber: '5420-991-008', accountHolder: 'MUSE Creative Studio' }
        ],
        qrisDataUrl: '',
        showQris: false
      },
      notes: '1. DP Termin 1 sebesar Rp 8.000.000 telah diterima dengan baik.\n2. Mohon sertakan nomor invoice (INV/2026/12/018) pada berita transfer pelunasan.\n3. Bukti potong PPh 23 (2%) mohon dikirimkan ke email billing@musestudio.id.',
      signatory: {
        name: "Muhammad Ma'mun, S.Sos",
        role: 'Managing Director',
        city: 'Jakarta',
        signatureDataUrl: '',
        showSignature: false
      }
    },

    saas_inv_en: {
      title: 'International Engineering Retainer (USD)',
      docType: 'invoice',
      status: 'unpaid',
      currency: 'USD',
      settings: {
        template: 'minimal',
        lang: 'en',
        accent: '#111827',
        density: 'balanced',
        showTerbilang: true
      },
      sender: {
        businessName: 'N3ON Engineering Labs',
        tagline: 'Autonomous AI Systems · Full-Stack Product Engineering',
        address: 'Jakarta, Indonesia',
        email: 'ops@n3onlabs.dev',
        phone: '+62 812-0000-7788',
        taxId: '',
        logoDataUrl: '',
        showLogo: false
      },
      client: {
        name: 'Apex Cloud Ventures Pte. Ltd.',
        attn: ' Marcus Vance — VP of Engineering',
        address: '160 Robinson Road, #14-04 SBF Center, Singapore 068914',
        email: 'ap@apexcloud.sg',
        phone: '+65 6812 4490',
        taxId: 'UEN: 202319482K'
      },
      meta: {
        docNumber: 'INV-2026-109',
        issueDate: '2026-12-07',
        dueDate: '2026-12-21',
        poNumber: 'SOW-2026-Q4',
        projectTitle: 'AI Agent Pipeline & Cloudflare Edge API Sprint (December 2026)'
      },
      items: [
        {
          name: 'Principal AI & Backend Engineering Sprint',
          spec: 'Design and deployment of multi-agent worker orchestration, rate limiting, and telemetry.',
          qty: 40,
          unit: 'Hours',
          unitPrice: 65,
          discountPct: 0
        },
        {
          name: 'Chrome Extension MV3 Companion Build',
          spec: 'Side-panel UI, Shadow DOM content extractor, and automated end-to-end test suite.',
          qty: 1,
          unit: 'Milestone',
          unitPrice: 950,
          discountPct: 0
        }
      ],
      taxAndTerms: {
        discountType: 'percent',
        discountValue: 0,
        ppnRate: 0,
        pphRate: 0,
        extraFee: 0,
        amountPaid: 0
      },
      payment: {
        banks: [
          { bankName: 'Wise USD Account (ACH / Wire)', accountNumber: '831000492811 (Routing: 026073150)', accountHolder: 'N3ON Engineering Labs' },
          { bankName: 'Bank Mandiri (SWIFT: BMRIIDJA)', accountNumber: '133-00-9918271-2', accountHolder: "Muhammad Ma'mun" }
        ],
        qrisDataUrl: '',
        showQris: false
      },
      notes: 'Payment terms: Net 14 days via Wise USD ACH or international SWIFT wire.\nAll source code IP transfers upon full settlement per Master Services Agreement.',
      signatory: {
        name: "Muhammad Ma'mun, S.Sos",
        role: 'Principal Engineer',
        city: 'Jakarta',
        signatureDataUrl: '',
        showSignature: false
      }
    },

    blank: {
      title: 'Dokumen Baru Kosong',
      docType: 'quotation',
      status: 'draft',
      currency: 'IDR',
      settings: {
        template: 'corporate',
        lang: 'id',
        accent: '#1d4ed8',
        density: 'balanced',
        showTerbilang: true
      },
      sender: {
        businessName: '',
        tagline: '',
        address: '',
        email: '',
        phone: '',
        taxId: '',
        logoDataUrl: '',
        showLogo: false
      },
      client: {
        name: '',
        attn: '',
        address: '',
        email: '',
        phone: '',
        taxId: ''
      },
      meta: {
        docNumber: 'QUO/2026/12/001',
        issueDate: '2026-12-07',
        dueDate: '2026-12-21',
        poNumber: '',
        projectTitle: ''
      },
      items: [
        { name: '', spec: '', qty: 1, unit: 'Paket', unitPrice: 0, discountPct: 0 }
      ],
      taxAndTerms: {
        discountType: 'percent',
        discountValue: 0,
        ppnRate: 0,
        pphRate: 0,
        extraFee: 0,
        amountPaid: 0
      },
      payment: {
        banks: [{ bankName: '', accountNumber: '', accountHolder: '' }],
        qrisDataUrl: '',
        showQris: false
      },
      notes: '',
      signatory: {
        name: '',
        role: '',
        city: '',
        signatureDataUrl: '',
        showSignature: false
      }
    }
  };

  function clonePreset(key = 'web_quo_id') {
    const src = PRESETS[key] || PRESETS.web_quo_id;
    return JSON.parse(JSON.stringify(src));
  }

  function safeImageDataUrl(val) {
    const s = String(val || '');
    return s.startsWith('data:image/') ? s.slice(0, 1_200_000) : '';
  }

  function sanitizeDocument(input) {
    const raw = input && typeof input === 'object' ? input : {};
    const validDocTypes = ['quotation', 'invoice', 'proforma', 'receipt'];
    const validStatuses = ['draft', 'sent', 'approved', 'unpaid', 'partial', 'paid'];
    const validCurrencies = ['IDR', 'USD', 'SGD', 'EUR'];
    const validTemplates = ['corporate', 'executive', 'minimal', 'compact'];
    const validLangs = ['id', 'en'];
    const validDensities = ['compact', 'balanced', 'airy'];

    const s = raw.settings || {};
    const sender = raw.sender || {};
    const client = raw.client || {};
    const meta = raw.meta || {};
    const tax = raw.taxAndTerms || {};
    const payment = raw.payment || {};
    const sig = raw.signatory || {};

    return {
      title: String(raw.title || 'Dokumen Tanpa Judul').slice(0, 120),
      docType: validDocTypes.includes(raw.docType) ? raw.docType : 'quotation',
      status: validStatuses.includes(raw.status) ? raw.status : 'draft',
      currency: validCurrencies.includes(raw.currency) ? raw.currency : 'IDR',
      settings: {
        template: validTemplates.includes(s.template) ? s.template : 'corporate',
        lang: validLangs.includes(s.lang) ? s.lang : 'id',
        accent: /^#[0-9a-fA-F]{6}$/.test(String(s.accent || '')) ? s.accent : '#1d4ed8',
        density: validDensities.includes(s.density) ? s.density : 'balanced',
        showTerbilang: s.showTerbilang !== false
      },
      sender: {
        businessName: String(sender.businessName || '').slice(0, 140),
        tagline: String(sender.tagline || '').slice(0, 180),
        address: String(sender.address || '').slice(0, 260),
        email: String(sender.email || '').slice(0, 120),
        phone: String(sender.phone || '').slice(0, 60),
        taxId: String(sender.taxId || '').slice(0, 100),
        logoDataUrl: safeImageDataUrl(sender.logoDataUrl),
        showLogo: Boolean(sender.showLogo)
      },
      client: {
        name: String(client.name || '').slice(0, 140),
        attn: String(client.attn || '').slice(0, 140),
        address: String(client.address || '').slice(0, 260),
        email: String(client.email || '').slice(0, 120),
        phone: String(client.phone || '').slice(0, 60),
        taxId: String(client.taxId || '').slice(0, 100)
      },
      meta: {
        docNumber: String(meta.docNumber || '').slice(0, 80),
        issueDate: String(meta.issueDate || '').slice(0, 30),
        dueDate: String(meta.dueDate || '').slice(0, 30),
        poNumber: String(meta.poNumber || '').slice(0, 80),
        projectTitle: String(meta.projectTitle || '').slice(0, 200)
      },
      items: Array.isArray(raw.items)
        ? raw.items.slice(0, 60).map(it => ({
            name: String(it?.name || '').slice(0, 180),
            spec: String(it?.spec || '').slice(0, 320),
            qty: Math.max(0, Number(it?.qty) || 0),
            unit: String(it?.unit || 'Unit').slice(0, 30),
            unitPrice: Math.max(0, Number(it?.unitPrice) || 0),
            discountPct: Math.min(100, Math.max(0, Number(it?.discountPct) || 0))
          }))
        : [],
      taxAndTerms: {
        discountType: tax.discountType === 'amount' ? 'amount' : 'percent',
        discountValue: Math.max(0, Number(tax.discountValue) || 0),
        ppnRate: Math.min(100, Math.max(0, Number(tax.ppnRate) || 0)),
        pphRate: Math.min(100, Math.max(0, Number(tax.pphRate) || 0)),
        extraFee: Math.max(0, Number(tax.extraFee) || 0),
        amountPaid: Math.max(0, Number(tax.amountPaid) || 0)
      },
      payment: {
        banks: Array.isArray(payment.banks)
          ? payment.banks.slice(0, 8).map(b => ({
              bankName: String(b?.bankName || '').slice(0, 80),
              accountNumber: String(b?.accountNumber || '').slice(0, 80),
              accountHolder: String(b?.accountHolder || '').slice(0, 120)
            }))
          : [],
        qrisDataUrl: safeImageDataUrl(payment.qrisDataUrl),
        showQris: Boolean(payment.showQris)
      },
      notes: String(raw.notes || '').slice(0, 2000),
      signatory: {
        name: String(sig.name || '').slice(0, 120),
        role: String(sig.role || '').slice(0, 120),
        city: String(sig.city || '').slice(0, 80),
        signatureDataUrl: safeImageDataUrl(sig.signatureDataUrl),
        showSignature: Boolean(sig.showSignature)
      }
    };
  }

  return {
    DOC_LABELS,
    PRESETS,
    clonePreset,
    sanitizeDocument
  };
});
