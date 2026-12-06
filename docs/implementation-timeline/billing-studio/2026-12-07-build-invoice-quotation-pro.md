# Build Invoice & Quotation Pro v1.0.0

> Date: 2026-12-07
> Status: verified
> Change type: feature
> Scope: `server.js`, `src/calcEngine.js`, `src/presets.js`, `public/`, `test/invoice.test.js`

## Curated intent
Membangun aplikasi web **Invoice & Quotation Pro** tanpa dependensi eksternal berat untuk menyusun Penawaran Harga (*Quotation*), Invoice Tagihan, Proforma Invoice, dan Kwitansi Pembayaran dalam format kertas A4 vektor 210×297 mm, lengkap dengan perhitungan PPN, potongan PPh 23, diskon bertingkat, Bea Materai, DP/Sisa Tagihan, serta *Terbilang* otomatis (ID & EN) dan kredit `Developed by Muhammad Ma'mun, S.Sos`.

## Acceptance criteria
- Mendukung konversi 1-klik dari Quotation menjadi Invoice (`QUO/...` → `INV/...`) dengan penambahan tanggal jatuh tempo yang bebas geser zona waktu UTC.
- Menghitung subtotal item, diskon per item & diskon global, PPN (`+`), PPh 23 (`-`), biaya tambahan/materai (`+`), serta DP dan Sisa Tagihan secara presisi untuk mata uang `IDR`, `USD`, `SGD`, dan `EUR`.
- Mengeja nominal tagihan ke *Terbilang* Bahasa Indonesia (`Seratus`, `Seribu`, `Juta`, `Miliar`) dan Bahasa Inggris (`Amount in Words`) secara otomatis.
- Menyediakan 4 template A4 vektor siap cetak (`Corporate Grid`, `Executive Bar`, `Swiss Minimal`, `Faktur Padat`), unggah Logo Bisnis, QRIS, serta Tanda Tangan/Stempel Digital, plus salin pesan pengantar WhatsApp dan ekspor Buku Rekap CSV/PDF.
- Lulus seluruh pengujian unit dan integrasi HTTP (`npm test`).

## Outcome
- **Mesin Finansial & Terbilang (`src/calcEngine.js`):** Modul UMD bersama untuk perhitungan pajak/diskon/DP, ejaan *Terbilang* ID & EN, generator teks WhatsApp klien, serta konversi Quotation→Invoice berbasis tanggal UTC murni (`T00:00:00Z`).
- **Preset & Sanitasi Skema (`src/presets.js`):** 3 preset bisnis realistis (`web_quo_id`, `agency_inv_id`, `saas_inv_en`) + kanvas kosong, label bilingual `ID`/`EN`, serta `sanitizeDocument()` yang memvalidasi batas angka dan skema gambar `data:image/`.
- **Server & Ledger API (`server.js`):** Server HTTP Node.js murni di port `3457` dengan penulisan JSON atomik (`data/documents.json`), batas payload 3 MB, serta endpoint `/api/health`, `/api/docs`, dan `/api/calculate`.
- **Studio UI & Print Engine (`public/`):** UI 3D Tactile dengan flex viewport presisi (`100dvh`), kompresi gambar Logo/QRIS/TTD di sisi klien, Buku Rekap multi-dokumen, ekspor CSV, dan aturan `@media print` terpisah untuk dokumen A4 maupun Laporan Buku Rekap.

## Verification
- `node --check` pada seluruh 5 berkas JavaScript: bersih tanpa error sintaks.
- `node --test test/invoice.test.js`: **5/5 pengujian lulus** (`279 ms`), memverifikasi perhitungan PPN/PPh/Materai/DP, *Terbilang* ID & EN, konversi tanggal UTC Quotation→Invoice, sanitasi skema, dan siklus penuh HTTP `/api/docs` serta `/api/calculate`.
