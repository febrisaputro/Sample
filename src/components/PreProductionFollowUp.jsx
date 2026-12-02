import React, { useState, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import { 
  FileSpreadsheet, 
  Upload, 
  Download, 
  Search, 
  Filter, 
  Plus, 
  Edit3, 
  Trash2, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Layers, 
  Calendar, 
  Package, 
  X, 
  Save, 
  RotateCcw,
  Sparkles,
  ArrowUpDown,
  Check,
  HelpCircle,
  Eye,
  Settings2,
  Loader2,
  Tag,
  MessageSquare,
  Lock,
  Sliders,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  History,
  UserCheck,
  FileText,
  User,
  Building2,
  Shirt,
  AlertTriangle
} from 'lucide-react';

// Konfigurasi 10 Kolom Standar yang Dibutuhkan dari Excel (Termasuk Style Number)
export const REQUIRED_COLUMNS_CONFIG = [
  { 
    key: 'buyer', 
    num: '1', 
    label: 'Buyer', 
    required: true, 
    description: 'Nama Buyer / Brand / Customer', 
    hints: ['buyer', 'customer', 'brand', 'client', 'pembeli'] 
  },
  { 
    key: 'division', 
    num: '2', 
    label: 'Division', 
    required: false, 
    description: 'Divisi Garmen (Men, Women, Kids, dsb)', 
    hints: ['division', 'div', 'dept', 'department', 'divisi'] 
  },
  { 
    key: 'season', 
    num: '3', 
    label: 'Season', 
    required: false, 
    description: 'Musim Pesanan (SS 2026, FW, dsb)', 
    hints: ['season', 'ss', 'fw', 'seson', 'musim'] 
  },
  { 
    key: 'style_number', 
    num: '4', 
    label: 'Style Number', 
    required: false, 
    description: 'Nomor / Kode Model Garmen (Style # / No)', 
    hints: ['style number', 'style no', 'style#', 'style_no', 'style', 'styleno', 'item number', 'article', 'art no', 'no style', 'model'] 
  },
  { 
    key: 'product', 
    num: '5', 
    label: 'Product', 
    required: false, 
    description: 'Kategori Produk (PANT, SHORT, JACKET, dsb)', 
    hints: ['product', 'item', 'garment', 'category', 'product item', 'produk'] 
  },
  { 
    key: 'po_number', 
    num: '6', 
    label: 'PO Number', 
    required: true, 
    description: 'Nomor Purchase Order / PO #', 
    hints: ['po', 'po number', 'po#', 'purchase order', 'order no', 'po no', 'no po'] 
  },
  { 
    key: 'description', 
    num: '7', 
    label: 'Descriptions', 
    required: true, 
    description: 'Deskripsi Model / Style Garment', 
    hints: ['descriptions', 'description', 'desc', 'style desc', 'item name', 'style name', 'deskripsi'] 
  },
  { 
    key: 'wash_type', 
    num: '8', 
    label: 'Wash Type', 
    required: false, 
    description: 'Tipe / Treatment Pencucian Kain', 
    hints: ['wash type', 'wash', 'washing', 'wash treatment', 'jenis wash', 'tipe wash'] 
  },
  { 
    key: 'order_qty', 
    num: '9', 
    label: 'Order Qty', 
    required: true, 
    description: 'Jumlah Pesanan (Pcs)', 
    hints: ['order qty', 'qty', 'quantity', 'order quantity', 'pcs', 'order pcs', 'jumlah'] 
  },
  { 
    key: 'x_fty_date', 
    num: '10', 
    label: 'X-Fty atau shipment date', 
    required: true, 
    description: 'Tanggal Ex-Factory / Target Kirim', 
    hints: ['x-fty', 'x fty', 'ex fty', 'ex-fty', 'shipment date', 'ship date', 'delivery date', 'x-fty date', 'shipment', 'delivery', 'tgl kirim'] 
  }
];

// Preset data mock awal jika database offline
export const INITIAL_PRE_PRODUCTION_DATA = [
  {
    id: 'PP-PO-882101',
    buyer: 'UNIQLO (Fast Retailing)',
    division: 'Men Casual Bottom',
    season: 'SS 2026',
    style_number: 'UQ-CHINO-01',
    product: 'PANT',
    po_number: 'PO-882101',
    description: 'Men Slim Fit Chino Stretch Twill Pants',
    wash_type: 'Enzyme Soft Wash',
    order_qty: 12500,
    x_fty_date: '2026-05-15',
    pp_sample_status: 'APPROVED',
    notes: 'Approved with minor comment on back pocket flap',
    remarks: '1st FIT dikirim via DHL tgl 28 Feb, 2nd FIT approved tgl 24 Mar'
  },
  {
    id: 'PP-PO-882102',
    buyer: 'ZARA (Inditex Group)',
    division: 'TRF Women',
    season: 'SS 2026',
    style_number: 'ZR-BERM-202',
    product: 'SHORT',
    po_number: 'PO-882102',
    description: 'High Waist Denim Bermuda Short with Raw Hem',
    wash_type: 'Bleach Stone Wash + Tinting',
    order_qty: 8400,
    x_fty_date: '2026-04-28',
    pp_sample_status: 'SUBMITTED',
    notes: 'Sample sent to Madrid office, waiting confirmation',
    remarks: 'Resample 2nd FIT dikirim ke Madrid office, menunggu konfirmasi final'
  },
  {
    id: 'PP-PO-882103',
    buyer: 'H&M (Hennes & Mauritz)',
    division: 'Divided Blue',
    season: 'FW 2026',
    style_number: 'HM-TRUCK-88',
    product: 'JACKET',
    po_number: 'PO-882103',
    description: 'Oversized Denim Trucker Jacket Heavy Vintage',
    wash_type: 'Vintage Heavy Wash',
    order_qty: 6200,
    x_fty_date: '2026-06-10',
    pp_sample_status: 'PENDING',
    notes: 'Fabric arriving next week, pattern ready',
    remarks: 'Kain heavy vintage dijadwalkan tiba minggu depan, pola master siap'
  },
  {
    id: 'PP-PO-882104',
    buyer: 'LEVI STRAUSS & CO',
    division: 'Core Denim',
    season: 'SS 2026',
    style_number: 'LS-501-RIGID',
    product: 'PANT',
    po_number: 'PO-882104',
    description: '501 Straight Leg 14oz Rigid Indigo Denim',
    wash_type: 'Dark Resin Rinse Wash',
    order_qty: 25000,
    x_fty_date: '2026-05-02',
    pp_sample_status: 'SUBMITTED',
    notes: 'Wash standard matched, shrinkage test approved',
    remarks: 'Standard wash tercapai, laporan shrinkage approved by Levi SF'
  },
  {
    id: 'PP-PO-882105',
    buyer: 'NIKE Apparel',
    division: 'Athletic Wear',
    season: 'SS 2026',
    style_number: 'NK-DFIT-09',
    product: 'SHORT',
    po_number: 'PO-882105',
    description: 'Dri-FIT French Terry Active Training Short',
    wash_type: 'Silicone Wash Non-Denim',
    order_qty: 15000,
    x_fty_date: '2026-04-20',
    pp_sample_status: 'APPROVED',
    notes: 'Bulk production starting next batch',
    remarks: 'Bulk production scheduled batch 1 dimulai akhir bulan'
  }
];

// Helper kalkulasi kalender murni (Pure Calendar Days - BUKAN hari kerja pabrik)
export const subtractCalendarDays = (dateStr, days) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  d.setDate(d.getDate() - Number(days));
  return d.toISOString().split('T')[0];
};

export const formatDateOnly = (val) => {
  if (!val) return '';
  if (typeof val === 'string') {
    if (val.includes('T')) return val.split('T')[0];
    if (val.length === 10) return val;
  }
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return d.toISOString().split('T')[0];
};

export default function PreProductionFollowUp({ 
  preProductionOrders = [], 
  sampleOrders = [],
  buyerFeedbacks = [],
  onSaveBulkOrders,
  onSaveSingleOrder,
  onDeleteOrder,
  onClearOrders,
  onSaveBuyerFeedback
}) {
  const [dataList, setDataList] = useState(preProductionOrders.length > 0 ? preProductionOrders : INITIAL_PRE_PRODUCTION_DATA);

  // Sync when prop updates
  React.useEffect(() => {
    if (preProductionOrders && preProductionOrders.length > 0) {
      setDataList(preProductionOrders);
    }
  }, [preProductionOrders]);

  // UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBuyer, setFilterBuyer] = useState('ALL');
  const [filterSeason, setFilterSeason] = useState('ALL');
  const [filterProduct, setFilterProduct] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Pagination State (Maksimal baris per halaman dinamis)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal State
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [uploadStats, setUploadStats] = useState(null);
  const [replaceExistingOption, setReplaceExistingOption] = useState(false);

  // Action Modal State (Dimunculkan di Modal, TIDAK di bawah tabel)
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [selectedActionItem, setSelectedActionItem] = useState(null);
  const [actionModalTab, setActionModalTab] = useState('FEEDBACK'); // 'FEEDBACK' | 'FOLLOW_UP' | 'EDIT_ORDER'

  // Form State: Entry Feedback Buyer
  const [fbSampleId, setFbSampleId] = useState('');
  const [fbDate, setFbDate] = useState(new Date().toISOString().split('T')[0]);
  const [fbReviewer, setFbReviewer] = useState('');
  const [fbDecision, setFbDecision] = useState('APPROVED');
  const [fbRejectionCat, setFbRejectionCat] = useState('FIT_MEASUREMENT');
  const [fbComments, setFbComments] = useState('');
  const [fbRequiresResample, setFbRequiresResample] = useState(false);
  const [fbNextSampleType, setFbNextSampleType] = useState('2ND_FIT');
  const [fbRemarks, setFbRemarks] = useState('');
  const [fbSaving, setFbSaving] = useState(false);
  const [fbSuccessMsg, setFbSuccessMsg] = useState('');

  // Form State: Follow Up Status & Remarks
  const [fuPpStatus, setFuPpStatus] = useState('PENDING');
  const [fuRemarks, setFuRemarks] = useState('');
  const [fuNotes, setFuNotes] = useState('');
  const [fuSaving, setFuSaving] = useState(false);
  const [fuSuccessMsg, setFuSuccessMsg] = useState('');

  // Form State: Edit Order
  const [editOrderData, setEditOrderData] = useState(null);
  const [eoSaving, setEoSaving] = useState(false);

  // Excel Headers & Interactive Mapping State
  const [rawExcelRows, setRawExcelRows] = useState([]);
  const [detectedExcelHeaders, setDetectedExcelHeaders] = useState([]);
  const [columnMapping, setColumnMapping] = useState({});

  // Loading & Processing States
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [processingStatus, setProcessingStatus] = useState({
    title: 'Membaca & Memproses Berkas Excel...',
    subtitle: 'Harap tunggu, sistem sedang membaca data...',
    progress: 25
  });
  const [isSavingToDb, setIsSavingToDb] = useState(false);
  const [savingStatusText, setSavingStatusText] = useState('');
  const [savingSuccess, setSavingSuccess] = useState(false);

  const fileInputRef = useRef(null);

  // Reset pagination ke halaman 1 saat pencarian atau filter berubah
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterBuyer, filterSeason, filterProduct, filterStatus]);

  // Listener tombol Escape untuk menutup modal
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (actionModalOpen) setActionModalOpen(false);
        if (editModalOpen) setEditModalOpen(false);
        if (uploadModalOpen && !isSavingToDb) setUploadModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [actionModalOpen, editModalOpen, uploadModalOpen, isSavingToDb]);

  // Filtered list for main table
  const filteredData = useMemo(() => {
    return dataList.filter(item => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || 
        (item.buyer && item.buyer.toLowerCase().includes(q)) ||
        (item.style_number && item.style_number.toLowerCase().includes(q)) ||
        (item.po_number && item.po_number.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.product && item.product.toLowerCase().includes(q)) ||
        (item.wash_type && item.wash_type.toLowerCase().includes(q));

      const matchBuyer = filterBuyer === 'ALL' || item.buyer === filterBuyer;
      const matchSeason = filterSeason === 'ALL' || item.season === filterSeason;
      const matchProduct = filterProduct === 'ALL' || item.product === filterProduct;
      const matchStatus = filterStatus === 'ALL' || item.pp_sample_status === filterStatus;

      return matchSearch && matchBuyer && matchSeason && matchProduct && matchStatus;
    });
  }, [dataList, searchQuery, filterBuyer, filterSeason, filterProduct, filterStatus]);

  // Perhitungan Pagination (Maks data ditampilkan 20 baris per halaman)
  const totalRows = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalRows);

  const paginatedData = useMemo(() => {
    return filteredData.slice(startIndex, endIndex);
  }, [filteredData, startIndex, endIndex]);

  // Unique options for filters
  const uniqueBuyers = useMemo(() => [...new Set(dataList.map(d => d.buyer).filter(Boolean))], [dataList]);
  const uniqueSeasons = useMemo(() => [...new Set(dataList.map(d => d.season).filter(Boolean))], [dataList]);
  const uniqueProducts = useMemo(() => [...new Set(dataList.map(d => d.product).filter(Boolean))], [dataList]);

  // Metrics
  const totalOrders = dataList.length;
  const totalQty = useMemo(() => dataList.reduce((sum, item) => sum + (Number(item.order_qty) || 0), 0), [dataList]);
  const totalApproved = useMemo(() => dataList.filter(d => d.pp_sample_status === 'APPROVED').length, [dataList]);
  const totalPending = useMemo(() => dataList.filter(d => d.pp_sample_status === 'PENDING' || d.pp_sample_status === 'SUBMITTED').length, [dataList]);

  // Helper untuk format tanggal & sisa hari ke X-Fty
  const getDaysUntilXFty = (dateStr) => {
    if (!dateStr) return null;
    const target = new Date(dateStr);
    if (isNaN(target.getTime())) return null;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);
    const diffTime = target - now;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Format Excel date integer to YYYY-MM-DD
  const formatExcelDate = (val) => {
    if (!val) return '';
    if (typeof val === 'number') {
      const date = new Date((val - (25567 + 2)) * 86400 * 1000);
      if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0];
      }
    }
    const str = String(val).trim();
    const d = new Date(str);
    if (!isNaN(d.getTime()) && str.length >= 8) {
      return d.toISOString().split('T')[0];
    }
    return str;
  };

  // Hitung 14 Kolom Milestone terhubung dengan sample_orders dan buyer_feedbacks
  const computeMilestones = (item) => {
    // 1. Plan Sample Request 1st FIT sample = -88 hari X-Fty (Murni Kalender Days)
    const plan1stFitReq = subtractCalendarDays(item.x_fty_date, 88);

    // 14. Plan PPS dan GMT Sample request = -44 hari X-Fty (Murni Kalender Days)
    const planPpsGmtReq = subtractCalendarDays(item.x_fty_date, 44);

    // Pencocokan ke sample_orders berdasarkan style_number
    const cleanItemStyle = (item.style_number || '').trim().toLowerCase();
    const matchedSamples = (sampleOrders || []).filter(s => {
      if (!cleanItemStyle) return false;
      const sStyle = (s.style || '').trim().toLowerCase();
      return sStyle === cleanItemStyle || sStyle.includes(cleanItemStyle) || cleanItemStyle.includes(sStyle);
    });

    // 1st FIT Sample Order (Round 1 / type 1ST_FIT)
    const fit1 = matchedSamples.find(s => {
      const t = (s.sample_type || '').toUpperCase();
      return s.revision_round === 1 || t.includes('1ST') || (t.includes('FIT') && s.revision_round !== 2 && s.revision_round !== 3);
    }) || (matchedSamples.length > 0 ? matchedSamples[0] : null);

    // 2nd FIT Sample Order (Round 2 / type 2ND_FIT)
    const fit2 = matchedSamples.find(s => {
      const t = (s.sample_type || '').toUpperCase();
      return s.revision_round === 2 || t.includes('2ND');
    }) || null;

    // 3rd FIT Sample Order (Round 3 / type 3RD_FIT)
    const fit3 = matchedSamples.find(s => {
      const t = (s.sample_type || '').toUpperCase();
      return s.revision_round === 3 || t.includes('3RD');
    }) || null;

    // Pencocokan Feedback Buyer berdasarkan sample_id
    const fb1 = fit1 ? (buyerFeedbacks || []).find(f => f.sample_id === fit1.sample_id) : null;
    const fb2 = fit2 ? (buyerFeedbacks || []).find(f => f.sample_id === fit2.sample_id) : null;
    const fb3 = fit3 ? (buyerFeedbacks || []).find(f => f.sample_id === fit3.sample_id) : null;

    return {
      // 1. Plan Sample Request 1st FIT sample = -88 hari X-Fty
      plan1stFitReq,
      // 2. Actual Sample Request 1st FIT sample = sesuai actual sample order (Tgl Terima SR)
      act1stFitReq: fit1?.received_sr ? formatDateOnly(fit1.received_sr) : null,
      // 3. Actual Sample Request 2nd FIT sample = sesuai actual sample order jika ada
      act2ndFitReq: fit2?.received_sr ? formatDateOnly(fit2.received_sr) : null,
      // 4. Actual Sample Request 3rd FIT sample = sesuai actual sample order jika ada
      act3rdFitReq: fit3?.received_sr ? formatDateOnly(fit3.received_sr) : null,
      // 5. Actual Sample Submit/ Kirim 1st FIT = sesuai actual sample order
      act1stFitSubmit: fit1?.actual_sample_submit ? formatDateOnly(fit1.actual_sample_submit) : null,
      // 6. Actual Sample Submit/ Kirim 2nd FIT = sesuai actual sample order
      act2ndFitSubmit: fit2?.actual_sample_submit ? formatDateOnly(fit2.actual_sample_submit) : null,
      // 7. Actual Sample Submit/ Kirim 3rd FIT = sesuai actual sample order
      act3rdFitSubmit: fit3?.actual_sample_submit ? formatDateOnly(fit3.actual_sample_submit) : null,
      // 8. Actual BBR Submit/ Kirim 1st FIT = sesuai actual sample order
      act1stFitBbr: fit1?.actual_bbr_submit ? formatDateOnly(fit1.actual_bbr_submit) : null,
      // 9. Actual BBR Submit/ Kirim 2nd FIT = sesuai actual sample order jika ada
      act2ndFitBbr: fit2?.actual_bbr_submit ? formatDateOnly(fit2.actual_bbr_submit) : null,
      // 10. Actual BBR Submit/ Kirim 3rd FIT = sesuai actual sample order jika ada
      act3rdFitBbr: fit3?.actual_bbr_submit ? formatDateOnly(fit3.actual_bbr_submit) : null,
      // 11. Actual 1st FIT comment released = connect dengan Buyer feedback
      act1stFitComment: fb1?.feedback_date ? formatDateOnly(fb1.feedback_date) : null,
      fb1Decision: fb1?.decision || null,
      fb1Comments: fb1?.buyer_comments || null,
      // 12. Actual 2nd FIT jika ada, comment released = connect dengan Buyer feedback
      act2ndFitComment: fb2?.feedback_date ? formatDateOnly(fb2.feedback_date) : null,
      fb2Decision: fb2?.decision || null,
      fb2Comments: fb2?.buyer_comments || null,
      // 13. Actual 3rd FIT jika ada, comment released = connect dengan Buyer feedback
      act3rdFitComment: fb3?.feedback_date ? formatDateOnly(fb3.feedback_date) : null,
      fb3Decision: fb3?.decision || null,
      fb3Comments: fb3?.buyer_comments || null,
      // 14. Plan PPS dan GMT Sample request = -44 hari X-Fty
      planPpsGmtReq,
      fit1,
      fit2,
      fit3,
      fb1,
      fb2,
      fb3
    };
  };

  // Deteksi pencocokan header otomatis
  const autoDetectHeader = (colConfig, excelHeaders) => {
    for (const h of excelHeaders) {
      const cleanH = String(h).toLowerCase().replace(/[^a-z0-9]/g, '');
      for (const hint of colConfig.hints) {
        const cleanHint = hint.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (cleanH === cleanHint || cleanH.includes(cleanHint) || cleanHint.includes(cleanH)) {
          return h;
        }
      }
    }
    return '';
  };

  // Handle Excel File Drop / Browse dengan Loading State Interaktif
  const handleFileProcess = (file) => {
    if (!file) return;

    // Aktifkan Loading Interface segera agar tidak ada layar kosong
    setIsProcessingFile(true);
    setProcessingStatus({
      title: 'Membaca Berkas Excel...',
      subtitle: `Sedang memproses "${file.name}" (${(file.size / 1024).toFixed(1)} KB)...`,
      progress: 30
    });

    // Gunakan setTimeout kecil (40ms) agar browser menyelesaikan render loading UI sebelum komputasi berat XLSX
    setTimeout(() => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          setProcessingStatus({
            title: 'Menganalisis Sheet & Memetakan Header Kolom...',
            subtitle: 'Membaca baris data dan menjalankan smart auto-detect untuk 10 kolom...',
            progress: 75
          });

          setTimeout(() => {
            try {
              const buffer = e.target.result;
              const workbook = XLSX.read(buffer, { type: 'array' });
              const firstSheetName = workbook.SheetNames[0];
              const worksheet = workbook.Sheets[firstSheetName];

              // Parse to JSON array of objects
              const rawJson = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

              if (!rawJson || rawJson.length === 0) {
                setIsProcessingFile(false);
                alert('Berkas Excel kosong atau tidak memiliki baris data.');
                return;
              }

              // 1. Ekstrak seluruh header kolom yang ada di file Excel
              const headers = Object.keys(rawJson[0] || {});
              setDetectedExcelHeaders(headers);
              setRawExcelRows(rawJson);

              // 2. Pemetaan Otomatis (Auto-Detection)
              const initialMap = {};
              REQUIRED_COLUMNS_CONFIG.forEach(col => {
                initialMap[col.key] = autoDetectHeader(col, headers);
              });
              setColumnMapping(initialMap);

              setUploadStats({
                fileName: file.name,
                sheetName: firstSheetName,
                rowCount: rawJson.length,
                headerCount: headers.length
              });

              // Selesai memproses
              setIsProcessingFile(false);
              // Buka Modal Interaktif untuk Menampilkan Kolom Header
              setUploadModalOpen(true);
            } catch (innerErr) {
              console.error('Error parsing worksheet:', innerErr);
              setIsProcessingFile(false);
              alert('Gagal mengekstrak lembar Excel: ' + innerErr.message);
            }
          }, 60);
        } catch (err) {
          console.error('Error in reader.onload:', err);
          setIsProcessingFile(false);
          alert('Gagal membaca berkas Excel: ' + err.message);
        }
      };

      reader.onerror = () => {
        setIsProcessingFile(false);
        alert('Gagal membaca berkas dari sistem penyimpanan lokal.');
      };

      reader.readAsArrayBuffer(file);
    }, 40);
  };

  // Hitung data hasil mapping dinamis berdasarkan pilihan dropdown user
  const dynamicMappedData = useMemo(() => {
    if (!rawExcelRows || rawExcelRows.length === 0) return [];

    return rawExcelRows.map((row, idx) => {
      const getVal = (colKey) => {
        const headerName = columnMapping[colKey];
        if (!headerName) return '';
        return row[headerName] !== undefined ? row[headerName] : '';
      };

      const rawQty = getVal('order_qty');
      const cleanQty = parseInt(String(rawQty).replace(/[^0-9]/g, ''), 10) || 0;
      const rawDate = getVal('x_fty_date');
      const cleanDate = formatExcelDate(rawDate);
      const rawPo = getVal('po_number');

      return {
        id: `PP-${Date.now()}-${idx + 1}`,
        buyer: String(getVal('buyer') || '').trim(),
        division: String(getVal('division') || '').trim(),
        season: String(getVal('season') || '').trim(),
        style_number: String(getVal('style_number') || '').trim(),
        product: String(getVal('product') || '').trim(),
        po_number: String(rawPo || `PO-${idx + 1001}`).trim(),
        description: String(getVal('description') || '').trim(),
        wash_type: String(getVal('wash_type') || '').trim(),
        order_qty: cleanQty,
        x_fty_date: cleanDate,
        pp_sample_status: 'PENDING',
        notes: '',
        remarks: String(row['remarks'] || row['Remarks'] || row['Catatan'] || row['Follow Up'] || row['Note'] || '').trim()
      };
    }).filter(r => r.buyer || r.po_number || r.description || r.style_number);
  }, [rawExcelRows, columnMapping]);

  // Ringkasan Lock Sinkronisasi Excel (Berapa data baru vs data yang sudah ada/terupdate)
  const syncSummary = useMemo(() => {
    if (!dynamicMappedData || dynamicMappedData.length === 0) return { newCount: 0, updateCount: 0 };
    const makeLockKey = (s, q, x) => `${String(s || '').trim().toLowerCase()}___${parseInt(q, 10) || 0}___${String(x || '').trim().slice(0, 10)}`;
    const existingKeySet = new Set(dataList.map(d => makeLockKey(d.style_number, d.order_qty, d.x_fty_date)));

    let newCount = 0;
    let updateCount = 0;
    dynamicMappedData.forEach(item => {
      const key = makeLockKey(item.style_number, item.order_qty, item.x_fty_date);
      if (existingKeySet.has(key)) {
        updateCount++;
      } else {
        newCount++;
      }
    });
    return { newCount, updateCount };
  }, [dynamicMappedData, dataList]);

  // Statistik berapa kolom yang terpetakan
  const mappedCount = useMemo(() => {
    return REQUIRED_COLUMNS_CONFIG.filter(c => Boolean(columnMapping[c.key])).length;
  }, [columnMapping]);

  // Ubah mapping satu kolom secara manual oleh user di interface
  const handleMappingChange = (colKey, excelHeaderName) => {
    setColumnMapping(prev => ({
      ...prev,
      [colKey]: excelHeaderName
    }));
  };

  // Reset mapping ke deteksi otomatis
  const handleResetAutoDetect = () => {
    const freshMap = {};
    REQUIRED_COLUMNS_CONFIG.forEach(col => {
      freshMap[col.key] = autoDetectHeader(col, detectedExcelHeaders);
    });
    setColumnMapping(freshMap);
  };

  // Konfirmasi dan Simpan data ke database dengan Loading Feedback & Smart Lock
  const handleConfirmUpload = async () => {
    if (!dynamicMappedData || dynamicMappedData.length === 0) {
      alert('Tidak ada data valid yang dapat disimpan. Pastikan kolom Buyer atau PO Number telah dipetakan.');
      return;
    }

    setIsSavingToDb(true);
    setSavingSuccess(false);
    setSavingStatusText(`Menyinkronkan ${dynamicMappedData.length} data (${syncSummary.newCount} baru, ${syncSummary.updateCount} diperbarui) dengan lock Style, Qty, X-Fty...`);

    try {
      if (onSaveBulkOrders) {
        const res = await onSaveBulkOrders(dynamicMappedData, replaceExistingOption);
        if (res && res.success) {
          setSavingSuccess(true);
          setSavingStatusText(res.message || `Sukses! ${dynamicMappedData.length} data Pre-production berhasil disimpan ke database.`);
          setTimeout(() => {
            setIsSavingToDb(false);
            setSavingSuccess(false);
            setUploadModalOpen(false);
            setRawExcelRows([]);
            setDetectedExcelHeaders([]);
          }, 800);
          return;
        } else {
          setIsSavingToDb(false);
          alert(res?.error || 'Gagal menyimpan data ke database.');
          return;
        }
      } else {
        // Mode fallback lokal
        const makeKey = (s, q, x) => `${String(s || '').trim().toLowerCase()}___${parseInt(q, 10) || 0}___${String(x || '').trim().slice(0, 10)}`;
        setDataList(prev => {
          if (replaceExistingOption) return dynamicMappedData;
          const resultList = [...prev];
          for (const item of dynamicMappedData) {
            const key = makeKey(item.style_number, item.order_qty, item.x_fty_date);
            const idx = resultList.findIndex(p => makeKey(p.style_number, p.order_qty, p.x_fty_date) === key);
            if (idx >= 0) {
              resultList[idx] = {
                ...resultList[idx],
                ...item,
                id: resultList[idx].id,
                remarks: resultList[idx].remarks || item.remarks,
                pp_sample_status: resultList[idx].pp_sample_status || item.pp_sample_status
              };
            } else {
              resultList.unshift(item);
            }
          }
          return resultList;
        });
        setSavingSuccess(true);
        setSavingStatusText(`Sukses! ${dynamicMappedData.length} data tersinkronisasi (${syncSummary.newCount} baru, ${syncSummary.updateCount} update).`);
        setTimeout(() => {
          setIsSavingToDb(false);
          setSavingSuccess(false);
          setUploadModalOpen(false);
          setRawExcelRows([]);
          setDetectedExcelHeaders([]);
        }, 700);
      }
    } catch (err) {
      console.error('Error saving bulk orders:', err);
      setIsSavingToDb(false);
      alert('Terjadi kesalahan saat menyimpan data: ' + err.message);
    }
  };

  // Download Template Excel
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        'Buyer': 'UNIQLO (Fast Retailing)',
        'Division': 'Men Casual Bottom',
        'Season': 'SS 2026',
        'Style Number': 'UQ-CHINO-01',
        'Product': 'PANT',
        'PO Number': 'PO-882101',
        'Descriptions': 'Men Slim Fit Chino Stretch Twill Pants',
        'Wash Type': 'Enzyme Soft Wash',
        'Order Qty': 12500,
        'X-Fty atau shipment date': '2026-05-15',
        'Remarks': '1st FIT dikirim via DHL tgl 28 Feb'
      },
      {
        'Buyer': 'ZARA (Inditex Group)',
        'Division': 'TRF Women',
        'Season': 'SS 2026',
        'Style Number': 'ZR-BERM-202',
        'Product': 'SHORT',
        'PO Number': 'PO-882102',
        'Descriptions': 'High Waist Denim Bermuda Short with Raw Hem',
        'Wash Type': 'Bleach Stone Wash + Tinting',
        'Order Qty': 8400,
        'X-Fty atau shipment date': '2026-04-28',
        'Remarks': 'Resample 2nd FIT dikirim ke Madrid'
      },
      {
        'Buyer': 'LEVI STRAUSS & CO',
        'Division': 'Core Denim',
        'Season': 'FW 2026',
        'Style Number': 'LS-501-RIGID',
        'Product': 'JACKET',
        'PO Number': 'PO-882103',
        'Descriptions': 'Trucker Jacket 14oz Rigid Indigo Denim',
        'Wash Type': 'Dark Resin Rinse Wash',
        'Order Qty': 15000,
        'X-Fty atau shipment date': '2026-06-20',
        'Remarks': 'Standard wash tercapai'
      }
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_PP_FollowUp');
    XLSX.writeFile(wb, 'Template_Pre_Production_Follow_Up.xlsx');
  };

  // Export Data Aktif ke Excel (Termasuk 14 Kolom Milestone & Remarks)
  const handleExportData = () => {
    if (dataList.length === 0) {
      alert('Tidak ada data untuk diekspor.');
      return;
    }

    const exportRows = dataList.map(item => {
      const m = computeMilestones(item);
      return {
        // 14 Kolom Milestone
        '1. Plan 1st FIT Req (-88d)': m.plan1stFitReq || '',
        '2. Act 1st FIT Req': m.act1stFitReq || '',
        '3. Act 2nd FIT Req': m.act2ndFitReq || '',
        '4. Act 3rd FIT Req': m.act3rdFitReq || '',
        '5. Act 1st FIT Submit': m.act1stFitSubmit || '',
        '6. Act 2nd FIT Submit': m.act2ndFitSubmit || '',
        '7. Act 3rd FIT Submit': m.act3rdFitSubmit || '',
        '8. Act 1st FIT BBR': m.act1stFitBbr || '',
        '9. Act 2nd FIT BBR': m.act2ndFitBbr || '',
        '10. Act 3rd FIT BBR': m.act3rdFitBbr || '',
        '11. Act 1st FIT Comment': m.act1stFitComment ? `${m.act1stFitComment} [${m.fb1Decision || ''}]` : '',
        '12. Act 2nd FIT Comment': m.act2ndFitComment ? `${m.act2ndFitComment} [${m.fb2Decision || ''}]` : '',
        '13. Act 3rd FIT Comment': m.act3rdFitComment ? `${m.act3rdFitComment} [${m.fb3Decision || ''}]` : '',
        '14. Plan PPS/GMT Req (-44d)': m.planPpsGmtReq || '',
        // 10 Kolom Entry Awal Excel
        'Buyer': item.buyer || '',
        'Division': item.division || '',
        'Season': item.season || '',
        'Style Number': item.style_number || '',
        'Product': item.product || '',
        'PO Number': item.po_number || '',
        'Descriptions': item.description || '',
        'Wash Type': item.wash_type || '',
        'Order Qty': item.order_qty || 0,
        'X-Fty atau shipment date': item.x_fty_date || '',
        // Status & Follow Up
        'PP Sample Status': item.pp_sample_status || 'PENDING',
        'Remarks (Note Follow Up)': item.remarks || '',
        'Notes': item.notes || ''
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'PP_Follow_Up_Export');
    XLSX.writeFile(wb, `Pre_Production_Follow_Up_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // Pencocokan sample orders untuk item baris yang sedang dipilih
  const matchedSampleOrdersForSelected = useMemo(() => {
    if (!selectedActionItem) return [];
    const cleanStyle = (selectedActionItem.style_number || '').trim().toLowerCase();
    if (!cleanStyle) return [];
    return (sampleOrders || []).filter(s => {
      const sStyle = (s.style || '').trim().toLowerCase();
      return sStyle === cleanStyle || sStyle.includes(cleanStyle) || cleanStyle.includes(sStyle);
    });
  }, [selectedActionItem, sampleOrders]);

  // Riwayat feedback buyer yang sudah ada untuk style yang dipilih
  const existingFeedbacksForSelected = useMemo(() => {
    if (!selectedActionItem) return [];
    const cleanStyle = (selectedActionItem.style_number || '').trim().toLowerCase();
    if (!cleanStyle) return [];
    return (buyerFeedbacks || []).filter(f => {
      const fStyle = (f.style || '').trim().toLowerCase();
      return fStyle === cleanStyle || fStyle.includes(cleanStyle) || cleanStyle.includes(fStyle);
    });
  }, [selectedActionItem, buyerFeedbacks]);

  // Buka Modal Action Terpadu (Follow Up & Entry Feedback Buyer)
  const handleOpenRowAction = (item, defaultTab = 'FEEDBACK') => {
    setSelectedActionItem(item);
    setActionModalTab(defaultTab);

    // Cari sample order yang cocok
    const cleanStyle = (item.style_number || '').trim().toLowerCase();
    const matched = (sampleOrders || []).filter(s => {
      if (!cleanStyle) return false;
      const sStyle = (s.style || '').trim().toLowerCase();
      return sStyle === cleanStyle || sStyle.includes(cleanStyle) || cleanStyle.includes(sStyle);
    });

    if (matched.length > 0) {
      setFbSampleId(matched[0].sample_id);
    } else {
      setFbSampleId('AUTO_NEW_1ST_FIT');
    }

    setFbDate(new Date().toISOString().split('T')[0]);
    setFbReviewer(item.buyer ? `${item.buyer} Technical Team` : '');
    setFbDecision('APPROVED');
    setFbRejectionCat('FIT_MEASUREMENT');
    setFbComments('');
    setFbRequiresResample(false);
    setFbNextSampleType('2ND_FIT');
    setFbRemarks('');
    setFbSuccessMsg('');

    setFuPpStatus(item.pp_sample_status || 'PENDING');
    setFuRemarks(item.remarks || '');
    setFuNotes(item.notes || '');
    setFuSuccessMsg('');

    setEditOrderData({ ...item });
    setActionModalOpen(true);
  };

  // Simpan Feedback Buyer dari Modal Terpadu
  const handleSaveFeedbackFromModal = async () => {
    if (!selectedActionItem) return;
    if (!fbComments || !fbComments.trim()) {
      alert('Komentar / Feedback Buyer wajib diisi.');
      return;
    }

    setFbSaving(true);
    setFbSuccessMsg('');

    try {
      let finalSampleId = fbSampleId;
      if (!finalSampleId || finalSampleId === 'AUTO_NEW_1ST_FIT') {
        const cleanStyleCode = (selectedActionItem.style_number || 'SMP').replace(/[^a-zA-Z0-9]/g, '').slice(0, 15);
        finalSampleId = `SO-${cleanStyleCode}-${Date.now().toString().slice(-4)}`;
      }

      const payload = {
        sample_id: finalSampleId,
        style: selectedActionItem.style_number,
        buyer_name: selectedActionItem.buyer,
        feedback_date: fbDate || new Date().toISOString().split('T')[0],
        reviewer_name: fbReviewer || selectedActionItem.buyer || 'Buyer Technical Representative',
        decision: fbDecision,
        rejection_category: fbDecision !== 'APPROVED' ? fbRejectionCat : null,
        buyer_comments: fbComments.trim(),
        requires_resample: fbRequiresResample,
        next_suggested_sample_type: fbRequiresResample ? fbNextSampleType : null,
        remarks: fbRemarks || null
      };

      if (onSaveBuyerFeedback) {
        const res = await onSaveBuyerFeedback(payload);
        if (res && res.success === false) {
          alert(res.error || 'Gagal menyimpan feedback buyer');
          setFbSaving(false);
          return;
        }
      }

      // Jika keputusan APPROVED, update juga status PP order ini jika masih PENDING
      if (fbDecision === 'APPROVED' && selectedActionItem.pp_sample_status !== 'APPROVED') {
        const updatedOrder = {
          ...selectedActionItem,
          pp_sample_status: 'APPROVED',
          remarks: selectedActionItem.remarks 
            ? `${selectedActionItem.remarks}; Feedback Buyer: APPROVED` 
            : `Feedback Buyer: APPROVED (${fbDate})`
        };
        if (onSaveSingleOrder) {
          await onSaveSingleOrder(updatedOrder, selectedActionItem.id);
        }
        setDataList(prev => prev.map(p => p.id === selectedActionItem.id ? updatedOrder : p));
        setSelectedActionItem(updatedOrder);
      }

      setFbSuccessMsg('✓ Feedback Buyer berhasil disimpan dan tersimpan ke database!');
      setFbComments('');
      setFbSaving(false);

      setTimeout(() => {
        setFbSuccessMsg('');
      }, 3500);
    } catch (err) {
      console.error('Error saving buyer feedback:', err);
      alert('Gagal menyimpan feedback buyer: ' + err.message);
      setFbSaving(false);
    }
  };

  // Simpan Status Follow Up Pre-Production dari Modal Terpadu
  const handleSaveFollowUpFromModal = async () => {
    if (!selectedActionItem) return;
    setFuSaving(true);
    try {
      const updatedOrder = {
        ...selectedActionItem,
        pp_sample_status: fuPpStatus,
        remarks: fuRemarks || null,
        notes: fuNotes || null
      };

      if (onSaveSingleOrder) {
        const res = await onSaveSingleOrder(updatedOrder, selectedActionItem.id);
        if (res && res.success === false) {
          alert(res.error || 'Gagal menyimpan data follow up');
          setFuSaving(false);
          return;
        }
      }

      setDataList(prev => prev.map(p => p.id === selectedActionItem.id ? updatedOrder : p));
      setSelectedActionItem(updatedOrder);
      setFuSuccessMsg('✓ Status follow up & remarks berhasil diperbarui!');
      setFuSaving(false);
      setTimeout(() => setFuSuccessMsg(''), 3000);
    } catch (err) {
      alert('Gagal memperbarui follow up: ' + err.message);
      setFuSaving(false);
    }
  };

  // Simpan Edit Data Order dari Modal Terpadu (dengan Lock Indikator)
  const handleSaveEditOrderFromModal = async () => {
    if (!editOrderData) return;
    if (!editOrderData.buyer || !editOrderData.buyer.trim()) {
      alert('Buyer wajib diisi!');
      return;
    }
    if (!editOrderData.po_number || !editOrderData.po_number.trim()) {
      alert('PO Number wajib diisi!');
      return;
    }

    setEoSaving(true);
    try {
      if (onSaveSingleOrder) {
        const res = await onSaveSingleOrder(editOrderData, editOrderData.id);
        if (res && res.success === false) {
          alert(res.error || 'Gagal menyimpan perubahan order');
          setEoSaving(false);
          return;
        }
      }

      setDataList(prev => prev.map(p => p.id === editOrderData.id ? editOrderData : p));
      setSelectedActionItem(editOrderData);
      setEoSaving(false);
      alert('Data order berhasil diperbarui di database!');
    } catch (err) {
      alert('Gagal menyimpan perubahan order: ' + err.message);
      setEoSaving(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (item) => {
    setEditingItem({ ...item, remarks: item.remarks || '' });
    setEditModalOpen(true);
  };

  // Open New Manual Modal
  const handleOpenNew = () => {
    setEditingItem({
      id: `PP-${Date.now().toString().slice(-6)}`,
      buyer: uniqueBuyers[0] || 'UNIQLO (Fast Retailing)',
      division: 'Casual',
      season: 'SS 2026',
      style_number: 'ST-001',
      product: 'PANT',
      po_number: `PO-${Date.now().toString().slice(-4)}`,
      description: '',
      wash_type: 'Regular Wash',
      order_qty: 1000,
      x_fty_date: new Date().toISOString().split('T')[0],
      pp_sample_status: 'PENDING',
      notes: '',
      remarks: ''
    });
    setEditModalOpen(true);
  };

  // Save Edit Item
  const handleSaveEdit = async () => {
    if (!editingItem) return;
    if (!editingItem.buyer || !editingItem.po_number) {
      alert('Buyer dan PO Number wajib diisi.');
      return;
    }

    if (onSaveSingleOrder) {
      await onSaveSingleOrder(editingItem, editingItem.id);
    } else {
      setDataList(prev => {
        const idx = prev.findIndex(p => p.id === editingItem.id);
        if (idx !== -1) {
          const next = [...prev];
          next[idx] = editingItem;
          return next;
        }
        return [editingItem, ...prev];
      });
    }

    setEditModalOpen(false);
    setEditingItem(null);
  };

  // Delete Item
  const handleDeleteRow = async (id, po) => {
    if (confirm(`Apakah Anda yakin ingin menghapus data Pre-production PO: ${po}?`)) {
      if (onDeleteOrder) {
        await onDeleteOrder(id);
      }
      setDataList(prev => prev.filter(p => p.id !== id));
    }
  };

  return (
    <div className="tab-pane-container">
      {/* HEADER SECTION */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ 
              background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(16, 185, 129, 0.2))',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              borderRadius: 'var(--radius-md)',
              padding: '8px 12px',
              display: 'inline-flex',
              color: 'var(--primary)'
            }}>
              <FileSpreadsheet size={24} />
            </span>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                Pre-production Follow Up
              </h2>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Monitoring kesiapan pesanan pra-produksi garmen dengan deteksi cerdas 10 Kolom Excel (termasuk Style Number).
              </p>
            </div>
          </div>
        </div>

        {/* TOP ACTIONS */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <input 
            type="file" 
            ref={fileInputRef} 
            accept=".xlsx, .xls, .csv" 
            style={{ display: 'none' }}
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFileProcess(e.target.files[0]);
                e.target.value = '';
              }
            }}
          />

          <button 
            className="btn-secondary" 
            onClick={handleDownloadTemplate}
            title="Download contoh format Excel"
            style={{ fontSize: '0.8rem', padding: '8px 14px' }}
          >
            <Download size={15} />
            <span>Format Excel</span>
          </button>

          <button 
            className="btn-secondary" 
            onClick={handleExportData}
            title="Export data saat ini ke Excel"
            style={{ fontSize: '0.8rem', padding: '8px 14px' }}
          >
            <Download size={15} />
            <span>Export Data</span>
          </button>

          <button 
            className="btn-primary"
            onClick={() => fileInputRef.current?.click()}
            style={{ fontSize: '0.82rem', padding: '8px 16px', background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none' }}
          >
            <Upload size={16} />
            <span>Upload File Excel</span>
          </button>

          <button 
            className="btn-secondary"
            onClick={handleOpenNew}
            style={{ fontSize: '0.82rem', padding: '8px 14px' }}
          >
            <Plus size={15} />
            <span>Tambah PO</span>
          </button>
        </div>
      </div>

      {/* METRIC SUMMARY CARDS */}
      <div className="kpi-grid" style={{ marginBottom: '22px' }}>
        <div className="kpi-card" style={{ '--kpi-color': 'var(--primary)' }}>
          <div>
            <div className="kpi-label">Total Pre-Production PO</div>
            <div className="kpi-value">{totalOrders} <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>orders</span></div>
            <div className="kpi-meta">Terdaftar di modul follow up</div>
          </div>
          <div className="kpi-icon-wrap"><Layers size={20} /></div>
        </div>

        <div className="kpi-card" style={{ '--kpi-color': 'var(--accent-emerald)', '--kpi-bg': 'rgba(16, 185, 129, 0.12)' }}>
          <div>
            <div className="kpi-label">Total Order Quantity</div>
            <div className="kpi-value">{totalQty.toLocaleString()} <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>pcs</span></div>
            <div className="kpi-meta">Volume pesanan produksi</div>
          </div>
          <div className="kpi-icon-wrap"><Package size={20} /></div>
        </div>

        <div className="kpi-card" style={{ '--kpi-color': 'var(--accent-indigo)', '--kpi-bg': 'rgba(99, 102, 241, 0.12)' }}>
          <div>
            <div className="kpi-label">PP Sample Approved</div>
            <div className="kpi-value">{totalApproved} <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>styles</span></div>
            <div className="kpi-meta">Siap masuk lintasan potong & jahit</div>
          </div>
          <div className="kpi-icon-wrap"><CheckCircle2 size={20} /></div>
        </div>

        <div className="kpi-card" style={{ '--kpi-color': 'var(--accent-amber)', '--kpi-bg': 'rgba(245, 158, 11, 0.12)' }}>
          <div>
            <div className="kpi-label">Pending Approval / Review</div>
            <div className="kpi-value">{totalPending} <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>styles</span></div>
            <div className="kpi-meta">Menunggu komentar buyer / revisi</div>
          </div>
          <div className="kpi-icon-wrap"><Clock size={20} /></div>
        </div>
      </div>

      {/* DRAG AND DROP HERO DROPZONE / LOADING INTERFACE */}
      <div 
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (e.dataTransfer.files && e.dataTransfer.files[0] && !isProcessingFile) {
            handleFileProcess(e.dataTransfer.files[0]);
          }
        }}
        onClick={() => {
          if (!isProcessingFile) fileInputRef.current?.click();
        }}
        style={{
          border: isProcessingFile ? '2px solid rgba(56, 189, 248, 0.7)' : '2px dashed rgba(56, 189, 248, 0.35)',
          background: isProcessingFile ? 'rgba(15, 23, 42, 0.85)' : 'rgba(15, 23, 42, 0.45)',
          boxShadow: isProcessingFile ? '0 0 25px rgba(56, 189, 248, 0.2)' : 'none',
          borderRadius: 'var(--radius-lg)',
          padding: '24px 20px',
          textAlign: 'center',
          cursor: isProcessingFile ? 'wait' : 'pointer',
          marginBottom: '22px',
          transition: 'all 0.25s ease',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px'
        }}
        onMouseEnter={(e) => {
          if (!isProcessingFile) e.currentTarget.style.borderColor = 'var(--primary)';
        }}
        onMouseLeave={(e) => {
          if (!isProcessingFile) e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.35)';
        }}
      >
        {isProcessingFile ? (
          <>
            <div style={{ 
              width: '54px', 
              height: '54px', 
              borderRadius: '50%', 
              background: 'rgba(56, 189, 248, 0.15)', 
              color: 'var(--primary)',
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              boxShadow: '0 0 16px rgba(56, 189, 248, 0.4)'
            }}>
              <Loader2 size={28} className="animate-spin" />
            </div>
            <div>
              <strong style={{ fontSize: '1.02rem', color: 'var(--primary)', display: 'block' }}>
                {processingStatus.title}
              </strong>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: 'var(--text-main)' }}>
                {processingStatus.subtitle}
              </p>
            </div>
            {/* Shimmer progress bar */}
            <div style={{ width: '85%', maxWidth: '440px', height: '6px', background: 'rgba(255, 255, 255, 0.1)', borderRadius: '999px', overflow: 'hidden', marginTop: '4px' }}>
              <div 
                className="shimmer-progress-bar" 
                style={{ width: `${processingStatus.progress}%`, height: '100%', transition: 'width 0.3s ease' }} 
              />
            </div>
            <span style={{ fontSize: '0.73rem', color: 'var(--text-dim)', fontStyle: 'italic' }}>
              Memproses & mengekstrak data Excel secara offline & aman...
            </span>
          </>
        ) : (
          <>
            <div style={{ 
              width: '46px', 
              height: '46px', 
              borderRadius: '50%', 
              background: 'rgba(56, 189, 248, 0.12)', 
              color: 'var(--primary)',
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <Upload size={22} />
            </div>
            <div>
              <strong style={{ fontSize: '0.95rem', color: 'var(--text-main)' }}>
                Tarik & Lepas File Excel ke sini, atau klik untuk Browse
              </strong>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Mendukung berkas <strong>.xlsx, .xls, .csv</strong>. Sistem membaca & memetakan kolom: 
                <em> 1. Buyer &bull; 2. Division &bull; 3. Season &bull; 4. Style Number &bull; 5. Product &bull; 6. PO Number &bull; 7. Descriptions &bull; 8. Wash Type &bull; 9. Order Qty &bull; 10. X-Fty Date</em>
              </p>
            </div>
          </>
        )}
      </div>

      {/* GLOBAL LOADING MODAL OVERLAY SAAT MEMPROSES BERKAS EXCEL */}
      {isProcessingFile && (
        <div className="modal-backdrop" style={{ zIndex: 9999, background: 'rgba(9, 13, 22, 0.82)', backdropFilter: 'blur(8px)' }}>
          <div style={{
            background: 'linear-gradient(145deg, #131d33, #0b1220)',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            borderRadius: 'var(--radius-lg)',
            padding: '32px 36px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)',
            maxWidth: '460px',
            width: '90%'
          }}>
            <div style={{ position: 'relative', width: '64px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ 
                position: 'absolute', 
                inset: 0, 
                borderRadius: '50%', 
                border: '3px solid rgba(56, 189, 248, 0.2)', 
                borderTopColor: 'var(--primary)',
                animation: 'spin 0.85s linear infinite' 
              }} />
              <FileSpreadsheet size={30} color="var(--primary)" />
            </div>

            <div>
              <h3 style={{ margin: '0 0 6px 0', fontSize: '1.1rem', color: 'var(--text-main)', fontWeight: 700 }}>
                {processingStatus.title}
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {processingStatus.subtitle}
              </p>
            </div>

            <div style={{ width: '100%', height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '999px', overflow: 'hidden' }}>
              <div 
                className="shimmer-progress-bar" 
                style={{ width: `${processingStatus.progress}%`, height: '100%', transition: 'width 0.3s ease' }} 
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', color: 'var(--accent-cyan)' }}>
              <Sparkles size={13} />
              <span>Sistem sedang mengekstrak baris riil dan mencocokkan 10 kolom otomatis...</span>
            </div>
          </div>
        </div>
      )}

      {/* FILTER & SEARCH BAR */}
      <div className="timeline-table-card" style={{ marginBottom: '24px', overflow: 'visible' }}>
        <div style={{ 
          padding: '14px 18px', 
          borderBottom: '1px solid var(--border-subtle)', 
          display: 'flex', 
          flexWrap: 'wrap', 
          gap: '12px', 
          alignItems: 'center', 
          justifyContent: 'space-between' 
        }}>
          {/* Search Box */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '260px', flex: 1 }}>
            <Search size={16} color="var(--text-dim)" />
            <input 
              type="text"
              placeholder="Cari Style Number, PO Number, Buyer, Description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
              style={{ width: '100%', background: 'var(--bg-input)' }}
            />
          </div>

          {/* Filter Dropdowns */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Filter size={14} color="var(--text-dim)" />
              <select 
                value={filterBuyer} 
                onChange={(e) => setFilterBuyer(e.target.value)}
                style={{ padding: '6px 10px', fontSize: '0.78rem', background: 'var(--bg-surface)', color: 'var(--text-main)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-sm)' }}
              >
                <option value="ALL">Semua Buyer</option>
                {uniqueBuyers.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>

            <select 
              value={filterSeason} 
              onChange={(e) => setFilterSeason(e.target.value)}
              style={{ padding: '6px 10px', fontSize: '0.78rem', background: 'var(--bg-surface)', color: 'var(--text-main)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-sm)' }}
            >
              <option value="ALL">Semua Season</option>
              {uniqueSeasons.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <select 
              value={filterProduct} 
              onChange={(e) => setFilterProduct(e.target.value)}
              style={{ padding: '6px 10px', fontSize: '0.78rem', background: 'var(--bg-surface)', color: 'var(--text-main)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-sm)' }}
            >
              <option value="ALL">Semua Product</option>
              {uniqueProducts.map(p => <option key={p} value={p}>{p}</option>)}
            </select>

            <select 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{ padding: '6px 10px', fontSize: '0.78rem', background: 'var(--bg-surface)', color: 'var(--text-main)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-sm)' }}
            >
              <option value="ALL">Semua Status PP</option>
              <option value="APPROVED">APPROVED (Disetujui)</option>
              <option value="SUBMITTED">SUBMITTED (Dikirim)</option>
              <option value="PENDING">PENDING (Menunggu)</option>
              <option value="REVISE">REVISE (Revisi)</option>
            </select>

            {(searchQuery || filterBuyer !== 'ALL' || filterSeason !== 'ALL' || filterProduct !== 'ALL' || filterStatus !== 'ALL') && (
              <button 
                onClick={() => {
                  setSearchQuery('');
                  setFilterBuyer('ALL');
                  setFilterSeason('ALL');
                  setFilterProduct('ALL');
                  setFilterStatus('ALL');
                }}
                className="btn-secondary"
                style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                title="Reset Filter"
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* TABEL PRE-PRODUCTION FOLLOW UP DENGAN 14 KOLOM MILESTONE DI KIRI + 10 KOLOM ENTRY AWAL */}
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table className="timeline-table" style={{ width: '100%', minWidth: '2400px', borderCollapse: 'collapse' }}>
            <thead>
              {/* TIER 1: KELOMPOK HEADER */}
              <tr style={{ background: 'rgba(255, 255, 255, 0.04)', borderBottom: '1px solid var(--border-medium)' }}>
                <th rowSpan={2} style={{ width: '45px', textAlign: 'center', verticalAlign: 'middle', borderRight: '1px solid var(--border-subtle)' }}>
                  #
                </th>

                {/* GROUP 1: 14 MILESTONE & ACTUAL SAMPLE ROOM (DI SEBELAH KIRI) */}
                <th colSpan={14} style={{ 
                  textAlign: 'center', 
                  background: 'linear-gradient(90deg, rgba(14, 165, 233, 0.22), rgba(99, 102, 241, 0.22))',
                  color: 'var(--accent-cyan)',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  letterSpacing: '0.5px',
                  padding: '9px 12px',
                  borderRight: '2px solid rgba(56, 189, 248, 0.5)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <Calendar size={15} />
                    <span>MILESTONE &amp; ACTUAL SAMPLE ROOM (14 KOLOM)</span>
                    <span style={{ fontSize: '0.68rem', padding: '2px 8px', borderRadius: '4px', background: 'rgba(56, 189, 248, 0.25)', color: '#fff', fontWeight: 600 }}>
                      Plan Calendar Days (-88d / -44d) &amp; Connected Actuals
                    </span>
                  </div>
                </th>

                {/* GROUP 2: 10 KOLOM ENTRY AWAL EXCEL (DI TENGAH) */}
                <th colSpan={10} style={{ 
                  textAlign: 'center', 
                  background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.22), rgba(20, 184, 166, 0.22))',
                  color: 'var(--accent-emerald)',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  letterSpacing: '0.5px',
                  padding: '9px 12px',
                  borderRight: '2px solid rgba(16, 185, 129, 0.5)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <FileSpreadsheet size={15} />
                    <span>DATA PESANAN PRE-PRODUCTION (10 KOLOM ENTRY EXCEL)</span>
                  </div>
                </th>

                {/* GROUP 3: STATUS, REMARKS & AKSI (DI KANAN) */}
                <th colSpan={3} style={{ 
                  textAlign: 'center', 
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: 'var(--text-main)',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  padding: '9px 12px'
                }}>
                  <span>FOLLOW UP &amp; TINDAKAN</span>
                </th>
              </tr>

              {/* TIER 2: JUDUL SETIAP KOLOM */}
              <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderBottom: '1px solid var(--border-medium)', fontSize: '0.74rem' }}>
                {/* 14 KOLOM MILESTONE */}
                <th style={{ minWidth: '120px', color: 'var(--accent-cyan)', background: 'rgba(14, 165, 233, 0.07)' }} title="Plan Sample Request 1st FIT sample = -88 hari X-Fty (Kalender Days)">
                  1. Plan 1st FIT Req<br/><small style={{ opacity: 0.85, fontWeight: 'normal' }}>(-88d Kalender)</small>
                </th>
                <th style={{ minWidth: '110px', background: 'rgba(14, 165, 233, 0.03)' }} title="Actual Sample Request 1st FIT sample = sesuai actual sample order (Tgl Terima SR)">
                  2. Act 1st FIT Req
                </th>
                <th style={{ minWidth: '110px', background: 'rgba(14, 165, 233, 0.03)' }} title="Actual Sample Request 2nd FIT sample = sesuai actual sample order jika ada">
                  3. Act 2nd FIT Req
                </th>
                <th style={{ minWidth: '110px', background: 'rgba(14, 165, 233, 0.03)' }} title="Actual Sample Request 3rd FIT sample = sesuai actual sample order jika ada">
                  4. Act 3rd FIT Req
                </th>
                <th style={{ minWidth: '115px', background: 'rgba(99, 102, 241, 0.05)' }} title="Actual Sample Submit/ Kirim 1st FIT = sesuai actual sample order">
                  5. Act 1st FIT Submit
                </th>
                <th style={{ minWidth: '115px', background: 'rgba(99, 102, 241, 0.05)' }} title="Actual Sample Submit/ Kirim 2nd FIT = sesuai actual sample order">
                  6. Act 2nd FIT Submit
                </th>
                <th style={{ minWidth: '115px', background: 'rgba(99, 102, 241, 0.05)' }} title="Actual Sample Submit/ Kirim 3rd FIT = sesuai actual sample order">
                  7. Act 3rd FIT Submit
                </th>
                <th style={{ minWidth: '115px', background: 'rgba(168, 85, 247, 0.05)' }} title="Actual BBR Submit/ Kirim 1st FIT = sesuai actual sample order">
                  8. Act 1st FIT BBR
                </th>
                <th style={{ minWidth: '115px', background: 'rgba(168, 85, 247, 0.05)' }} title="Actual BBR Submit/ Kirim 2nd FIT = sesuai actual sample order jika ada">
                  9. Act 2nd FIT BBR
                </th>
                <th style={{ minWidth: '115px', background: 'rgba(168, 85, 247, 0.05)' }} title="Actual BBR Submit/ Kirim 3rd FIT = sesuai actual sample order jika ada">
                  10. Act 3rd FIT BBR
                </th>
                <th style={{ minWidth: '135px', background: 'rgba(236, 72, 153, 0.05)' }} title="Actual 1st FIT comment released = connect dengan Feedback Buyer">
                  11. Act 1st FIT Comment
                </th>
                <th style={{ minWidth: '135px', background: 'rgba(236, 72, 153, 0.05)' }} title="Actual 2nd FIT jika ada, comment released = connect dengan Feedback Buyer">
                  12. Act 2nd FIT Comment
                </th>
                <th style={{ minWidth: '135px', background: 'rgba(236, 72, 153, 0.05)' }} title="Actual 3rd FIT jika ada, comment released = connect dengan Feedback Buyer">
                  13. Act 3rd FIT Comment
                </th>
                <th style={{ minWidth: '125px', color: 'var(--accent-indigo)', background: 'rgba(99, 102, 241, 0.09)', borderRight: '2px solid rgba(56, 189, 248, 0.5)' }} title="Plan PPS dan GMT Sample request = -44 hari X-Fty (Kalender Days)">
                  14. Plan PPS/GMT Req<br/><small style={{ opacity: 0.85, fontWeight: 'normal' }}>(-44d Kalender)</small>
                </th>

                {/* 10 KOLOM ENTRY AWAL EXCEL */}
                <th style={{ minWidth: '140px', background: 'rgba(16, 185, 129, 0.03)' }}>1. Buyer</th>
                <th style={{ minWidth: '100px', background: 'rgba(16, 185, 129, 0.03)' }}>2. Division</th>
                <th style={{ minWidth: '90px', background: 'rgba(16, 185, 129, 0.03)' }}>3. Season</th>
                <th style={{ minWidth: '130px', background: 'rgba(16, 185, 129, 0.03)' }}>4. Style Number</th>
                <th style={{ minWidth: '95px', background: 'rgba(16, 185, 129, 0.03)' }}>5. Product</th>
                <th style={{ minWidth: '120px', background: 'rgba(16, 185, 129, 0.03)' }}>6. PO Number</th>
                <th style={{ minWidth: '220px', background: 'rgba(16, 185, 129, 0.03)' }}>7. Descriptions</th>
                <th style={{ minWidth: '130px', background: 'rgba(16, 185, 129, 0.03)' }}>8. Wash Type</th>
                <th style={{ minWidth: '95px', textAlign: 'right', background: 'rgba(16, 185, 129, 0.03)' }}>9. Order Qty</th>
                <th style={{ minWidth: '135px', background: 'rgba(16, 185, 129, 0.03)', borderRight: '2px solid rgba(16, 185, 129, 0.5)' }}>10. X-Fty Date</th>

                {/* 3 KOLOM FOLLOW UP & AKSI */}
                <th style={{ minWidth: '115px' }}>PP Sample Status</th>
                <th style={{ minWidth: '220px' }}>Remarks (Note Follow Up)</th>
                <th style={{ width: '85px', textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={28} style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--text-muted)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <AlertCircle size={28} color="var(--text-dim)" />
                      <span>Tidak ada data Pre-production yang sesuai dengan filter atau belum ada berkas Excel yang diunggah.</span>
                      <button 
                        className="btn-secondary" 
                        onClick={() => fileInputRef.current?.click()}
                        style={{ marginTop: '8px', fontSize: '0.8rem' }}
                      >
                        <Upload size={14} />
                        <span>Upload File Excel Sekarang</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedData.map((item, index) => {
                  const m = computeMilestones(item);
                  const daysLeft = getDaysUntilXFty(item.x_fty_date);
                  let badgeBg = 'rgba(56, 189, 248, 0.15)';
                  let badgeColor = 'var(--primary)';
                  let badgeText = `${daysLeft} hari lagi`;

                  if (daysLeft === null) {
                    badgeText = 'Tgl belum set';
                    badgeBg = 'rgba(255, 255, 255, 0.05)';
                    badgeColor = 'var(--text-dim)';
                  } else if (daysLeft < 0) {
                    badgeText = `Terlewat ${Math.abs(daysLeft)} hari`;
                    badgeBg = 'rgba(239, 68, 68, 0.2)';
                    badgeColor = 'var(--status-danger)';
                  } else if (daysLeft <= 14) {
                    badgeText = `Urgent (${daysLeft} hari)`;
                    badgeBg = 'rgba(239, 68, 68, 0.2)';
                    badgeColor = 'var(--status-danger)';
                  } else if (daysLeft <= 30) {
                    badgeText = `Mendekati (${daysLeft} hari)`;
                    badgeBg = 'rgba(245, 158, 11, 0.2)';
                    badgeColor = 'var(--status-warning)';
                  }

                  const statusColors = {
                    APPROVED: { bg: 'rgba(16, 185, 129, 0.18)', color: 'var(--status-safe)', label: 'APPROVED' },
                    SUBMITTED: { bg: 'rgba(56, 189, 248, 0.18)', color: 'var(--primary)', label: 'SUBMITTED' },
                    PENDING: { bg: 'rgba(245, 158, 11, 0.18)', color: 'var(--status-warning)', label: 'PENDING' },
                    REVISE: { bg: 'rgba(239, 68, 68, 0.18)', color: 'var(--status-danger)', label: 'REVISE' }
                  };
                  const currentStatus = statusColors[item.pp_sample_status] || statusColors.PENDING;

                  return (
                    <tr key={item.id || index} style={{ transition: 'background 0.15s ease' }}>
                      <td style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.75rem', borderRight: '1px solid var(--border-subtle)' }}>
                        {startIndex + index + 1}
                      </td>

                      {/* 1. Plan Sample Request 1st FIT sample = -88 hari X-Fty */}
                      <td style={{ background: 'rgba(14, 165, 233, 0.03)' }}>
                        {m.plan1stFitReq ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                              {m.plan1stFitReq}
                            </span>
                            <span style={{ fontSize: '0.66rem', color: 'var(--text-dim)' }}>
                              -88d kalender
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 2. Actual Sample Request 1st FIT sample */}
                      <td style={{ background: 'rgba(14, 165, 233, 0.02)' }}>
                        {m.act1stFitReq ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-main)' }}>
                              {m.act1stFitReq}
                            </span>
                            <span style={{ fontSize: '0.65rem', color: 'var(--accent-emerald)', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                              <Check size={10} /> {m.fit1?.sample_id || 'Terdaftar'}
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 3. Actual Sample Request 2nd FIT sample */}
                      <td style={{ background: 'rgba(14, 165, 233, 0.02)' }}>
                        {m.act2ndFitReq ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-main)' }}>
                              {m.act2ndFitReq}
                            </span>
                            <span style={{ fontSize: '0.65rem', color: 'var(--accent-emerald)', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                              <Check size={10} /> {m.fit2?.sample_id || '2nd FIT'}
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 4. Actual Sample Request 3rd FIT sample */}
                      <td style={{ background: 'rgba(14, 165, 233, 0.02)' }}>
                        {m.act3rdFitReq ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-main)' }}>
                              {m.act3rdFitReq}
                            </span>
                            <span style={{ fontSize: '0.65rem', color: 'var(--accent-emerald)', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                              <Check size={10} /> {m.fit3?.sample_id || '3rd FIT'}
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 5. Actual Sample Submit/ Kirim 1st FIT */}
                      <td style={{ background: 'rgba(99, 102, 241, 0.03)' }}>
                        {m.act1stFitSubmit ? (
                          <span style={{ 
                            fontFamily: 'var(--font-mono)', 
                            fontSize: '0.78rem', 
                            fontWeight: 600, 
                            color: 'var(--accent-emerald)',
                            background: 'rgba(16, 185, 129, 0.12)',
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)',
                            display: 'inline-block'
                          }}>
                            {m.act1stFitSubmit}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 6. Actual Sample Submit/ Kirim 2nd FIT */}
                      <td style={{ background: 'rgba(99, 102, 241, 0.03)' }}>
                        {m.act2ndFitSubmit ? (
                          <span style={{ 
                            fontFamily: 'var(--font-mono)', 
                            fontSize: '0.78rem', 
                            fontWeight: 600, 
                            color: 'var(--accent-emerald)',
                            background: 'rgba(16, 185, 129, 0.12)',
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)',
                            display: 'inline-block'
                          }}>
                            {m.act2ndFitSubmit}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 7. Actual Sample Submit/ Kirim 3rd FIT */}
                      <td style={{ background: 'rgba(99, 102, 241, 0.03)' }}>
                        {m.act3rdFitSubmit ? (
                          <span style={{ 
                            fontFamily: 'var(--font-mono)', 
                            fontSize: '0.78rem', 
                            fontWeight: 600, 
                            color: 'var(--accent-emerald)',
                            background: 'rgba(16, 185, 129, 0.12)',
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)',
                            display: 'inline-block'
                          }}>
                            {m.act3rdFitSubmit}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 8. Actual BBR Submit/ Kirim 1st FIT */}
                      <td style={{ background: 'rgba(168, 85, 247, 0.03)' }}>
                        {m.act1stFitBbr ? (
                          <span style={{ 
                            fontFamily: 'var(--font-mono)', 
                            fontSize: '0.78rem', 
                            fontWeight: 600, 
                            color: 'var(--accent-purple)',
                            background: 'rgba(168, 85, 247, 0.12)',
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)',
                            display: 'inline-block'
                          }}>
                            {m.act1stFitBbr}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 9. Actual BBR Submit/ Kirim 2nd FIT */}
                      <td style={{ background: 'rgba(168, 85, 247, 0.03)' }}>
                        {m.act2ndFitBbr ? (
                          <span style={{ 
                            fontFamily: 'var(--font-mono)', 
                            fontSize: '0.78rem', 
                            fontWeight: 600, 
                            color: 'var(--accent-purple)',
                            background: 'rgba(168, 85, 247, 0.12)',
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)',
                            display: 'inline-block'
                          }}>
                            {m.act2ndFitBbr}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 10. Actual BBR Submit/ Kirim 3rd FIT */}
                      <td style={{ background: 'rgba(168, 85, 247, 0.03)' }}>
                        {m.act3rdFitBbr ? (
                          <span style={{ 
                            fontFamily: 'var(--font-mono)', 
                            fontSize: '0.78rem', 
                            fontWeight: 600, 
                            color: 'var(--accent-purple)',
                            background: 'rgba(168, 85, 247, 0.12)',
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)',
                            display: 'inline-block'
                          }}>
                            {m.act3rdFitBbr}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 11. Actual 1st FIT comment released (Connect Buyer Feedback) */}
                      <td style={{ background: 'rgba(236, 72, 153, 0.03)' }}>
                        {m.act1stFitComment ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-main)' }}>
                              {m.act1stFitComment}
                            </span>
                            {m.fb1Decision && (
                              <span style={{ 
                                fontSize: '0.67rem', 
                                fontWeight: 700, 
                                padding: '1px 5px', 
                                borderRadius: '3px',
                                width: 'fit-content',
                                background: m.fb1Decision === 'APPROVED' ? 'rgba(16, 185, 129, 0.18)' :
                                            m.fb1Decision === 'REVISE' ? 'rgba(245, 158, 11, 0.18)' : 'rgba(239, 68, 68, 0.18)',
                                color: m.fb1Decision === 'APPROVED' ? 'var(--status-safe)' :
                                       m.fb1Decision === 'REVISE' ? 'var(--status-warning)' : 'var(--status-danger)'
                              }} title={m.fb1Comments || ''}>
                                {m.fb1Decision}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 12. Actual 2nd FIT comment released */}
                      <td style={{ background: 'rgba(236, 72, 153, 0.03)' }}>
                        {m.act2ndFitComment ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-main)' }}>
                              {m.act2ndFitComment}
                            </span>
                            {m.fb2Decision && (
                              <span style={{ 
                                fontSize: '0.67rem', 
                                fontWeight: 700, 
                                padding: '1px 5px', 
                                borderRadius: '3px',
                                width: 'fit-content',
                                background: m.fb2Decision === 'APPROVED' ? 'rgba(16, 185, 129, 0.18)' :
                                            m.fb2Decision === 'REVISE' ? 'rgba(245, 158, 11, 0.18)' : 'rgba(239, 68, 68, 0.18)',
                                color: m.fb2Decision === 'APPROVED' ? 'var(--status-safe)' :
                                       m.fb2Decision === 'REVISE' ? 'var(--status-warning)' : 'var(--status-danger)'
                              }} title={m.fb2Comments || ''}>
                                {m.fb2Decision}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 13. Actual 3rd FIT comment released */}
                      <td style={{ background: 'rgba(236, 72, 153, 0.03)' }}>
                        {m.act3rdFitComment ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-main)' }}>
                              {m.act3rdFitComment}
                            </span>
                            {m.fb3Decision && (
                              <span style={{ 
                                fontSize: '0.67rem', 
                                fontWeight: 700, 
                                padding: '1px 5px', 
                                borderRadius: '3px',
                                width: 'fit-content',
                                background: m.fb3Decision === 'APPROVED' ? 'rgba(16, 185, 129, 0.18)' :
                                            m.fb3Decision === 'REVISE' ? 'rgba(245, 158, 11, 0.18)' : 'rgba(239, 68, 68, 0.18)',
                                color: m.fb3Decision === 'APPROVED' ? 'var(--status-safe)' :
                                       m.fb3Decision === 'REVISE' ? 'var(--status-warning)' : 'var(--status-danger)'
                              }} title={m.fb3Comments || ''}>
                                {m.fb3Decision}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 14. Plan PPS dan GMT Sample request = -44 hari X-Fty */}
                      <td style={{ background: 'rgba(99, 102, 241, 0.05)', borderRight: '2px solid rgba(56, 189, 248, 0.5)' }}>
                        {m.planPpsGmtReq ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-indigo)' }}>
                              {m.planPpsGmtReq}
                            </span>
                            <span style={{ fontSize: '0.66rem', color: 'var(--text-dim)' }}>
                              -44d kalender
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>-</span>
                        )}
                      </td>

                      {/* 1. Buyer */}
                      <td style={{ background: 'rgba(16, 185, 129, 0.02)' }}>
                        <strong style={{ color: 'var(--text-main)', fontSize: '0.84rem' }}>
                          {item.buyer}
                        </strong>
                      </td>

                      {/* 2. Division */}
                      <td style={{ background: 'rgba(16, 185, 129, 0.02)' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {item.division || '-'}
                        </span>
                      </td>

                      {/* 3. Season */}
                      <td style={{ background: 'rgba(16, 185, 129, 0.02)' }}>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          padding: '2px 8px', 
                          borderRadius: 'var(--radius-sm)',
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-main)',
                          fontFamily: 'var(--font-mono)'
                        }}>
                          {item.season || '-'}
                        </span>
                      </td>

                      {/* 4. Style Number */}
                      <td style={{ background: 'rgba(16, 185, 129, 0.02)' }}>
                        {item.style_number ? (
                          <span style={{ 
                            fontFamily: 'var(--font-mono)', 
                            fontWeight: 700, 
                            color: 'var(--accent-cyan)',
                            fontSize: '0.82rem',
                            background: 'rgba(6, 182, 212, 0.1)',
                            border: '1px solid rgba(6, 182, 212, 0.25)',
                            padding: '2px 7px',
                            borderRadius: 'var(--radius-sm)',
                            display: 'inline-block'
                          }}>
                            {item.style_number}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.78rem' }}>-</span>
                        )}
                      </td>

                      {/* 5. Product */}
                      <td style={{ background: 'rgba(16, 185, 129, 0.02)' }}>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          fontWeight: 700,
                          padding: '3px 8px', 
                          borderRadius: 'var(--radius-sm)',
                          background: item.product === 'PANT' ? 'rgba(56, 189, 248, 0.15)' :
                                      item.product === 'SHORT' ? 'rgba(16, 185, 129, 0.15)' :
                                      item.product === 'JACKET' ? 'rgba(168, 85, 247, 0.15)' :
                                      'rgba(245, 158, 11, 0.15)',
                          color: item.product === 'PANT' ? 'var(--primary)' :
                                 item.product === 'SHORT' ? 'var(--accent-emerald)' :
                                 item.product === 'JACKET' ? 'var(--accent-purple)' :
                                 'var(--accent-amber)'
                        }}>
                          {item.product || '-'}
                        </span>
                      </td>

                      {/* 6. PO Number */}
                      <td style={{ background: 'rgba(16, 185, 129, 0.02)' }}>
                        <span style={{ 
                          fontFamily: 'var(--font-mono)', 
                          fontWeight: 700, 
                          color: 'var(--primary)',
                          fontSize: '0.82rem'
                        }}>
                          {item.po_number}
                        </span>
                      </td>

                      {/* 7. Descriptions */}
                      <td style={{ background: 'rgba(16, 185, 129, 0.02)' }}>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-main)', fontWeight: 500, lineHeight: 1.3 }}>
                          {item.description || '-'}
                        </div>
                        {item.notes && (
                          <div style={{ fontSize: '0.71rem', color: 'var(--text-dim)', marginTop: '2px', fontStyle: 'italic' }}>
                            {item.notes}
                          </div>
                        )}
                      </td>

                      {/* 8. Wash Type */}
                      <td style={{ background: 'rgba(16, 185, 129, 0.02)' }}>
                        <span style={{ 
                          fontSize: '0.75rem',
                          color: 'var(--text-muted)',
                          background: 'rgba(255, 255, 255, 0.03)',
                          padding: '3px 8px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-subtle)',
                          display: 'inline-block'
                        }}>
                          {item.wash_type || 'Non-Wash / Raw'}
                        </span>
                      </td>

                      {/* 9. Order Qty */}
                      <td style={{ textAlign: 'right', background: 'rgba(16, 185, 129, 0.02)' }}>
                        <span style={{ 
                          fontFamily: 'var(--font-mono)', 
                          fontWeight: 700, 
                          color: 'var(--text-main)',
                          fontSize: '0.85rem'
                        }}>
                          {Number(item.order_qty).toLocaleString()}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginLeft: '3px' }}>pcs</span>
                      </td>

                      {/* 10. X-Fty atau shipment date */}
                      <td style={{ background: 'rgba(16, 185, 129, 0.02)', borderRight: '2px solid rgba(16, 185, 129, 0.5)' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)' }}>
                            {item.x_fty_date || '-'}
                          </span>
                          {item.x_fty_date && (
                            <span style={{ 
                              fontSize: '0.68rem', 
                              padding: '1px 6px', 
                              borderRadius: 'var(--radius-sm)', 
                              background: badgeBg, 
                              color: badgeColor,
                              fontWeight: 600,
                              width: 'fit-content'
                            }}>
                              {badgeText}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* PP Sample Status */}
                      <td>
                        <span style={{ 
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: 'var(--radius-sm)',
                          background: currentStatus.bg,
                          color: currentStatus.color,
                          display: 'inline-block'
                        }}>
                          {currentStatus.label}
                        </span>
                      </td>

                      {/* Remarks (Note Follow Up) */}
                      <td>
                        {item.remarks ? (
                          <div style={{ 
                            fontSize: '0.78rem', 
                            color: 'var(--text-main)', 
                            background: 'rgba(255, 255, 255, 0.03)', 
                            border: '1px solid var(--border-subtle)', 
                            borderRadius: 'var(--radius-sm)', 
                            padding: '4px 8px',
                            maxWidth: '240px',
                            lineHeight: 1.35
                          }} title={item.remarks}>
                            {item.remarks}
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.74rem', color: 'var(--text-dim)', fontStyle: 'italic' }}>
                            -
                          </span>
                        )}
                      </td>

                      {/* Aksi: Munculkan di Modal Terpadu (TIDAK di bawah tabel) */}
                      <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <button 
                            className="btn-action-followup" 
                            title="Buka Modal Follow Up & Entry Feedback Buyer"
                            onClick={() => handleOpenRowAction(item, 'FEEDBACK')}
                            style={{ 
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '5px 10px',
                              background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.22), rgba(99, 102, 241, 0.28))',
                              border: '1px solid rgba(56, 189, 248, 0.55)',
                              borderRadius: 'var(--radius-sm)',
                              color: 'var(--accent-cyan)',
                              fontSize: '0.73rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <MessageSquare size={13} />
                            <span>Follow Up</span>
                          </button>
                          <button 
                            className="icon-btn" 
                            title="Hapus Data PO"
                            onClick={() => handleDeleteRow(item.id, item.po_number)}
                            style={{ padding: '5px', color: 'var(--status-danger)', opacity: 0.8 }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* FOOTER & KONTROL PAGINATION (MAKS DATA DITAMPILKAN 20 BARIS PER HALAMAN) */}
        <div style={{ 
          padding: '12px 18px', 
          borderTop: '1px solid var(--border-subtle)', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          flexWrap: 'wrap', 
          gap: '12px',
          fontSize: '0.78rem', 
          color: 'var(--text-dim)',
          background: 'rgba(255, 255, 255, 0.015)'
        }}>
          {/* Info Baris & Pilihan Baris per Halaman (Dropdown Interaktif) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span>
              Menampilkan baris <strong>{totalRows === 0 ? 0 : startIndex + 1}</strong> - <strong>{endIndex}</strong> dari <strong>{totalRows}</strong> pesanan Pre-production.
            </span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Tampilkan:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="form-select"
                style={{
                  padding: '3px 8px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-medium)',
                  color: 'var(--accent-cyan)',
                  cursor: 'pointer',
                  width: 'auto'
                }}
              >
                <option value={5}>5 baris/hal</option>
                <option value={10}>10 baris/hal</option>
                <option value={20}>20 baris/hal</option>
                <option value={50}>50 baris/hal</option>
                <option value={100}>100 baris/hal</option>
              </select>
            </div>
          </div>

          {/* Kontrol Navigasi Pagination Lengkap dengan Link Halaman Berikutnya */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {/* Tombol Halaman Pertama */}
            <button
              className="icon-btn"
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage(1)}
              title="Ke Halaman Pertama"
              style={{ 
                padding: '5px 8px', 
                borderRadius: 'var(--radius-sm)',
                opacity: safeCurrentPage <= 1 ? 0.35 : 1,
                cursor: safeCurrentPage <= 1 ? 'not-allowed' : 'pointer',
                border: '1px solid var(--border-subtle)',
                background: 'rgba(255, 255, 255, 0.03)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <ChevronsLeft size={15} />
            </button>

            {/* Tombol Halaman Sebelumnya */}
            <button
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              title="Halaman Sebelumnya"
              style={{ 
                padding: '5px 10px', 
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.74rem',
                fontWeight: 600,
                opacity: safeCurrentPage <= 1 ? 0.35 : 1,
                cursor: safeCurrentPage <= 1 ? 'not-allowed' : 'pointer',
                border: '1px solid var(--border-subtle)',
                background: 'rgba(255, 255, 255, 0.04)',
                color: 'var(--text-main)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                transition: 'all 0.15s ease'
              }}
            >
              <ChevronLeft size={14} />
              <span>Sebelumnya</span>
            </button>

            {/* Tombol Angka Halaman */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - safeCurrentPage) <= 2)
                .reduce((acc, p, idx, arr) => {
                  if (idx > 0 && p - arr[idx - 1] > 1) {
                    acc.push('...');
                  }
                  acc.push(p);
                  return acc;
                }, [])
                .map((p, idx) => {
                  if (p === '...') {
                    return <span key={`ellipsis-${idx}`} style={{ padding: '0 4px', color: 'var(--text-dim)' }}>...</span>;
                  }
                  const isActive = p === safeCurrentPage;
                  return (
                    <button
                      key={p}
                      onClick={() => setCurrentPage(p)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.76rem',
                        fontWeight: isActive ? 800 : 500,
                        background: isActive ? 'linear-gradient(135deg, var(--primary), var(--accent-indigo))' : 'rgba(255, 255, 255, 0.04)',
                        color: isActive ? '#fff' : 'var(--text-main)',
                        border: isActive ? '1px solid var(--accent-cyan)' : '1px solid var(--border-subtle)',
                        cursor: 'pointer',
                        minWidth: '28px',
                        textAlign: 'center',
                        boxShadow: isActive ? '0 2px 8px rgba(56, 189, 248, 0.35)' : 'none',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {p}
                    </button>
                  );
                })
              }
            </div>

            {/* Tombol Halaman Berikutnya (Link ke halaman berikutnya) */}
            <button
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              title={safeCurrentPage >= totalPages ? 'Sudah di halaman terakhir' : `Ke Halaman ${safeCurrentPage + 1}`}
              style={{ 
                padding: '5px 12px', 
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.74rem',
                fontWeight: 700,
                opacity: safeCurrentPage >= totalPages ? 0.4 : 1,
                cursor: safeCurrentPage >= totalPages ? 'not-allowed' : 'pointer',
                border: safeCurrentPage < totalPages ? '1px solid rgba(56, 189, 248, 0.5)' : '1px solid var(--border-subtle)',
                background: safeCurrentPage < totalPages 
                  ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.15), rgba(99, 102, 241, 0.2))' 
                  : 'rgba(255, 255, 255, 0.04)',
                color: safeCurrentPage < totalPages ? 'var(--accent-cyan)' : 'var(--text-dim)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                transition: 'all 0.15s ease',
                boxShadow: safeCurrentPage < totalPages ? '0 2px 8px rgba(56, 189, 248, 0.2)' : 'none'
              }}
            >
              <span>Halaman Berikutnya</span>
              <ChevronRight size={14} />
            </button>

            {/* Tombol Terakhir */}
            <button
              className="icon-btn"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage(totalPages)}
              title="Ke Halaman Terakhir"
              style={{ 
                padding: '5px 8px', 
                borderRadius: 'var(--radius-sm)',
                opacity: safeCurrentPage >= totalPages ? 0.35 : 1,
                cursor: safeCurrentPage >= totalPages ? 'not-allowed' : 'pointer',
                border: '1px solid var(--border-subtle)',
                background: 'rgba(255, 255, 255, 0.03)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <ChevronsRight size={15} />
            </button>

            {/* Indikator Hal X dari Y */}
            <span style={{ 
              fontSize: '0.73rem', 
              color: 'var(--text-muted)', 
              marginLeft: '6px', 
              background: 'rgba(255, 255, 255, 0.03)',
              padding: '3px 8px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)',
              fontFamily: 'var(--font-mono)'
            }}>
              Hal {safeCurrentPage}/{totalPages}
            </span>
          </div>

          {/* Reset Seluruh Data */}
          {dataList.length > 0 && (
            <button 
              onClick={() => {
                if (confirm('Apakah Anda yakin ingin menghapus/mereset SELURUH data Pre-production follow up?')) {
                  if (onClearOrders) onClearOrders();
                  setDataList([]);
                }
              }}
              style={{ 
                background: 'none', 
                border: 'none', 
                color: 'var(--status-danger)', 
                cursor: 'pointer', 
                fontSize: '0.75rem', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '4px',
                opacity: 0.8
              }}
            >
              <Trash2 size={12} />
              <span>Reset Seluruh Data</span>
            </button>
          )}
        </div>
      </div>

      {/* MODAL INTERAKTIF: PEMBACAAN DAN PEMETAAN KOLOM HEADER EXCEL */}
      {uploadModalOpen && (
        <div className="modal-overlay" onClick={() => !isSavingToDb && setUploadModalOpen(false)}>
          <div 
            className="modal-card" 
            style={{ maxWidth: '1100px', width: '96%', maxHeight: '92vh', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            
            {/* OVERLAY LOADING MENYIMPAN KE DATABASE */}
            {isSavingToDb && (
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(9, 14, 25, 0.88)',
                backdropFilter: 'blur(8px)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 200,
                gap: '16px',
                padding: '24px',
                textAlign: 'center'
              }}>
                <div style={{ position: 'relative', width: '70px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ 
                    position: 'absolute', 
                    inset: 0, 
                    borderRadius: '50%', 
                    border: '3px solid rgba(16, 185, 129, 0.25)', 
                    borderTopColor: savingSuccess ? 'var(--status-safe)' : 'var(--accent-cyan)',
                    animation: 'spin 0.85s linear infinite' 
                  }} />
                  {savingSuccess ? (
                    <CheckCircle2 size={34} color="var(--status-safe)" />
                  ) : (
                    <Database size={32} color="var(--primary)" />
                  )}
                </div>

                <div>
                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.2rem', color: 'var(--text-main)', fontWeight: 700 }}>
                    {savingSuccess ? 'Data Berhasil Disimpan!' : 'Menyimpan Data ke Database'}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)', maxWidth: '420px' }}>
                    {savingStatusText}
                  </p>
                </div>

                <div style={{ width: '320px', maxWidth: '85%', height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                  <div 
                    className="shimmer-progress-bar" 
                    style={{ 
                      width: '100%', 
                      height: '100%', 
                      background: savingSuccess 
                        ? 'linear-gradient(90deg, rgba(16, 185, 129, 0.3), rgba(16, 185, 129, 0.9), rgba(16, 185, 129, 0.3))'
                        : 'linear-gradient(90deg, rgba(56, 189, 248, 0.3), rgba(56, 189, 248, 0.9), rgba(56, 189, 248, 0.3))'
                    }} 
                  />
                </div>

                <span style={{ fontSize: '0.76rem', color: savingSuccess ? 'var(--status-safe)' : 'var(--text-dim)', fontWeight: 600 }}>
                  {savingSuccess ? '✓ Data telah masuk ke database lokal, mengalihkan...' : 'Mohon tunggu sejenak, jangan menutup jendela ini...'}
                </span>
              </div>
            )}

            <div className="modal-header" style={{ borderBottom: '1px solid var(--border-medium)', padding: '14px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ 
                  background: 'rgba(56, 189, 248, 0.15)', 
                  color: 'var(--primary)', 
                  padding: '6px', 
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex',
                  alignItems: 'center'
                }}>
                  <FileSpreadsheet size={20} />
                </span>
                <div>
                  <h3 className="modal-title" style={{ fontSize: '1.05rem', margin: 0 }}>
                    Hasil Pembacaan Kolom Header Excel
                  </h3>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Sistem mendeteksi kolom pada berkas Excel dan memetakan ke 10 data yang Anda butuhkan (termasuk Style Number).
                  </p>
                </div>
              </div>
              <button 
                className="icon-btn" 
                onClick={() => setUploadModalOpen(false)}
                disabled={isSavingToDb}
                style={{ opacity: isSavingToDb ? 0.4 : 1, cursor: isSavingToDb ? 'not-allowed' : 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ overflowY: 'auto', padding: '18px 20px', flex: 1 }}>
              {/* 1. INFORMASI BERKAS & DAFTAR KOLOM YANG DITEMUKAN DI EXCEL */}
              {uploadStats && (
                <div style={{ 
                  background: 'rgba(15, 23, 42, 0.65)', 
                  border: '1px solid var(--border-subtle)', 
                  borderRadius: 'var(--radius-md)', 
                  padding: '14px 16px',
                  marginBottom: '18px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                    <div>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        Berkas: <code style={{ color: 'var(--primary)' }}>{uploadStats.fileName}</code>
                      </span>
                      <span style={{ margin: '0 8px', color: 'var(--border-medium)' }}>|</span>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Sheet: <strong>{uploadStats.sheetName}</strong> &bull; Total Baris: <strong>{uploadStats.rowCount}</strong> baris data
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ 
                        fontSize: '0.75rem', 
                        padding: '3px 10px', 
                        borderRadius: 'var(--radius-full)', 
                        background: mappedCount >= 6 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                        color: mappedCount >= 6 ? 'var(--status-safe)' : 'var(--accent-amber)',
                        fontWeight: 700,
                        border: '1px solid currentColor'
                      }}>
                        {mappedCount} dari 10 Kolom Terpetakan
                      </span>

                      <button 
                        className="btn-secondary"
                        onClick={handleResetAutoDetect}
                        disabled={isSavingToDb}
                        style={{ fontSize: '0.72rem', padding: '4px 8px' }}
                        title="Deteksi Ulang Otomatis"
                      >
                        <RotateCcw size={12} />
                        <span>Reset Auto-Detect</span>
                      </button>
                    </div>
                  </div>

                  {/* CHIP TAGS: SEMUA KOLOM YANG BERHASIL DIBACA DARI FILE EXCEL */}
                  <div>
                    <div style={{ fontSize: '0.73rem', fontWeight: 600, color: 'var(--text-dim)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Semua Header Kolom yang Ditemukan di File Excel ({detectedExcelHeaders.length} Kolom):
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {detectedExcelHeaders.map((headerName, idx) => {
                        const isUsed = Object.values(columnMapping).includes(headerName);
                        return (
                          <span 
                            key={idx}
                            style={{ 
                              fontSize: '0.73rem',
                              padding: '2px 8px',
                              borderRadius: 'var(--radius-sm)',
                              background: isUsed ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                              color: isUsed ? 'var(--primary)' : 'var(--text-dim)',
                              border: isUsed ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid var(--border-subtle)',
                              fontWeight: isUsed ? 600 : 400
                            }}
                          >
                            {headerName} {isUsed && '✓'}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* INDIKATOR KUNCI SINKRONISASI (LOCK): STYLE NUMBER + ORDER QTY + X-FTY DATE */}
                  <div style={{
                    marginTop: '12px',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'linear-gradient(90deg, rgba(56, 189, 248, 0.1), rgba(16, 185, 129, 0.1))',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Lock size={16} color="var(--accent-cyan)" />
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          Smart Upsert Lock: <span style={{ color: 'var(--accent-cyan)' }}>Style Number</span> + <span style={{ color: 'var(--accent-emerald)' }}>Order Qty</span> + <span style={{ color: 'var(--accent-cyan)' }}>X-Fty Date</span>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          Data baru akan disimpan (Insert) dan data lama yang sudah ada otomatis terupdate dengan data terbaru (Update).
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ 
                        fontSize: '0.73rem', 
                        padding: '3px 8px', 
                        borderRadius: 'var(--radius-sm)', 
                        background: 'rgba(16, 185, 129, 0.2)', 
                        color: 'var(--status-safe)',
                        fontWeight: 700,
                        border: '1px solid rgba(16, 185, 129, 0.4)'
                      }}>
                        +{syncSummary.newCount} Data Baru (Insert)
                      </span>
                      <span style={{ 
                        fontSize: '0.73rem', 
                        padding: '3px 8px', 
                        borderRadius: 'var(--radius-sm)', 
                        background: 'rgba(245, 158, 11, 0.2)', 
                        color: 'var(--status-warning)',
                        fontWeight: 700,
                        border: '1px solid rgba(245, 158, 11, 0.4)'
                      }}>
                        ↻ {syncSummary.updateCount} Terupdate (Update)
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. INTERACTIVE HEADER MAPPING INTERFACE (PEMETAAN 10 KOLOM) */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <h4 style={{ fontSize: '0.88rem', fontWeight: 700, margin: 0, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Settings2 size={16} color="var(--primary)" />
                    <span>Pemeriksaan 10 Kolom yang Dibutuhkan Sistem:</span>
                  </h4>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-dim)' }}>
                    Anda dapat mengubah pilihan kolom pada dropdown jika nama header di Excel berbeda
                  </span>
                </div>

                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', 
                  gap: '10px' 
                }}>
                  {REQUIRED_COLUMNS_CONFIG.map((col) => {
                    const mappedHeader = columnMapping[col.key] || '';
                    const isMatched = Boolean(mappedHeader);

                    // Ambil contoh data baris 1 dari kolom Excel yang terpilih
                    const sampleValue = (isMatched && rawExcelRows[0] && rawExcelRows[0][mappedHeader] !== undefined)
                      ? String(rawExcelRows[0][mappedHeader])
                      : '';

                    return (
                      <div 
                        key={col.key}
                        style={{ 
                          background: isMatched ? 'rgba(18, 26, 46, 0.7)' : 'rgba(245, 158, 11, 0.05)',
                          border: isMatched ? '1px solid var(--border-medium)' : '1px solid rgba(245, 158, 11, 0.3)',
                          borderRadius: 'var(--radius-md)',
                          padding: '10px 12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px'
                        }}
                      >
                        {/* Header Box Kolom Target */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
                            {col.num}. {col.label} {col.required && <span style={{ color: 'var(--status-danger)' }}>*</span>}
                          </span>
                          
                          <span style={{ 
                            fontSize: '0.68rem', 
                            padding: '1px 6px', 
                            borderRadius: 'var(--radius-sm)',
                            background: isMatched ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                            color: isMatched ? 'var(--status-safe)' : 'var(--accent-amber)',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}>
                            {isMatched ? <Check size={11} /> : <AlertCircle size={11} />}
                            {isMatched ? 'Sesuai' : 'Belum Cocok'}
                          </span>
                        </div>

                        {/* Dropdown Selector Header Excel */}
                        <div>
                          <select 
                            className="form-input"
                            value={mappedHeader}
                            onChange={(e) => handleMappingChange(col.key, e.target.value)}
                            disabled={isSavingToDb}
                            style={{ 
                              fontSize: '0.78rem', 
                              padding: '6px 8px', 
                              borderColor: isMatched ? 'rgba(56, 189, 248, 0.3)' : 'rgba(245, 158, 11, 0.4)',
                              background: 'var(--bg-surface)'
                            }}
                          >
                            <option value="">-- [Pilih Kolom dari File Excel] --</option>
                            {detectedExcelHeaders.map((h, i) => (
                              <option key={i} value={h}>
                                Kolom: "{h}"
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Cuplikan Sampel Data Baris Pertama */}
                        <div style={{ fontSize: '0.71rem', color: 'var(--text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {isMatched ? (
                            <span>
                              Contoh isi data: <strong style={{ color: 'var(--text-main)' }}>"{sampleValue || '-'}"</strong>
                            </span>
                          ) : (
                            <span style={{ color: 'var(--accent-amber)' }}>
                              Kolom belum dipetakan. Data akan dikosongkan.
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. LIVE DATA PREVIEW (PRATINJAU DATA RIIL BERDASARKAN PEMETAAN) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ fontSize: '0.85rem', fontWeight: 700, margin: 0, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Eye size={15} color="var(--primary)" />
                    <span>Pratinjau Data Riil Hasil Ekstraksi (5 Baris Pertama):</span>
                  </h4>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    Total {dynamicMappedData.length} baris siap disimpan
                  </span>
                </div>

                <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)' }}>
                  <table className="timeline-table" style={{ fontSize: '0.73rem', width: '100%' }}>
                    <thead>
                      <tr style={{ background: 'rgba(255, 255, 255, 0.04)' }}>
                        <th>1. Buyer</th>
                        <th>2. Division</th>
                        <th>3. Season</th>
                        <th>4. Style Number</th>
                        <th>5. Product</th>
                        <th>6. PO Number</th>
                        <th>7. Descriptions</th>
                        <th>8. Wash Type</th>
                        <th style={{ textAlign: 'right' }}>9. Order Qty</th>
                        <th>10. X-Fty Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dynamicMappedData.length === 0 ? (
                        <tr>
                          <td colSpan={10} style={{ textAlign: 'center', padding: '20px', color: 'var(--text-dim)' }}>
                            Belum ada baris data yang cocok. Silakan tentukan pemetaan kolom di atas.
                          </td>
                        </tr>
                      ) : (
                        dynamicMappedData.slice(0, 5).map((row, idx) => (
                          <tr key={idx}>
                            <td><strong>{row.buyer || '-'}</strong></td>
                            <td>{row.division || '-'}</td>
                            <td><code>{row.season || '-'}</code></td>
                            <td><span style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>{row.style_number || '-'}</span></td>
                            <td><span style={{ color: 'var(--primary)', fontWeight: 600 }}>{row.product || '-'}</span></td>
                            <td><code style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>{row.po_number || '-'}</code></td>
                            <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {row.description || '-'}
                            </td>
                            <td>{row.wash_type || '-'}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700 }}>{Number(row.order_qty).toLocaleString()}</td>
                            <td><code>{row.x_fty_date || '-'}</code></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* MODAL FOOTER */}
            <div className="modal-footer" style={{ borderTop: '1px solid var(--border-medium)', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: isSavingToDb ? 'not-allowed' : 'pointer', fontSize: '0.8rem', color: 'var(--text-main)', opacity: isSavingToDb ? 0.6 : 1 }}>
                <input 
                  type="checkbox"
                  checked={replaceExistingOption}
                  disabled={isSavingToDb}
                  onChange={(e) => setReplaceExistingOption(e.target.checked)}
                />
                <span>Gantikan (Replace) seluruh data lama di sistem</span>
              </label>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button 
                  className="btn-secondary" 
                  onClick={() => setUploadModalOpen(false)}
                  disabled={isSavingToDb}
                  style={{ opacity: isSavingToDb ? 0.5 : 1, cursor: isSavingToDb ? 'not-allowed' : 'pointer' }}
                >
                  Batal
                </button>
                <button 
                  className="btn-primary" 
                  onClick={handleConfirmUpload}
                  disabled={isSavingToDb}
                  style={{ 
                    background: isSavingToDb 
                      ? 'rgba(16, 185, 129, 0.4)' 
                      : 'linear-gradient(135deg, #10b981, #059669)', 
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: isSavingToDb ? 'wait' : 'pointer',
                    boxShadow: isSavingToDb ? 'none' : '0 4px 14px rgba(16, 185, 129, 0.35)'
                  }}
                >
                  {isSavingToDb ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Menyimpan ke Database...</span>
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>Simpan {dynamicMappedData.length} Baris ke Database</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDIT / TAMBAH MANUAL */}
      {editModalOpen && editingItem && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div 
            className="modal-card" 
            style={{ maxWidth: '680px', width: '95%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title">
                {editingItem.id && dataList.some(d => d.id === editingItem.id) ? 'Edit Data Pre-Production' : 'Tambah PO Pre-Production Baru'}
              </h3>
              <button className="icon-btn" onClick={() => setEditModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              <div>
                <label className="form-label">1. Buyer *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={editingItem.buyer || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, buyer: e.target.value })}
                  placeholder="Contoh: UNIQLO / ANN.INC"
                />
              </div>

              <div>
                <label className="form-label">2. Division</label>
                <input 
                  type="text"
                  className="form-input"
                  value={editingItem.division || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, division: e.target.value })}
                  placeholder="Contoh: LOFT / Casual"
                />
              </div>

              <div>
                <label className="form-label">3. Season</label>
                <input 
                  type="text"
                  className="form-input"
                  value={editingItem.season || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, season: e.target.value })}
                  placeholder="Contoh: SPRING 27 / SS 2026"
                />
              </div>

              <div>
                <label className="form-label">4. Style Number</label>
                <input 
                  type="text"
                  className="form-input"
                  value={editingItem.style_number || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, style_number: e.target.value })}
                  placeholder="Contoh: ST-8821 / RIVIERA-01"
                />
              </div>

              <div>
                <label className="form-label">5. Product (Garment Item)</label>
                <input 
                  type="text"
                  className="form-input"
                  value={editingItem.product || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, product: e.target.value })}
                  placeholder="Pant / Short / Jacket / Shirt"
                />
              </div>

              <div>
                <label className="form-label">6. PO Number *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={editingItem.po_number || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, po_number: e.target.value })}
                  placeholder="PO-882101 / TBA - TTA"
                />
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label className="form-label">7. Descriptions *</label>
                <textarea 
                  className="form-input"
                  rows={2}
                  value={editingItem.description || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  placeholder="Deskripsi detail model garmen..."
                />
              </div>

              <div>
                <label className="form-label">8. Wash Type</label>
                <input 
                  type="text"
                  className="form-input"
                  value={editingItem.wash_type || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, wash_type: e.target.value })}
                  placeholder="NON Wash / Enzyme Wash"
                />
              </div>

              <div>
                <label className="form-label">9. Order Qty (Pcs) *</label>
                <input 
                  type="number"
                  className="form-input"
                  value={editingItem.order_qty || 0}
                  onChange={(e) => setEditingItem({ ...editingItem, order_qty: parseInt(e.target.value, 10) || 0 })}
                />
              </div>

              <div>
                <label className="form-label">10. X-Fty atau Shipment Date *</label>
                <input 
                  type="date"
                  className="form-input"
                  value={editingItem.x_fty_date || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, x_fty_date: e.target.value })}
                />
              </div>

              <div>
                <label className="form-label">PP Sample Status</label>
                <select 
                  className="form-input"
                  value={editingItem.pp_sample_status || 'PENDING'}
                  onChange={(e) => setEditingItem({ ...editingItem, pp_sample_status: e.target.value })}
                >
                  <option value="PENDING">PENDING (Menunggu)</option>
                  <option value="SUBMITTED">SUBMITTED (Dikirim)</option>
                  <option value="APPROVED">APPROVED (Lolos / Disetujui)</option>
                  <option value="REVISE">REVISE (Perlu Revisi)</option>
                </select>
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Tag size={13} color="var(--accent-cyan)" />
                  <span>Remarks (Note Follow Up)</span>
                </label>
                <textarea 
                  className="form-input"
                  rows={2}
                  value={editingItem.remarks || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, remarks: e.target.value })}
                  placeholder="Catatan berkala follow up pra-produksi (contoh: 1st FIT dikirim via DHL, BBR approved, dsb)..."
                />
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Catatan Tambahan (Internal Notes)</label>
                <input 
                  type="text"
                  className="form-input"
                  value={editingItem.notes || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, notes: e.target.value })}
                  placeholder="Catatan fabrikasi / lab-dip..."
                />
              </div>
            </div>

            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button className="btn-secondary" onClick={() => setEditModalOpen(false)}>
                Batal
              </button>
              <button className="btn-primary" onClick={handleSaveEdit}>
                <Save size={16} />
                <span>Simpan Perubahan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TERPADU: FOLLOW UP & ENTRY FEEDBACK BUYER (POPUP MODAL) */}
      {actionModalOpen && selectedActionItem && (
        <div 
          className="modal-overlay" 
          style={{ zIndex: 1050 }}
          onClick={() => setActionModalOpen(false)}
        >
          <div 
            className="modal-card" 
            style={{ 
              maxWidth: '940px', 
              width: '95%', 
              maxHeight: '90vh', 
              display: 'flex', 
              flexDirection: 'column', 
              overflow: 'hidden' 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            
            {/* MODAL HEADER DENGAN INFO ORDER TERPILIH & LOCK INDIKATOR */}
            <div className="modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-medium)', background: 'rgba(255, 255, 255, 0.02)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ 
                    padding: '8px', 
                    borderRadius: 'var(--radius-md)', 
                    background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(99, 102, 241, 0.25))',
                    border: '1px solid rgba(56, 189, 248, 0.4)',
                    color: 'var(--accent-cyan)'
                  }}>
                    <MessageSquare size={22} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>Follow Up &amp; Tindakan Pra-Produksi</span>
                    </h3>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '3px' }}>
                      <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>{selectedActionItem.buyer}</span>
                      <span>&bull;</span>
                      <span>PO: <strong>{selectedActionItem.po_number}</strong></span>
                      <span>&bull;</span>
                      <span style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '3px', 
                        color: 'var(--accent-cyan)', 
                        background: 'rgba(56, 189, 248, 0.1)', 
                        padding: '1px 6px', 
                        borderRadius: '3px',
                        fontWeight: 700
                      }}>
                        <Lock size={11} /> Style: {selectedActionItem.style_number || '-'}
                      </span>
                      <span style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '3px', 
                        color: 'var(--accent-emerald)', 
                        background: 'rgba(16, 185, 129, 0.1)', 
                        padding: '1px 6px', 
                        borderRadius: '3px',
                        fontWeight: 700
                      }}>
                        <Lock size={11} /> Qty: {Number(selectedActionItem.order_qty).toLocaleString()} pcs
                      </span>
                      <span style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '3px', 
                        color: 'var(--accent-indigo)', 
                        background: 'rgba(99, 102, 241, 0.1)', 
                        padding: '1px 6px', 
                        borderRadius: '3px',
                        fontWeight: 700
                      }}>
                        <Lock size={11} /> X-Fty: {selectedActionItem.x_fty_date || '-'}
                      </span>
                    </div>
                  </div>
                </div>

                <button 
                  className="close-btn" 
                  onClick={() => setActionModalOpen(false)}
                  title="Tutup Modal (Esc)"
                >
                  <X size={20} />
                </button>
              </div>

              {/* TAB SELECTOR DI DALAM MODAL */}
              <div style={{ display: 'flex', gap: '6px', marginTop: '14px', borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setActionModalTab('FEEDBACK')}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: actionModalTab === 'FEEDBACK' ? 'linear-gradient(135deg, rgba(236, 72, 153, 0.25), rgba(168, 85, 247, 0.25))' : 'transparent',
                    border: actionModalTab === 'FEEDBACK' ? '1px solid rgba(236, 72, 153, 0.5)' : '1px solid transparent',
                    color: actionModalTab === 'FEEDBACK' ? '#f472b6' : 'var(--text-muted)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <MessageSquare size={14} />
                  <span>Entry Feedback Buyer</span>
                  {existingFeedbacksForSelected.length > 0 && (
                    <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: '999px', background: 'rgba(236, 72, 153, 0.3)', color: '#fff' }}>
                      {existingFeedbacksForSelected.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActionModalTab('FOLLOW_UP')}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: actionModalTab === 'FOLLOW_UP' ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.25), rgba(99, 102, 241, 0.25))' : 'transparent',
                    border: actionModalTab === 'FOLLOW_UP' ? '1px solid rgba(56, 189, 248, 0.5)' : '1px solid transparent',
                    color: actionModalTab === 'FOLLOW_UP' ? 'var(--accent-cyan)' : 'var(--text-muted)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Sliders size={14} />
                  <span>Status &amp; Follow Up Pra-Produksi</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActionModalTab('EDIT_ORDER')}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: actionModalTab === 'EDIT_ORDER' ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                    border: actionModalTab === 'EDIT_ORDER' ? '1px solid var(--border-medium)' : '1px solid transparent',
                    color: actionModalTab === 'EDIT_ORDER' ? 'var(--text-main)' : 'var(--text-muted)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Edit3 size={14} />
                  <span>Detail &amp; Edit Order (PO)</span>
                </button>
              </div>
            </div>

            {/* MODAL BODY */}
            <div className="modal-body" style={{ overflowY: 'auto', padding: '20px', flex: 1 }}>
              
              {/* TAB 1: ENTRY FEEDBACK BUYER */}
              {actionModalTab === 'FEEDBACK' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  
                  {fbSuccessMsg && (
                    <div style={{ 
                      padding: '10px 14px', 
                      borderRadius: 'var(--radius-sm)', 
                      background: 'rgba(16, 185, 129, 0.15)', 
                      border: '1px solid var(--status-safe)', 
                      color: 'var(--status-safe)',
                      fontSize: '0.84rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <CheckCircle2 size={16} />
                      <span>{fbSuccessMsg}</span>
                    </div>
                  )}

                  {/* Form Entry Feedback Buyer */}
                  <div style={{ 
                    background: 'var(--bg-secondary)', 
                    border: '1px solid var(--border-medium)', 
                    borderRadius: 'var(--radius-lg)', 
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)'
                  }}>
                    <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--accent-pink, #f472b6)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MessageSquare size={18} />
                      <span>Form Input Feedback Buyer (Komentar Hasil Fitting / Evaluasi Sample)</span>
                    </div>

                    {/* Row 1: Sample Order Terhubung & Tanggal Rilis */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.8fr) minmax(0, 1.2fr)', gap: '14px' }}>
                      <div className="form-group">
                        <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                            <Layers size={14} color="var(--primary)" /> Sample Order Terhubung: *
                          </span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                            {matchedSampleOrdersForSelected.length} sample order ditemukan untuk Style ini
                          </span>
                        </label>
                        <select 
                          className="form-select"
                          value={fbSampleId}
                          onChange={(e) => setFbSampleId(e.target.value)}
                        >
                          {matchedSampleOrdersForSelected.length > 0 ? (
                            matchedSampleOrdersForSelected.map(so => (
                              <option key={so.sample_id} value={so.sample_id}>
                                {so.sample_id} • {so.sample_type || 'FIT'} (Round {so.revision_round || 1}) - Status: {so.status}
                              </option>
                            ))
                          ) : (
                            <option value="AUTO_NEW_1ST_FIT">
                              [Otomatis] Hubungkan &amp; Buat Sample Order untuk Style {selectedActionItem.style_number} (1st FIT)
                            </option>
                          )}
                          {sampleOrders
                            .filter(s => !matchedSampleOrdersForSelected.some(m => m.sample_id === s.sample_id))
                            .slice(0, 5)
                            .map(so => (
                              <option key={so.sample_id} value={so.sample_id}>
                                [Lainnya] {so.sample_id} - {so.style} ({so.buyer_name})
                              </option>
                            ))
                          }
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                          <Calendar size={14} color="var(--accent-cyan)" /> Tanggal Rilis Komentar Buyer: *
                        </label>
                        <input 
                          type="date"
                          className="form-control"
                          value={fbDate}
                          onChange={(e) => setFbDate(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Row 2: Reviewer, Keputusan Evaluasi, & Kategori Masalah */}
                    <div style={{ display: 'grid', gridTemplateColumns: fbDecision !== 'APPROVED' ? 'repeat(3, minmax(0, 1fr))' : 'repeat(2, minmax(0, 1fr))', gap: '14px' }}>
                      <div className="form-group">
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                          <User size={14} color="var(--accent-purple)" /> Nama Reviewer / Technical Buyer:
                        </label>
                        <input 
                          type="text"
                          className="form-control"
                          value={fbReviewer}
                          onChange={(e) => setFbReviewer(e.target.value)}
                          placeholder="contoh: John Doe - Tech Designer"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                          <CheckCircle2 size={14} color="var(--accent-emerald)" /> Keputusan Evaluasi Buyer (Decision): *
                        </label>
                        <select 
                          className="form-select"
                          value={fbDecision}
                          onChange={(e) => {
                            setFbDecision(e.target.value);
                            if (e.target.value === 'REVISE' || e.target.value === 'REJECTED') {
                              setFbRequiresResample(true);
                            }
                          }}
                          style={{
                            fontWeight: 700,
                            color: fbDecision === 'APPROVED' ? 'var(--status-safe)' :
                                   fbDecision === 'REVISE' ? 'var(--status-warning)' :
                                   fbDecision === 'REJECTED' ? 'var(--status-danger)' : 'var(--text-main)'
                          }}
                        >
                          <option value="APPROVED">✓ APPROVED (Disetujui / Lolos)</option>
                          <option value="REVISE">⚠ REVISE (Perlu Revisi Sample)</option>
                          <option value="REJECTED">✕ REJECTED (Ditolak)</option>
                          <option value="PENDING">⏳ PENDING (Dalam Evaluasi)</option>
                        </select>
                      </div>

                      {fbDecision !== 'APPROVED' && (
                        <div className="form-group">
                          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                            <AlertTriangle size={14} color="var(--status-warning)" /> Kategori Masalah / Revisi:
                          </label>
                          <select 
                            className="form-select"
                            value={fbRejectionCat}
                            onChange={(e) => setFbRejectionCat(e.target.value)}
                          >
                            <option value="FIT_MEASUREMENT">Fit / Measurement (Deviasi Ukuran)</option>
                            <option value="FABRIC_WASH">Fabric / Wash (Warna &amp; Tekstur Bahan)</option>
                            <option value="WORKMANSHIP">Workmanship (Konstruksi &amp; Kerapian Jahitan)</option>
                            <option value="TRIMS_ACCESSORIES">Trims &amp; Accessories (Label/Kancing/Resleting)</option>
                            <option value="OTHER">Lainnya / General Changes</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Row 3: Komentar Buyer */}
                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                        <MessageSquare size={14} color="var(--accent-pink)" /> Poin-poin Komentar &amp; Catatan Buyer: *
                      </label>
                      <textarea 
                        className="form-control"
                        rows={3}
                        value={fbComments}
                        onChange={(e) => setFbComments(e.target.value)}
                        placeholder="Masukkan catatan fitting, deviasi ukuran spesifik, atau instruksi revisi dari buyer..."
                      />
                    </div>

                    {/* Row 4: Toggle Resample & Saran Tipe Sample (Styled container like NewSampleModal) */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '12px 16px', background: 'var(--bg-input)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-md)', flexWrap: 'wrap' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-main)', userSelect: 'none' }}>
                        <input 
                          type="checkbox"
                          checked={fbRequiresResample}
                          onChange={(e) => setFbRequiresResample(e.target.checked)}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--primary)', cursor: 'pointer' }}
                        />
                        <span><strong>Perlu Pembuatan Ulang (Resample)?</strong></span>
                      </label>

                      {fbRequiresResample && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '260px' }}>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Tipe Sampel Berikutnya:</span>
                          <select 
                            className="form-select"
                            value={fbNextSampleType}
                            onChange={(e) => setFbNextSampleType(e.target.value)}
                            style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                          >
                            <option value="2ND_FIT">2ND_FIT (Revisi Fit ke-2)</option>
                            <option value="3RD_FIT">3RD_FIT (Revisi Fit ke-3)</option>
                            <option value="PPS">PPS (Pre-Production Sample)</option>
                            <option value="GMT">GMT (Garment Sample)</option>
                            <option value="TOP">TOP (Top of Production)</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Row 5: Catatan Tambahan (Remarks) */}
                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                        <Tag size={14} color="var(--accent-cyan)" /> Catatan Tambahan (Remarks):
                      </label>
                      <input 
                        type="text"
                        className="form-control"
                        value={fbRemarks}
                        onChange={(e) => setFbRemarks(e.target.value)}
                        placeholder="contoh: Komentar diterima via email tgl 12 Okt, resample dipotong tgl 14 Okt"
                      />
                    </div>

                    {/* Tombol Simpan Feedback */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: 4 }}>
                      <button 
                        className="btn-primary"
                        onClick={handleSaveFeedbackFromModal}
                        disabled={fbSaving}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px', fontWeight: 700 }}
                      >
                        <Save size={16} />
                        <span>{fbSaving ? 'Menyimpan...' : 'Simpan Feedback Buyer ke Database'}</span>
                      </button>
                    </div>
                  </div>

                  {/* RIWAYAT FEEDBACK BUYER YANG SUDAH TERCATAT UNTUK STYLE INI */}
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <History size={15} color="var(--accent-cyan)" />
                      <span>Riwayat Feedback Buyer untuk Style: <code>{selectedActionItem.style_number}</code> ({existingFeedbacksForSelected.length})</span>
                    </div>

                    {existingFeedbacksForSelected.length === 0 ? (
                      <div style={{ padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--border-subtle)', textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                        Belum ada riwayat feedback buyer yang tersimpan untuk style ini.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {existingFeedbacksForSelected.map((fb, idx) => (
                          <div 
                            key={fb.feedback_id || idx}
                            style={{ 
                              background: 'rgba(255, 255, 255, 0.025)', 
                              border: '1px solid var(--border-subtle)', 
                              borderRadius: 'var(--radius-sm)', 
                              padding: '10px 14px' 
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                                  {fb.feedback_date || fb.comment_released_date || '-'}
                                </span>
                                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                  by <strong>{fb.reviewer_name || 'Buyer'}</strong>
                                </span>
                              </div>
                              <span style={{ 
                                fontSize: '0.7rem', 
                                fontWeight: 800, 
                                padding: '2px 8px', 
                                borderRadius: '4px',
                                background: fb.decision === 'APPROVED' ? 'rgba(16, 185, 129, 0.2)' :
                                            fb.decision === 'REVISE' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                                color: fb.decision === 'APPROVED' ? 'var(--status-safe)' :
                                       fb.decision === 'REVISE' ? 'var(--status-warning)' : 'var(--status-danger)'
                              }}>
                                {fb.decision}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-main)', lineHeight: 1.4 }}>
                              {fb.buyer_comments || fb.comments}
                            </div>
                            {fb.requires_resample ? (
                              <div style={{ fontSize: '0.72rem', color: 'var(--status-warning)', marginTop: '4px' }}>
                                ↻ Butuh Resample: {fb.next_suggested_sample_type || 'Next Round'}
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: STATUS & CATATAN FOLLOW UP PRA-PRODUKSI */}
              {actionModalTab === 'FOLLOW_UP' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {fuSuccessMsg && (
                    <div style={{ 
                      padding: '10px 14px', 
                      borderRadius: 'var(--radius-sm)', 
                      background: 'rgba(16, 185, 129, 0.15)', 
                      border: '1px solid var(--status-safe)', 
                      color: 'var(--status-safe)',
                      fontSize: '0.84rem'
                    }}>
                      {fuSuccessMsg}
                    </div>
                  )}

                  <div style={{ 
                    background: 'var(--bg-secondary)', 
                    border: '1px solid var(--border-medium)', 
                    borderRadius: 'var(--radius-lg)', 
                    padding: '20px', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '16px',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)'
                  }}>
                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                        <CheckCircle2 size={14} color="var(--primary)" />
                        <span>PP Sample Status: *</span>
                      </label>
                      <select 
                        className="form-select"
                        value={fuPpStatus}
                        onChange={(e) => setFuPpStatus(e.target.value)}
                      >
                        <option value="PENDING">PENDING (Menunggu / Dalam Proses)</option>
                        <option value="SUBMITTED">SUBMITTED (Sample Telah Dikirim ke Buyer)</option>
                        <option value="APPROVED">APPROVED (Disetujui / Lolos Pra-Produksi)</option>
                        <option value="REVISE">REVISE (Perlu Revisi Sampel)</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                        <Tag size={14} color="var(--accent-cyan)" />
                        <span>Remarks (Catatan Follow Up Pra-Produksi):</span>
                      </label>
                      <textarea 
                        className="form-control"
                        rows={3}
                        value={fuRemarks}
                        onChange={(e) => setFuRemarks(e.target.value)}
                        placeholder="Contoh: 1st FIT dikirim via kurir DHL tgl 28 Feb, BBR approval ditunggu..."
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                        <FileText size={14} color="var(--accent-purple)" />
                        <span>Internal Notes (Catatan Internal Tim Sample Room):</span>
                      </label>
                      <input 
                        type="text"
                        className="form-control"
                        value={fuNotes}
                        onChange={(e) => setFuNotes(e.target.value)}
                        placeholder="Catatan fabrikasi, lab dip, atau instruksi tim produksi..."
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: 4 }}>
                      <button 
                        className="btn-primary"
                        onClick={handleSaveFollowUpFromModal}
                        disabled={fuSaving}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px', fontWeight: 700 }}
                      >
                        <Save size={16} />
                        <span>{fuSaving ? 'Menyimpan...' : 'Simpan Status & Follow Up'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: DETAIL & EDIT DATA ORDER (PO) DENGAN INDIKATOR LOCK */}
              {actionModalTab === 'EDIT_ORDER' && editOrderData && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  
                  {/* Banner Indikator Lock */}
                  <div style={{ 
                    padding: '12px 16px', 
                    borderRadius: 'var(--radius-md)', 
                    background: 'rgba(56, 189, 248, 0.08)', 
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                    fontSize: '0.8rem',
                    color: 'var(--text-main)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                  }}>
                    <Lock size={18} color="var(--accent-cyan)" />
                    <div>
                      <strong>Field Kunci Sinkronisasi Excel (Locked):</strong> Style Number, Order Qty, dan X-Fty Date digunakan oleh sistem untuk mendeteksi pembaruan data saat file Excel di-upload.
                    </div>
                  </div>

                  <div style={{ 
                    background: 'var(--bg-secondary)', 
                    border: '1px solid var(--border-medium)', 
                    borderRadius: 'var(--radius-lg)', 
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)'
                  }}>
                    {/* Row 1: Buyer, Division, Season */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '14px' }}>
                      <div className="form-group">
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                          <Building2 size={14} color="var(--primary)" />
                          <span>1. Buyer: *</span>
                        </label>
                        <input 
                          type="text"
                          className="form-control"
                          value={editOrderData.buyer || ''}
                          onChange={(e) => setEditOrderData({ ...editOrderData, buyer: e.target.value })}
                          placeholder="Nama Buyer"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ fontWeight: 700 }}>2. Division:</label>
                        <input 
                          type="text"
                          className="form-control"
                          value={editOrderData.division || ''}
                          onChange={(e) => setEditOrderData({ ...editOrderData, division: e.target.value })}
                          placeholder="Divisi"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ fontWeight: 700 }}>3. Season:</label>
                        <input 
                          type="text"
                          className="form-control"
                          value={editOrderData.season || ''}
                          onChange={(e) => setEditOrderData({ ...editOrderData, season: e.target.value })}
                          placeholder="Season"
                        />
                      </div>
                    </div>

                    {/* Row 2: Style Number (Lock), Product, PO Number */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '14px' }}>
                      <div className="form-group">
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                          <Lock size={13} color="var(--accent-cyan)" />
                          <span style={{ color: 'var(--accent-cyan)' }}>4. Style Number (Lock Key):</span>
                        </label>
                        <input 
                          type="text"
                          className="form-control"
                          value={editOrderData.style_number || ''}
                          onChange={(e) => setEditOrderData({ ...editOrderData, style_number: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                          <Shirt size={14} color="var(--accent-purple)" />
                          <span>5. Product:</span>
                        </label>
                        <input 
                          type="text"
                          className="form-control"
                          value={editOrderData.product || ''}
                          onChange={(e) => setEditOrderData({ ...editOrderData, product: e.target.value })}
                          placeholder="Jenis Produk"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                          <Package size={14} color="var(--accent-amber)" />
                          <span>6. PO Number: *</span>
                        </label>
                        <input 
                          type="text"
                          className="form-control"
                          value={editOrderData.po_number || ''}
                          onChange={(e) => setEditOrderData({ ...editOrderData, po_number: e.target.value })}
                          placeholder="Nomor PO"
                        />
                      </div>
                    </div>

                    {/* Row 3: Descriptions */}
                    <div className="form-group">
                      <label className="form-label" style={{ fontWeight: 700 }}>7. Descriptions: *</label>
                      <textarea 
                        className="form-control"
                        rows={2}
                        value={editOrderData.description || ''}
                        onChange={(e) => setEditOrderData({ ...editOrderData, description: e.target.value })}
                        placeholder="Deskripsi garmen..."
                      />
                    </div>

                    {/* Row 4: Wash Type, Order Qty (Lock), X-Fty Date (Lock) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '14px' }}>
                      <div className="form-group">
                        <label className="form-label" style={{ fontWeight: 700 }}>8. Wash Type:</label>
                        <input 
                          type="text"
                          className="form-control"
                          value={editOrderData.wash_type || ''}
                          onChange={(e) => setEditOrderData({ ...editOrderData, wash_type: e.target.value })}
                          placeholder="Tipe Pencucian"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                          <Lock size={13} color="var(--accent-emerald)" />
                          <span style={{ color: 'var(--accent-emerald)' }}>9. Order Qty (Lock Key):</span>
                        </label>
                        <input 
                          type="number"
                          className="form-control"
                          value={editOrderData.order_qty || 0}
                          onChange={(e) => setEditOrderData({ ...editOrderData, order_qty: parseInt(e.target.value, 10) || 0 })}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                          <Lock size={13} color="var(--accent-indigo)" />
                          <span style={{ color: 'var(--accent-indigo)' }}>10. X-Fty Date (Lock Key):</span>
                        </label>
                        <input 
                          type="date"
                          className="form-control"
                          value={editOrderData.x_fty_date || ''}
                          onChange={(e) => setEditOrderData({ ...editOrderData, x_fty_date: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: 4 }}>
                      <button 
                        className="btn-primary"
                        onClick={handleSaveEditOrderFromModal}
                        disabled={eoSaving}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px', fontWeight: 700 }}
                      >
                        <Save size={16} />
                        <span>{eoSaving ? 'Menyimpan...' : 'Simpan Perubahan Order'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div className="modal-footer" style={{ padding: '12px 20px', borderTop: '1px solid var(--border-medium)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255, 255, 255, 0.02)' }}>
              <button 
                className="btn-secondary"
                onClick={() => setActionModalOpen(false)}
              >
                Tutup
              </button>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-dim)' }}>
                Perubahan tersimpan langsung ke database MySQL.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
