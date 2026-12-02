# Folder Penyimpanan Data Demo Lokal (Ann Taylor - ATR)

Folder ini (`src/data/demo/`) digunakan khusus sebagai tempat penyimpanan **dataset demo offline / dummy presentasi**.

---

## 🔒 Kebijakan Keamanan Data
1. **Tidak Pernah Disimpan ke Database MySQL**: Data dalam folder ini adalah file JavaScript murni di frontend dan tidak dieksekusi atau disimpan ke dalam tabel database MySQL (`sample_orders`, `buyers`, dll).
2. **Kapan Digunakan**:
   - Saat Anda ingin melakukan demo fitur atau presentasi kepada tim/klien tanpa bergantung pada koneksi MySQL.
   - Semua tanggal dihitung dinamis relatif terhadap hari ini (*working days Monday–Friday*).

---

## 🔄 Cara Mengaktifkan / Menonaktifkan Demo Mode
Untuk beralih antara **Database Mode** (Development / Production) dan **Demo Mode**:

Buka file [`src/config/appConfig.js`](../config/appConfig.js):
```javascript
// Aktifkan database MySQL (DEFAULT):
export const DEMO_MODE = false;

// ATAU aktifkan Demo Mode offline:
export const DEMO_MODE = true;
```

Atau set environment variable:
```bash
VITE_DEMO_MODE=true
```

---

## 📦 Isi Dataset Demo (Buyer: ANN TAYLOR - ATR)
- **15 Sample Orders**: Meliputi seluruh 7 tahapan (`DRAFT`, `CUTTING`, `PRINT_EMBRO`, `SEWING`, `WASHING`, `QC`, `COMPLETED`), baik order *Washing* maupun *Non-Wash*, termasuk sample dengan *Setting Start* manual dan custom formula sewing.
- **Master Data**: Buyer Ann Taylor (ATR), master tipe sample (`PROTO`, `FIT/QR`, `PPS`, `SMS`, dll), master size, dan master garment items (`PANT`, `SKIRT`, `BLAZER`, `DRESS`, `SHORT`).
- **5 Tenaga Kerja (Operators)**: Termasuk alokasi operator pada sample sewing.
- **6 Hari Libur**: Libur nasional resmi + 1 jadwal libur pabrik.
- **Inspeksi QC**: Lembar hasil ukur aktual & catatan defect garmen.
- **Feedback Buyer**: Ulasan approval/revisi dari teknikal desain buyer.
- **Scan Logs**: Riwayat pemindaian barcode status garmen.
- **Pre-Production PO**: Data pelacakan purchase order garmen massal.

