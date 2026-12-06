# Invoice & Quotation Pro

Studio pembuat **Penawaran Harga (*Quotation*)**, **Invoice Tagihan**, **Proforma Invoice**, dan **Kwitansi Pembayaran** berbasis kertas **A4 vektor real-time (210×297 mm)** dengan kalkulasi **PPN, potongan PPh 23, diskon bertingkat, Bea Materai, DP/Termin**, serta **Terbilang Bahasa Indonesia & Inggris otomatis**.

> **Developed by Muhammad Ma'mun, S.Sos**

## Fitur Utama
- **Siklus Penuh Bisnis (1-Klik Konversi Quotation → Invoice):** Ubah dokumen penawaran yang disetujui klien langsung menjadi Invoice (`QUO/...` → `INV/...`) lengkap dengan tanggal jatuh tempo otomatis.
- **Akuntansi Lapangan Indonesia & Internasional:** Mendukung `IDR (Rp)`, `USD ($)`, `SGD (S$)`, dan `EUR (€)`, diskon per baris item maupun diskon global, **PPN (`11%` / `12%`)**, **potongan PPh 23 (`2%`)**, **Bea Materai Digital (`Rp 10.000`)**, dan perhitungan otomatis **DP / Sisa Tagihan (*Balance Due*)**.
- **Terbilang Otomatis (ID & EN):** Mengeja nominal tagihan ke kalimat resmi secara instan.
- **4 Template A4 Vektor Siap Cetak:** `Corporate Grid`, `Executive Bar`, `Swiss Minimal`, dan `Faktur Padat`, dilengkapi stempel status (`DRAF`, `TERKIRIM`, `DISETUJUI`, `BELUM DIBAYAR`, `DP TERBAYAR`, `LUNAS`), upload **Logo Bisnis**, **QRIS**, serta **Tanda Tangan / Stempel Digital**.
- **Salin Pengantar WhatsApp Klien & Ekspor Buku Rekap CSV / Laporan Cetak.**

## Cara Menjalankan

```powershell
cd C:\Users\mm761\.gemini\antigravity\scratch\invoice-quotation-pro
node server.js
```

Buka di browser: `http://127.0.0.1:3457`

## Pengujian Otomatis

```powershell
npm test
```
