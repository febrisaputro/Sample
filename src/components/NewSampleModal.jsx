import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { 
  X, 
  Plus, 
  Calendar, 
  Scissors, 
  Layers, 
  AlertCircle,
  FilePlus,
  Check,
  Building2,
  Tag,
  Ruler,
  Shirt,
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  Trash2,
  Search,
  Filter,
  RefreshCw,
  Database,
  ArrowRight,
  Eye,
  Info
} from 'lucide-react';
import {
  formatDateKey,
  enrichNewSampleWithAutoPlan,
  enrichBulkSamplesWithAutoPlan
} from '../utils/workingDays';

export default function NewSampleModal({ 
  isOpen, 
  initialTab = 'MANUAL',
  onClose, 
  buyers = [], 
  sampleTypes = [], 
  sizes = [],
  productItems = [],
  sampleOrders = [],
  operators = [],
  holidays = [],
  onAddSample,
  onAddBulkSamples,
  dbStatus = { online: true, dbConnected: true },
  onOpenMasterData
}) {
  // Tab Mode: 'MANUAL' (Formulir Single Order) or 'EXCEL' (Upload Berkas Excel)
  const [activeTab, setActiveTab] = useState(initialTab || 'MANUAL');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab || 'MANUAL');
    }
  }, [isOpen, initialTab]);

  // ---------------- MANUAL FORM STATES ----------------
  const [buyerId, setBuyerId] = useState(buyers[0]?.id || '');
  const [sampleType, setSampleType] = useState(sampleTypes[0]?.type_code || '');
  const [productItem, setProductItem] = useState(productItems[0]?.item_code || '');
  const [style, setStyle] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState(sizes[0]?.size_name || '');
  const [qty, setQty] = useState(2);
  const [priority, setPriority] = useState(2);
  const [hasPrintEmbro, setHasPrintEmbro] = useState(false);
  const [hasWashing, setHasWashing] = useState(false);
  const [hasBounding, setHasBounding] = useState(false);
  const [requiredDueDate, setRequiredDueDate] = useState('');
  const [isBulkProcess, setIsBulkProcess] = useState(false);
  const [pcdDate, setPcdDate] = useState('');
  const [leadTimeDays, setLeadTimeDays] = useState(10);

  // ---------------- EXCEL UPLOAD STATES ----------------
  const [excelFile, setExcelFile] = useState(null);
  const [excelStats, setExcelStats] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [tablePreviewTab, setTablePreviewTab] = useState('ALL'); // 'ALL' | 'HEADER' | 'DETAIL'
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sampleTypeFilter, setSampleTypeFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const pageSize = 15;
  const fileInputRef = useRef(null);

  // Sync default selection when buyers, sampleTypes, sizes, or productItems change
  useEffect(() => {
    if (buyers.length > 0 && (!buyerId || !buyers.some(b => b.id === buyerId))) {
      setBuyerId(buyers[0].id);
    }
  }, [buyers]);

  useEffect(() => {
    if (sampleTypes.length > 0 && (!sampleType || !sampleTypes.some(st => st.type_code === sampleType))) {
      setSampleType(sampleTypes[0].type_code);
    }
  }, [sampleTypes]);

  useEffect(() => {
    if (sizes.length > 0 && (!size || !sizes.some(s => s.size_name === size))) {
      const defaultM = sizes.find(s => s.size_name === 'M');
      setSize(defaultM ? defaultM.size_name : sizes[0].size_name);
    }
  }, [sizes]);

  useEffect(() => {
    if (productItems.length > 0 && (!productItem || !productItems.some(p => p.item_code === productItem))) {
      setProductItem(productItems[0].item_code);
    }
  }, [productItems]);

  const resetForm = () => {
    setStyle('');
    setModel('');
    setColor('');
    setQty(1);
    setPriority(2);
    setHasPrintEmbro(false);
    setHasWashing(false);
    setHasBounding(false);
    setRequiredDueDate('');
    setIsBulkProcess(false);
    setPcdDate('');
    setLeadTimeDays(10);
    if (buyers.length > 0) setBuyerId(buyers[0].id);
    if (sampleTypes.length > 0) setSampleType(sampleTypes[0].type_code);
    if (sizes.length > 0) {
      const defaultM = sizes.find(s => s.size_name === 'M');
      setSize(defaultM ? defaultM.size_name : sizes[0].size_name);
    }
    if (productItems.length > 0) {
      setProductItem(productItems[0].item_code);
    } else {
      setProductItem('');
    }
  };

  const resetExcelState = () => {
    setExcelFile(null);
    setExcelStats(null);
    setParsedRows([]);
    setTablePreviewTab('ALL');
    setIsProcessingFile(false);
    setIsSaving(false);
    setSaveSuccessMsg(null);
    setErrorMsg('');
    setSearchFilter('');
    setStatusFilter('ALL');
    setSampleTypeFilter('ALL');
    setCurrentPage(1);
    setReplaceExisting(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    resetForm();
    resetExcelState();
    onClose();
  };

  // ---------------- DATE & VALUE PARSERS ----------------
  const parseExcelDate = (val) => {
    if (!val && val !== 0) return null;
    if (val instanceof Date) {
      if (isNaN(val.getTime())) return null;
      return val.toISOString().split('T')[0];
    }
    if (typeof val === 'number') {
      const excelEpoch = new Date(Date.UTC(1899, 11, 30));
      const d = new Date(excelEpoch.getTime() + val * 86400 * 1000);
      if (!isNaN(d.getTime())) {
        return d.toISOString().split('T')[0];
      }
      return null;
    }
    const str = String(val).trim();
    if (!str) return null;

    const sLower = str.toLowerCase();
    // Non-dates: 'n', 'no', 'none', 'na', 'n/a', '-', 'null', 'undefined', 'tidak', 'nihil', 'kosong'
    if (['n', 'no', 'none', 'na', 'n/a', '-', 'null', 'undefined', 'tidak', 'nihil', 'kosong'].includes(sLower)) {
      return null;
    }

    // DD/MM/YYYY or DD-MM-YYYY
    const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (dmyMatch) {
      const day = dmyMatch[1].padStart(2, '0');
      const month = dmyMatch[2].padStart(2, '0');
      const year = dmyMatch[3];
      return `${year}-${month}-${day}`;
    }

    // YYYY/MM/DD or YYYY-MM-DD
    const ymdMatch = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
    if (ymdMatch) {
      const year = ymdMatch[1];
      const month = ymdMatch[2].padStart(2, '0');
      const day = ymdMatch[3].padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    // DD-MMM-YY or DD-MMM-YYYY (e.g. 09-Sep-26, 18-Sep-2026, 09-Sep-26)
    const monthMap = { 
      jan: '01', feb: '02', mar: '03', apr: '04', mei: '05', may: '05', 
      jun: '06', jul: '07', agu: '08', aug: '08', sep: '09', okt: '10', 
      oct: '10', nop: '11', nov: '11', des: '12', dec: '12' 
    };
    const dMmmYMatch = str.match(/^(\d{1,2})[\/\-\s]([A-Za-z]{3,})[\/\-\s](\d{2,4})$/);
    if (dMmmYMatch) {
      const day = dMmmYMatch[1].padStart(2, '0');
      const mStr = dMmmYMatch[2].slice(0, 3).toLowerCase();
      const month = monthMap[mStr] || '01';
      let year = dMmmYMatch[3];
      if (year.length === 2) year = '20' + year;
      return `${year}-${month}-${day}`;
    }

    // DD-MMM (e.g. 09-Sep, 18-Sep) -> default to current year
    const dMmmMatch = str.match(/^(\d{1,2})[\/\-\s]([A-Za-z]{3,})$/);
    if (dMmmMatch) {
      const day = dMmmMatch[1].padStart(2, '0');
      const mStr = dMmmMatch[2].slice(0, 3).toLowerCase();
      const month = monthMap[mStr] || '01';
      const year = new Date().getFullYear();
      return `${year}-${month}-${day}`;
    }

    const d = new Date(str);
    if (!isNaN(d.getTime()) && str.length >= 8) {
      return d.toISOString().split('T')[0];
    }
    return null;
  };

  const normalizeStatus = (val) => {
    if (!val && val !== 0) return 'DRAFT';
    const s = String(val).trim();
    if (!s || s === '-' || s.toLowerCase() === 'null') return 'DRAFT';
    return s.toUpperCase();
  };

  const STANDARD_PIPELINE_STAGES = new Set([
    'DRAFT',
    'CUTTING',
    'PRINT_EMBRO',
    'PRINT EMBRO',
    'SEWING',
    'WASHING',
    'QC',
    'COMPLETED',
    'ON_HOLD',
    'CANCELLED',
    'HOLD',
    'CANCEL'
  ]);

  const normalizeSampleType = (rawType, rawStatusFallback = '') => {
    const cleanInput = String(rawType ?? '').trim();
    const isNullish = !cleanInput || ['-', 'null', 'n/a', 'na', 'none'].includes(cleanInput.toLowerCase());
    let candidate = cleanInput;

    if (isNullish) {
      const statusText = String(rawStatusFallback ?? '').trim();
      const upperStatus = statusText.toUpperCase().replace(/\s+/g, '_');
      if (
        statusText &&
        !['-', 'null', 'n/a', 'na', 'none'].includes(statusText.toLowerCase()) &&
        !STANDARD_PIPELINE_STAGES.has(upperStatus) &&
        !STANDARD_PIPELINE_STAGES.has(statusText.toUpperCase())
      ) {
        candidate = statusText;
      } else {
        return sampleTypes[0]?.type_code || '1ST_FIT';
      }
    }

    const compactKey = candidate.toLowerCase().replace(/[^a-z0-9]/g, '');
    const matched = sampleTypes.find(st => {
      const codeKey = String(st.type_code || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const nameKey = String(st.type_name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      return codeKey === compactKey || nameKey === compactKey;
    });
    if (matched?.type_code) return matched.type_code;

    return candidate.replace(/\s+/g, '_').toUpperCase().slice(0, 50);
  };

  const normalizePriorityLevel = (val) => {
    if (val === undefined || val === null || val === '') return 2;
    const s = String(val).trim().toUpperCase();
    if (!s || s === '-' || s === 'NULL') return 2;
    if (['1', 'P1', 'HIGH', 'URGENT', 'TINGGI', 'CRITICAL'].includes(s)) return 1;
    if (['3', 'P3', 'LOW', 'RENDAH'].includes(s)) return 3;
    const num = parseInt(s.replace(/[^0-9]/g, ''), 10);
    if (num === 1 || num === 2 || num === 3) return num;
    return 2;
  };

  const normalizeBool = (val) => {
    if (!val && val !== 0) return false;
    if (typeof val === 'boolean') return val;
    const s = String(val).trim().toLowerCase();
    // Explicit negatives: 'n', 'no', 'tidak', 'false', '0', 'none', 'na', 'n/a', '-', 'f'
    if (['n', 'no', 'tidak', 'false', '0', 'none', 'na', 'n/a', '-', 'f'].includes(s)) {
      return false;
    }
    return ['yes', 'y', 'true', '1', 'ada', 'siap', 'ok', 'ready', 'ya'].includes(s);
  };

  const normalizeTrimStatus = (val) => {
    if (!val) return 'NOT_RECEIVED';
    const s = String(val).trim().toLowerCase();
    if (s.includes('partial') || s.includes('sebagian')) return 'PARTIAL';
    if (['received', 'yes', 'y', 'ok', 'ready', 'lengkap', 'terima', '1'].some(k => s.includes(k))) return 'RECEIVED';
    return 'NOT_RECEIVED';
  };

  // Helper function to resolve cell value matching any of the 31 headers
  const getCellValue = (row, headerKey) => {
    if (row[headerKey] !== undefined && row[headerKey] !== null) return row[headerKey];
    const cleanTarget = headerKey.toLowerCase().replace(/[^a-z0-9]/g, '');
    const found = Object.keys(row).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanTarget);
    return found !== undefined ? row[found] : '';
  };

  // ---------------- PROCESS EXCEL FILE ----------------
  const handleFileProcess = (file) => {
    if (!file) return;
    setErrorMsg('');
    setSaveSuccessMsg(null);
    setIsProcessingFile(true);

    setTimeout(() => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const buffer = e.target.result;
          const workbook = XLSX.read(buffer, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const rawJson = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

          if (!rawJson || rawJson.length === 0) {
            setIsProcessingFile(false);
            setErrorMsg('Berkas Excel kosong atau tidak memiliki baris data.');
            return;
          }

          const currentYear = new Date().getFullYear();
          const todayIso = formatDateKey(new Date());
          const baseBatchTs = Date.now();
          const batchSuffix = baseBatchTs.toString().slice(-4);

          const mappedRows = rawJson.map((row, idx) => {
            const buyerRaw = String(getCellValue(row, 'BUYER') || '').trim();
            const buyerName = buyerRaw || 'General Buyer';
            const matchedBuyer = buyers.find(b => 
              (b.name && b.name.toLowerCase() === buyerName.toLowerCase()) ||
              (b.brand_code && b.brand_code.toLowerCase() === buyerName.toLowerCase())
            );
            const buyerId = matchedBuyer ? matchedBuyer.id : `BUY-${buyerName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()}`;

            const style = String(getCellValue(row, 'STYLE') || '').trim();
            const model = String(getCellValue(row, 'MODEL') || '').trim() || style || `MODEL-${idx + 1}`;
            const season = String(getCellValue(row, 'SEASON') || '').trim();
            const size = String(getCellValue(row, 'SIZE') || '').trim() || 'M';
            const color = String(getCellValue(row, 'COLOUR') || getCellValue(row, 'COLOR') || '').trim() || 'STANDARD';
            
            const rawQty = getCellValue(row, 'QTY');
            const qty = Math.max(1, parseInt(String(rawQty).replace(/[^0-9]/g, ''), 10) || 1);
            
            // Type Sample (FIT, PPS, GMT, MA, dll.), Product Item, Priority & Status Sample (Stage produksi)
            const rawStatus = getCellValue(row, 'Status') || getCellValue(row, 'STATUS') || getCellValue(row, 'STATUS SAMPLE') || getCellValue(row, 'Sample Status');
            const status = normalizeStatus(rawStatus);
            const rawSampleType =
              getCellValue(row, 'SAMPLE_TYPE') ||
              getCellValue(row, 'SAMPLE TYPE') ||
              getCellValue(row, 'TYPE SAMPLE') ||
              getCellValue(row, 'JENIS SAMPLE') ||
              getCellValue(row, 'TIPE SAMPLE') ||
              getCellValue(row, 'TYPE');
            const sampleTypeVal = normalizeSampleType(rawSampleType, rawStatus);
            const rawProductItem = String(
              getCellValue(row, 'PRODUCT_ITEM') ||
              getCellValue(row, 'PRODUCT ITEM') ||
              getCellValue(row, 'GARMENT ITEM') ||
              getCellValue(row, 'ITEM') ||
              ''
            ).trim().toUpperCase().replace(/\s+/g, '_').slice(0, 100);
            const productItemVal = rawProductItem || 'PANT';
            const rawPriority =
              getCellValue(row, 'MD_PRIORITY_LEVEL') ||
              getCellValue(row, 'MD PRIORITY LEVEL') ||
              getCellValue(row, 'MD PRIORITY') ||
              getCellValue(row, 'PRIORITY') ||
              getCellValue(row, 'PRIORITAS');
            const priorityVal = normalizePriorityLevel(rawPriority);
            const xFtyDate = parseExcelDate(getCellValue(row, 'X-FTY'));
            const pcdDateVal = parseExcelDate(getCellValue(row, 'PCD DATE') || getCellValue(row, 'PCD'));
            const pldDate = parseExcelDate(getCellValue(row, 'PLD'));
            const receivedSr = parseExcelDate(getCellValue(row, 'RECEIVED SR')) || todayIso;
            const actualComplete = parseExcelDate(getCellValue(row, 'ACTUAL COMPLETE'));

            // Material gates
            const rawFabric = getCellValue(row, 'RM FABRIC');
            const fabricDate = parseExcelDate(rawFabric);
            const isFabricReceived = normalizeBool(rawFabric) || Boolean(fabricDate);
            const receivedFabric = fabricDate || (isFabricReceived ? (parseExcelDate(rawFabric) || receivedSr) : null);

            const rawTrim = getCellValue(row, 'RM TRIM');
            const trimDate = parseExcelDate(rawTrim);
            const trimStatus = trimDate ? 'RECEIVED' : normalizeTrimStatus(rawTrim);
            const receivedTrim = trimDate || (trimStatus === 'RECEIVED' ? receivedSr : null);

            // Embellishment & Wash (N dibaca NO)
            const rawPrintEmbro = getCellValue(row, 'PRINT/ EMBRO');
            const printSent = parseExcelDate(getCellValue(row, 'PRINT SENT'));
            const printRcvd = parseExcelDate(getCellValue(row, 'PRINT RCVD'));
            const embroSent = parseExcelDate(getCellValue(row, 'EMBRO SENT'));
            const embroRcvd = parseExcelDate(getCellValue(row, 'EMBRO RCVD'));

            const isPrintEmbroNo = ['n', 'no', 'tidak', 'false', '0', 'none', 'na', 'n/a', '-'].includes(String(rawPrintEmbro).trim().toLowerCase());
            const hasPrintEmbro = !isPrintEmbroNo && (
              normalizeBool(rawPrintEmbro) || 
              Boolean(printSent) || 
              Boolean(embroSent)
            );

            const rawWash = getCellValue(row, 'WASH');
            const isWashNo = ['n', 'no', 'tidak', 'false', '0', 'none', 'na', 'n/a', '-'].includes(String(rawWash).trim().toLowerCase());
            const hasWashing = !isWashNo && normalizeBool(rawWash);

            const rawBounding = getCellValue(row, 'BOUNDING') || getCellValue(row, 'BONDING');
            const isBoundingNo = ['n', 'no', 'tidak', 'false', '0', 'none', 'na', 'n/a', '-'].includes(String(rawBounding).trim().toLowerCase());
            const hasBounding = !isBoundingNo && normalizeBool(rawBounding);

            // Production Actual Dates Only (seluruh Tanggal Plan dihitung otomatis oleh formula leadtime sistem)
            const patternActual = parseExcelDate(getCellValue(row, 'Pattern Actual'));
            const cutActual = parseExcelDate(getCellValue(row, 'Cut-load Actual'));
            const sewActualStart = parseExcelDate(getCellValue(row, 'Sewing Actual Start'));
            const sewActualFinish = parseExcelDate(getCellValue(row, 'Sewing Actual Finish'));
            const washQcActual = parseExcelDate(getCellValue(row, 'Wash-QC Actual'));
            const sendingActual = parseExcelDate(getCellValue(row, 'Sending Actual'));
            const revisedTargetDate = parseExcelDate(getCellValue(row, 'Revised Target Date'));
            const settingStartPlan = parseExcelDate(getCellValue(row, 'Setting Start')) || sewActualStart || null;
            const operatorRaw = String(getCellValue(row, 'Operator') || '').trim();
            const operatorNamesList = operatorRaw
              ? operatorRaw
                  .split(/[,;/&]+/)
                  .map(s => s.trim())
                  .filter(s => s && !['-', 'none', 'na', 'n/a', 'null'].includes(s.toLowerCase()))
              : [];
            const operator = operatorNamesList.join(', ');
            const operatorAssignmentsList = operatorNamesList.map(name => {
              const matchedOp = operators.find(o => o.name && o.name.toLowerCase() === name.toLowerCase());
              return {
                operator_id: matchedOp?.operator_id || matchedOp?.id || null,
                name: matchedOp?.name || name,
                operator_name: matchedOp?.name || name
              };
            });
            const assignedOpCount = operatorAssignmentsList.length;

            const uniqueSampleId = `SMP-${currentYear}-${batchSuffix}-${idx + 1}`;
            const currentTimestamp = new Date(baseBatchTs + idx).toISOString();

            // ---------------- TABLE A: SAMPLE ORDER ----------------
            const sampleOrderData = {
              sample_id: uniqueSampleId,
              buyer: buyerName,
              buyer_id: buyerId,
              received_sr_date: receivedSr,
              season: season || null,
              style: style || `STYLE-${idx + 1}`,
              model,
              size,
              status_sample: status,
              sample_type: sampleTypeVal,
              product_item: productItemVal,
              md_priority_level: priorityVal,
              color,
              qty,
              print_embro: hasPrintEmbro,
              washing: hasWashing,
              bounding: hasBounding,
              created_at: currentTimestamp,
              created_by: 'upload'
            };

            // ------------ TABLE B: SAMPLE ORDER DETAILS (20 FIELD) ------------
            const sampleOrderDetailData = {
              sample_id: uniqueSampleId, // 1. Sample ID Parent (connect to sample_id in Table A)
              date_fabric_received: receivedFabric, // 2. Date Fabric Received
              date_trims_received: receivedTrim, // 3. Date Trims Received
              date_embro_print_send: printSent || embroSent || null, // 4. Date Embro/Print send
              date_embro_print_received: printRcvd || embroRcvd || null, // 5. Date Embro/Print received
              date_washing_send: washQcActual || null, // 6. Date Washing send
              date_washing_received: washQcActual || null, // 7. Date Washing received
              date_bounding_send: null, // 8. Date Bounding send
              date_bounding_received: null, // 9. Date Bounding received
              plan_pattern_ready: null, // 10. Plan Pattern Ready (auto formula)
              date_actual_pattern_ready: patternActual, // 11. Date Actual Pattern ready
              plan_cutting: null, // 12. Plan Cutting (auto formula)
              date_actual_cutting: cutActual, // 13. Date Actual Cutting
              plan_sewing_start: null, // 14. Plan Sewing start (auto formula)
              actual_sewing_start: sewActualStart, // 15. Actual Sewing start
              plan_sewing_finish: null, // 16. Plan Sewing Finish (auto formula)
              actual_sewing_finish: sewActualFinish, // 17. Actual Sewing finish
              actual_submit: sendingActual, // 18. Actual Submit (Date Submit sample ke buyer)
              created_at: currentTimestamp, // 19. create at (datetime)
              created_by: 'upload', // 20. create by

              // Additional operational milestones
              x_fty_date: xFtyDate,
              pcd_date: pcdDateVal || null,
              pld_date: pldDate,
              plan_qc_date: null,
              actual_qc_date: washQcActual,
              actual_qc_completed: actualComplete || (status === 'COMPLETED' ? todayIso : null),
              actual_complete: actualComplete,
              plan_delivery_date: null,
              target_submit_due_date: revisedTargetDate || null,
              revised_target_date: revisedTargetDate,
              trim_status: trimStatus,
              trim_notes: trimStatus === 'RECEIVED' ? 'Trims & accessories lengkap.' : 'Menunggu trims dari supplier.',
              operator_count: assignedOpCount,
              operator_name: operator || null,
              operator_assignments: operatorAssignmentsList,
              is_bulk_process: false,
              md_lead_time_days: 10,
              target_productivity_per_op_day: 0.8,
              allocated_operators: Math.max(1, assignedOpCount),
              sewing_operators: Math.max(1, assignedOpCount),
              sewing_productivity: 0.8,
              calculated_require_days: Math.ceil(qty / 0.8) || 1,
              setting_start_date: settingStartPlan,
              planned_start_date: null,
              estimated_finish_date: null,
              pcd_risk_status: 'SAFE_ON_TIME'
            };

            return {
              id: uniqueSampleId,
              sample_id: uniqueSampleId,
              parent_sample_id: null,
              revision_round: 1,
              buyer_id: buyerId,
              buyer_name: buyerName,
              style: style || `STYLE-${idx + 1}`,
              model,
              season: season || null,
              product_item: productItemVal,
              color,
              size,
              qty,
              status,
              status_sample: status,
              sample_type: sampleTypeVal,
              md_priority_level: priorityVal,
              received_sr: receivedSr,
              received_sr_date: receivedSr,
              x_fty_date: xFtyDate,
              pcd_date: pcdDateVal || null,
              pld_date: pldDate,
              created_by: 'upload',
              print_embro: hasPrintEmbro,
              has_print_embro: hasPrintEmbro,
              washing: hasWashing,
              has_washing: hasWashing,
              bounding: hasBounding,
              has_bounding: hasBounding,

              // Table B Detail Fields
              date_fabric_received: receivedFabric,
              date_trims_received: receivedTrim,
              date_embro_print_send: printSent || embroSent || null,
              date_embro_print_received: printRcvd || embroRcvd || null,
              date_washing_send: washQcActual || null,
              date_washing_received: washQcActual || null,
              date_bounding_send: null,
              date_bounding_received: null,
              plan_pattern_ready: null,
              date_actual_pattern_ready: patternActual,
              plan_cutting: null,
              date_actual_cutting: cutActual,
              plan_sewing_start: null,
              actual_sewing_start: sewActualStart,
              plan_sewing_finish: null,
              actual_sewing_finish: sewActualFinish,
              actual_submit: sendingActual,

              // Material readiness
              is_marker_received: Boolean(cutActual || patternActual),
              actual_marker_received: cutActual || patternActual || null,
              is_pattern_received: Boolean(patternActual),
              actual_pattern_received: patternActual || null,
              actual_pattern_date: patternActual || null,
              is_fabric_received: isFabricReceived,
              received_fabric: receivedFabric,
              trim_status: trimStatus,
              received_trim: receivedTrim,
              trim_notes: trimStatus === 'RECEIVED' ? 'Trims & accessories lengkap.' : 'Menunggu trims dari supplier.',

              // Production actuals
              actual_cutting: cutActual,
              actual_send_print_embro: printSent,
              actual_receive_print_embro: printRcvd,
              actual_send_embro: embroSent,
              actual_receive_embro: embroRcvd,
              actual_send_washing: washQcActual,
              actual_receive_washing: washQcActual,
              actual_qc_date: washQcActual,
              actual_qc_completed: actualComplete || (status === 'COMPLETED' ? todayIso : null),
              actual_complete: actualComplete,
              actual_sample_submit: sendingActual,
              actual_bbr_submit: null,

              // Planning leadtimes (dihitung otomatis oleh enrichBulkSamplesWithAutoPlan)
              plan_pattern_date: null,
              plan_cutting_date: null,
              plan_washing_send: null,
              plan_washing_receive: null,
              plan_qc_date: null,
              plan_delivery_date: null,
              target_submit_due_date: revisedTargetDate || null,
              revised_target_date: revisedTargetDate,

              operator_count: assignedOpCount,
              operator_name: operator || null,
              operator_assignments: operatorAssignmentsList,
              is_bulk_process: false,
              md_lead_time_days: 10,
              target_productivity_per_op_day: 0.8,
              allocated_operators: Math.max(1, assignedOpCount),
              sewing_operators: Math.max(1, assignedOpCount),
              sewing_productivity: 0.8,
              calculated_require_days: Math.ceil(qty / 0.8) || 1,
              setting_start_date: settingStartPlan,
              planned_start_date: null,
              estimated_finish_date: null,
              pcd_risk_status: 'SAFE_ON_TIME',

              created_at: currentTimestamp,
              updated_at: currentTimestamp,

              // Separated objects for Table A and Table B database entry
              sample_order: sampleOrderData,
              sample_order_detail: sampleOrderDetailData
            };
          }).filter(r => r.style || r.buyer_name || r.model);

          if (mappedRows.length === 0) {
            setIsProcessingFile(false);
            setErrorMsg('Tidak dapat membaca data yang valid dari berkas Excel. Pastikan header sesuai template.');
            return;
          }

          const autoPlannedRows = enrichBulkSamplesWithAutoPlan(
            mappedRows,
            replaceExisting ? [] : sampleOrders,
            operators,
            holidays
          );

          setExcelFile(file);
          setExcelStats({
            fileName: file.name,
            fileSize: (file.size / 1024).toFixed(1) + ' KB',
            sheetName: firstSheetName,
            rowCount: autoPlannedRows.length
          });
          setParsedRows(autoPlannedRows);
          setIsProcessingFile(false);
          setCurrentPage(1);
        } catch (err) {
          console.error('[Error reading excel]:', err);
          setIsProcessingFile(false);
          setErrorMsg('Gagal membaca berkas Excel: ' + err.message);
        }
      };

      reader.onerror = () => {
        setIsProcessingFile(false);
        setErrorMsg('Gagal membaca berkas dari sistem.');
      };

      reader.readAsArrayBuffer(file);
    }, 50);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  // ---------------- DOWNLOAD TEMPLATE EXCEL (33 KOLOM - ACTUAL ONLY) ----------------
  const handleDownloadTemplate = () => {
    const headers = [
      'BUYER',
      'X-FTY',
      'PCD DATE',
      'PLD',
      'RECEIVED SR',
      'ACTUAL COMPLETE',
      'RM FABRIC',
      'RM TRIM',
      'SEASON',
      'STYLE',
      'PRINT/ EMBRO',
      'WASH',
      'BOUNDING',
      'PRINT SENT',
      'PRINT RCVD',
      'EMBRO SENT',
      'EMBRO RCVD',
      'MODEL',
      'PRODUCT_ITEM',
      'SIZE',
      'SAMPLE_TYPE',
      'Status',
      'COLOUR',
      'QTY',
      'MD_PRIORITY_LEVEL',
      'Pattern Actual',
      'Cut-load Actual',
      'Sewing Actual Start',
      'Sewing Actual Finish',
      'Wash-QC Actual',
      'Sending Actual',
      'Revised Target Date',
      'Operator'
    ];

    const sampleRows = [
      {
        'BUYER': 'NIKE',
        'X-FTY': '2026-11-05',
        'PCD DATE': '2026-10-30',
        'PLD': '2026-11-02',
        'RECEIVED SR': '2026-10-20',
        'ACTUAL COMPLETE': '',
        'RM FABRIC': 'READY',
        'RM TRIM': 'RECEIVED',
        'SEASON': 'SS26',
        'STYLE': 'NK-RUN-101',
        'PRINT/ EMBRO': 'YES',
        'WASH': 'NO',
        'BOUNDING': 'NO',
        'PRINT SENT': '2026-10-22',
        'PRINT RCVD': '2026-10-23',
        'EMBRO SENT': '',
        'EMBRO RCVD': '',
        'MODEL': 'RUNNING SHORTS',
        'PRODUCT_ITEM': 'SHORT',
        'SIZE': 'M',
        'SAMPLE_TYPE': 'FIT',
        'Status': 'CUTTING',
        'COLOUR': 'BLACK',
        'QTY': 2,
        'MD_PRIORITY_LEVEL': 1,
        'Pattern Actual': '2026-10-21',
        'Cut-load Actual': '2026-10-22',
        'Sewing Actual Start': '',
        'Sewing Actual Finish': '',
        'Wash-QC Actual': '',
        'Sending Actual': '',
        'Revised Target Date': '',
        'Operator': 'Budi Santoso'
      },
      {
        'BUYER': 'ADIDAS',
        'X-FTY': '2026-11-10',
        'PCD DATE': '2026-11-02',
        'PLD': '2026-11-06',
        'RECEIVED SR': '2026-10-21',
        'ACTUAL COMPLETE': '',
        'RM FABRIC': 'READY',
        'RM TRIM': 'RECEIVED',
        'SEASON': 'FW25',
        'STYLE': 'ADI-TRK-502',
        'PRINT/ EMBRO': 'NO',
        'WASH': 'YES',
        'BOUNDING': 'NO',
        'PRINT SENT': '',
        'PRINT RCVD': '',
        'EMBRO SENT': '',
        'EMBRO RCVD': '',
        'MODEL': 'TRACK PANT',
        'PRODUCT_ITEM': 'PANT',
        'SIZE': 'L',
        'SAMPLE_TYPE': 'PPS',
        'Status': 'DRAFT',
        'COLOUR': 'NAVY',
        'QTY': 3,
        'MD_PRIORITY_LEVEL': 2,
        'Pattern Actual': '',
        'Cut-load Actual': '',
        'Sewing Actual Start': '',
        'Sewing Actual Finish': '',
        'Wash-QC Actual': '',
        'Sending Actual': '',
        'Revised Target Date': '',
        'Operator': 'Siti Rahma'
      },
      {
        'BUYER': 'UNIQLO',
        'X-FTY': '2026-11-15',
        'PCD DATE': '2026-11-05',
        'PLD': '2026-11-08',
        'RECEIVED SR': '2026-10-22',
        'ACTUAL COMPLETE': '',
        'RM FABRIC': 'READY',
        'RM TRIM': 'RECEIVED',
        'SEASON': 'SS27',
        'STYLE': 'UQ-CHINO-88',
        'PRINT/ EMBRO': 'NO',
        'WASH': 'YES',
        'BOUNDING': 'NO',
        'PRINT SENT': '',
        'PRINT RCVD': '',
        'EMBRO SENT': '',
        'EMBRO RCVD': '',
        'MODEL': 'SLIM CHINO PANT',
        'PRODUCT_ITEM': 'PANT',
        'SIZE': 'M',
        'SAMPLE_TYPE': 'GMT',
        'Status': 'DRAFT',
        'COLOUR': 'KHAKI',
        'QTY': 2,
        'MD_PRIORITY_LEVEL': 2,
        'Pattern Actual': '',
        'Cut-load Actual': '',
        'Sewing Actual Start': '',
        'Sewing Actual Finish': '',
        'Wash-QC Actual': '',
        'Sending Actual': '',
        'Revised Target Date': '',
        'Operator': ''
      },
      {
        'BUYER': 'ZARA',
        'X-FTY': '2026-11-18',
        'PCD DATE': '2026-11-08',
        'PLD': '2026-11-10',
        'RECEIVED SR': '2026-10-23',
        'ACTUAL COMPLETE': '',
        'RM FABRIC': 'READY',
        'RM TRIM': 'RECEIVED',
        'SEASON': 'SS27',
        'STYLE': 'ZR-CRG-304',
        'PRINT/ EMBRO': 'NO',
        'WASH': 'NO',
        'BOUNDING': 'YES',
        'PRINT SENT': '',
        'PRINT RCVD': '',
        'EMBRO SENT': '',
        'EMBRO RCVD': '',
        'MODEL': 'CARGO TROUSER',
        'PRODUCT_ITEM': 'PANT',
        'SIZE': 'S',
        'SAMPLE_TYPE': 'MA',
        'Status': 'DRAFT',
        'COLOUR': 'OLIVE',
        'QTY': 1,
        'MD_PRIORITY_LEVEL': 3,
        'Pattern Actual': '',
        'Cut-load Actual': '',
        'Sewing Actual Start': '',
        'Sewing Actual Finish': '',
        'Wash-QC Actual': '',
        'Sending Actual': '',
        'Revised Target Date': '',
        'Operator': ''
      }
    ];

    const ws = XLSX.utils.json_to_sheet(sampleRows, { header: headers });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Order Sample');
    XLSX.writeFile(wb, 'Template_Order_Sample.xlsx');
  };

  // Remove row from preview table
  const handleRemoveRow = (idxToRemove) => {
    setParsedRows(prev => prev.filter((_, idx) => idx !== idxToRemove));
  };

  // ---------------- SAVE BULK TO DATABASE ----------------
  const handleSaveBulkOrders = async () => {
    if (!parsedRows || parsedRows.length === 0) {
      alert('Tidak ada baris data sample order untuk disimpan.');
      return;
    }

    if (replaceExisting) {
      const ok = window.confirm(
        `Perhatian: Seluruh data Sample Orders lama di database akan DIKOSONGKAN lalu diganti dengan ${parsedRows.length} order baru dari Excel ini. Lanjutkan?`
      );
      if (!ok) return;
    }

    setIsSaving(true);
    setErrorMsg('');
    setSaveSuccessMsg(null);

    try {
      if (onAddBulkSamples) {
        const res = await onAddBulkSamples(parsedRows, replaceExisting);
        setIsSaving(false);
        if (res && res.success === false) {
          setErrorMsg('Gagal menyimpan ke database: ' + (res.error || 'Terjadi kesalahan server/timeout. Coba ulangi.'));
          return;
        }
        const savedCount = res?.inserted_count || parsedRows.length;
        setSaveSuccessMsg(
          replaceExisting
            ? `Berhasil mengosongkan data lama & menyimpan ${savedCount} sample order baru ke Supabase (seluruh Tanggal Plan dihitung otomatis oleh formula leadtime)!`
            : `Berhasil menyimpan ${savedCount} sample order ke 2 tabel database (sample_orders & sample_order_details)!`
        );
        setTimeout(() => {
          handleClose();
        }, 1600);
      } else {
        // Fallback single additions
        parsedRows.forEach(item => {
          onAddSample(item);
        });
        setIsSaving(false);
        setSaveSuccessMsg(`Berhasil menyimpan ${parsedRows.length} sample order ke 2 tabel database!`);
        setTimeout(() => {
          handleClose();
        }, 1200);
      }
    } catch (err) {
      console.error('[Error saving bulk orders]:', err);
      setIsSaving(false);
      setErrorMsg('Gagal menyimpan ke database: ' + err.message);
    }
  };

  // ---------------- FILTERED PREVIEW DATA ----------------
  const filteredRows = useMemo(() => {
    return parsedRows.filter(r => {
      const matchSearch = !searchFilter.trim() || 
        r.style.toLowerCase().includes(searchFilter.toLowerCase()) ||
        r.buyer_name.toLowerCase().includes(searchFilter.toLowerCase()) ||
        r.model.toLowerCase().includes(searchFilter.toLowerCase()) ||
        (r.sample_type && r.sample_type.toLowerCase().includes(searchFilter.toLowerCase())) ||
        (r.product_item && r.product_item.toLowerCase().includes(searchFilter.toLowerCase())) ||
        (r.season && r.season.toLowerCase().includes(searchFilter.toLowerCase())) ||
        r.color.toLowerCase().includes(searchFilter.toLowerCase());

      const rowStatus = r.status_sample || r.status;
      const matchStatus = statusFilter === 'ALL' || rowStatus === statusFilter;

      const rowType = r.sample_type || r.sample_order?.sample_type;
      const matchType = sampleTypeFilter === 'ALL' || rowType === sampleTypeFilter;

      return matchSearch && matchStatus && matchType;
    });
  }, [parsedRows, searchFilter, statusFilter, sampleTypeFilter]);

  const totalPages = Math.ceil(filteredRows.length / pageSize) || 1;
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage]);

  // Status badge styling helper (mendukung stage standar & status custom dari Excel seperti 1ST FIT LR, PHS, dsb)
  const getStageBadgeStyle = (stage) => {
    const s = String(stage || '').toUpperCase();
    if (s.includes('CUT')) return { bg: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', border: 'rgba(56, 189, 248, 0.3)' };
    if (s.includes('PRINT') || s.includes('EMBRO')) return { bg: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', border: 'rgba(168, 85, 247, 0.3)' };
    if (s.includes('SEW')) return { bg: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.3)' };
    if (s.includes('WASH')) return { bg: 'rgba(6, 182, 212, 0.15)', color: '#22d3ee', border: 'rgba(6, 182, 212, 0.3)' };
    if (s.includes('QC') || s.includes('INSPECT')) return { bg: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', border: 'rgba(244, 63, 94, 0.3)' };
    if (s.includes('COMPLET') || s.includes('FINISH') || s.includes('DONE')) return { bg: 'rgba(16, 185, 129, 0.15)', color: '#34d399', border: 'rgba(16, 185, 129, 0.3)' };
    if (s.includes('FIT') || s.includes('LR')) return { bg: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', border: 'rgba(59, 130, 246, 0.35)' };
    if (s.includes('PHS') || s.includes('PROTO') || s.includes('PP')) return { bg: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', border: 'rgba(168, 85, 247, 0.35)' };
    if (s.includes('SMS') || s.includes('SALES')) return { bg: 'rgba(234, 179, 8, 0.15)', color: '#facc15', border: 'rgba(234, 179, 8, 0.35)' };
    return { bg: 'rgba(148, 163, 184, 0.15)', color: '#cbd5e1', border: 'rgba(148, 163, 184, 0.3)' };
  };

  // ---------------- MANUAL FORM SUBMIT ----------------
  const handleManualSubmit = (e) => {
    e.preventDefault();

    if (buyers.length === 0) {
      alert('Master Buyer belum ada. Silakan buat Master Buyer terlebih dahulu melalui menu Master Data.');
      return;
    }

    if (sampleTypes.length === 0) {
      alert('Master Jenis Sample belum ada. Silakan buat Master Jenis Sample terlebih dahulu melalui menu Master Data.');
      return;
    }

    if (productItems.length === 0) {
      alert('Master Item / Product belum ada. Silakan buat Master Item terlebih dahulu melalui menu Master Data.');
      return;
    }

    if (sizes.length === 0) {
      alert('Master Ukuran (Size) belum ada. Silakan buat Master Size terlebih dahulu melalui menu Master Data.');
      return;
    }

    if (!productItem) {
      alert('Mohon pilih Item / Product dari daftar Master Data!');
      return;
    }

    if (!style.trim() || !color.trim()) {
      alert('Mohon isi Nama Style dan Warna sample!');
      return;
    }

    if (!size) {
      alert('Mohon pilih Ukuran (Size) dari daftar Master Data!');
      return;
    }

    const selectedBuyer = buyers.find(b => b.id === buyerId) || buyers[0];
    const selectedType = sampleTypes.find(st => st.type_code === sampleType) || sampleTypes[0];
    const resolvedSampleType = (selectedType ? selectedType.type_code : sampleType) || '1ST_FIT';

    const brandCode = selectedBuyer ? (selectedBuyer.brand_code || selectedBuyer.name.slice(0, 4).toUpperCase()) : 'SMP';
    const currentYear = new Date().getFullYear();
    const todayLocal = formatDateKey(new Date());
    const nowIso = new Date().toISOString();
    const newSampleId = `SMP-${currentYear}-${String(Math.floor(Math.random() * 900) + 100)}`;
    const finalTargetDue = requiredDueDate || null;
    const finalPcdDate = isBulkProcess && pcdDate ? pcdDate : null;

    const newSample = {
      id: newSampleId,
      sample_id: newSampleId,
      parent_sample_id: null,
      revision_round: 1,
      buyer_id: selectedBuyer ? selectedBuyer.id : null,
      buyer_name: selectedBuyer ? selectedBuyer.name : 'General Buyer',
      style: style.trim(),
      model: model.trim() || `${brandCode}-${Math.floor(Math.random() * 899 + 100)}`,
      product_item: productItem || 'PANT',
      sample_type: resolvedSampleType,
      color: color.trim(),
      size,
      qty: Number(qty),
      status: 'DRAFT',
      status_sample: 'DRAFT',
      md_priority_level: Number(priority),
      received_sr: todayLocal,
      received_sr_date: todayLocal,
      print_embro: hasPrintEmbro,
      has_print_embro: hasPrintEmbro,
      washing: hasWashing,
      has_washing: hasWashing,
      bounding: hasBounding,
      has_bounding: hasBounding,

      // Table B Fields
      date_fabric_received: null,
      date_trims_received: null,
      date_embro_print_send: null,
      date_embro_print_received: null,
      date_washing_send: null,
      date_washing_received: null,
      date_bounding_send: null,
      date_bounding_received: null,
      plan_pattern_ready: null,
      date_actual_pattern_ready: null,
      plan_cutting: null,
      date_actual_cutting: null,
      plan_sewing_start: null,
      actual_sewing_start: null,
      plan_sewing_finish: null,
      actual_sewing_finish: null,
      actual_submit: null,

      // Material Readiness defaults
      is_marker_received: false,
      actual_marker_received: null,
      is_pattern_received: false,
      actual_pattern_received: null,
      actual_pattern_date: null,
      is_fabric_received: false,
      received_fabric: null,
      trim_status: 'NOT_RECEIVED',
      received_trim: null,
      trim_notes: 'Menunggu pengiriman trims & aksesoris',

      // Production tracking
      actual_cutting: null,
      actual_send_print_embro: null,
      actual_receive_print_embro: null,
      actual_send_embro: null,
      actual_receive_embro: null,
      actual_send_washing: null,
      actual_receive_washing: null,
      actual_qc_completed: null,
      actual_complete: null,
      actual_sample_submit: null,
      actual_bbr_submit: null,
      operator_count: 0,
      operator_assignments: [],

      // Planning & Dates
      pcd_date: finalPcdDate,
      is_bulk_process: isBulkProcess,
      md_lead_time_days: Number(leadTimeDays) || 10,
      target_submit_due_date: finalTargetDue,
      revised_target_date: null,
      target_productivity_per_op_day: 0.8,
      sewing_productivity: 0.8,
      allocated_operators: 1,
      calculated_require_days: Math.ceil(Number(qty) / 0.8) || 1,
      setting_start_date: null,
      planned_start_date: finalPcdDate,
      estimated_finish_date: finalTargetDue,
      pcd_risk_status: 'SAFE_ON_TIME',
      created_by: 'manual',

      created_at: nowIso,
      updated_at: nowIso,

      sample_order: {
        sample_id: newSampleId,
        buyer: selectedBuyer ? selectedBuyer.name : 'General Buyer',
        buyer_id: selectedBuyer ? selectedBuyer.id : null,
        received_sr_date: todayLocal,
        season: null,
        style: style.trim(),
        model: model.trim() || `${brandCode}-${Math.floor(Math.random() * 899 + 100)}`,
        size,
        status_sample: 'DRAFT',
        sample_type: resolvedSampleType,
        product_item: productItem || 'PANT',
        md_priority_level: Number(priority) || 2,
        color: color.trim(),
        qty: Number(qty),
        print_embro: hasPrintEmbro,
        washing: hasWashing,
        bounding: hasBounding,
        created_at: nowIso,
        created_by: 'manual'
      },
      sample_order_detail: {
        sample_id: newSampleId,
        date_fabric_received: null,
        date_trims_received: null,
        date_embro_print_send: null,
        date_embro_print_received: null,
        date_washing_send: null,
        date_washing_received: null,
        date_bounding_send: null,
        date_bounding_received: null,
        plan_pattern_ready: null,
        date_actual_pattern_ready: null,
        plan_cutting: null,
        date_actual_cutting: null,
        plan_sewing_start: null,
        actual_sewing_start: null,
        plan_sewing_finish: null,
        actual_sewing_finish: null,
        actual_submit: null,
        setting_start_date: null,
        created_at: nowIso,
        created_by: 'manual',
        target_submit_due_date: finalTargetDue,
        pcd_date: finalPcdDate
      }
    };

    const plannedSample = enrichNewSampleWithAutoPlan(
      newSample,
      sampleOrders,
      operators,
      holidays
    );

    onAddSample(plannedSample);
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  const modalWidth = activeTab === 'EXCEL' && parsedRows.length > 0 ? '95vw' : activeTab === 'EXCEL' ? 840 : 720;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div 
        className="scanner-modal-content" 
        style={{ 
          maxWidth: modalWidth, 
          width: '100%', 
          maxHeight: '92vh', 
          display: 'flex', 
          flexDirection: 'column',
          transition: 'max-width 200ms ease'
        }} 
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header with Title & Mode Tabs */}
        <div className="modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-icon-box" style={{ width: 36, height: 36, flexShrink: 0 }}>
              {activeTab === 'EXCEL' ? <FileSpreadsheet size={20} /> : <FilePlus size={20} />}
            </div>
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>Registrasi Sample Order Baru</span>
                {dbStatus && (
                  <span style={{ 
                    fontSize: '0.68rem', 
                    fontWeight: 600, 
                    padding: '2px 8px', 
                    borderRadius: 'var(--radius-full)', 
                    background: dbStatus.dbConnected ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                    color: dbStatus.dbConnected ? 'var(--status-safe)' : 'var(--status-warning)'
                  }}>
                    {dbStatus.dbConnected
                      ? (dbStatus.dialect === 'mysql' ? '● MySQL Connected' : '● Supabase PostgreSQL Connected')
                      : '○ Standalone / Offline'}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-dim)', marginTop: 2 }}>
                Pilih metode input manual atau upload berkas Excel untuk entry ke 2 tabel database: sample_orders (18 field) & sample_order_details (20 field)
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Tab Mode Buttons */}
            <div style={{ 
              display: 'flex', 
              background: 'var(--bg-primary)', 
              padding: 3, 
              borderRadius: 'var(--radius-md)', 
              border: '1px solid var(--border-subtle)' 
            }}>
              <button
                type="button"
                onClick={() => setActiveTab('MANUAL')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: activeTab === 'MANUAL' ? 700 : 500,
                  cursor: 'pointer',
                  background: activeTab === 'MANUAL' ? 'var(--primary)' : 'transparent',
                  color: activeTab === 'MANUAL' ? 'var(--bg-primary)' : 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 150ms ease'
                }}
              >
                <FilePlus size={14} /> Form Manual
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('EXCEL')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: activeTab === 'EXCEL' ? 700 : 500,
                  cursor: 'pointer',
                  background: activeTab === 'EXCEL' ? 'var(--primary)' : 'transparent',
                  color: activeTab === 'EXCEL' ? 'var(--bg-primary)' : 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 150ms ease'
                }}
              >
                <FileSpreadsheet size={14} /> Upload Excel
                {parsedRows.length > 0 && (
                  <span style={{ 
                    fontSize: '0.68rem', 
                    padding: '1px 6px', 
                    borderRadius: 999, 
                    background: activeTab === 'EXCEL' ? 'var(--bg-primary)' : 'rgba(56, 189, 248, 0.2)',
                    color: activeTab === 'EXCEL' ? 'var(--primary)' : '#38bdf8' 
                  }}>
                    {parsedRows.length}
                  </span>
                )}
              </button>
            </div>

            <button className="close-btn" onClick={handleClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: FORM MANUAL (SINGLE ORDER ENTRY)                  */}
        {/* ======================================================== */}
        {activeTab === 'MANUAL' && (
          <form onSubmit={handleManualSubmit} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto', flex: 1 }}>
            
            {/* Master Dropdowns: Buyer & Jenis Sample */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                    <Building2 size={14} color="var(--primary)" /> Buyer / Brand: *
                  </span>
                  {buyers.length === 0 && onOpenMasterData && (
                    <button 
                      type="button" 
                      onClick={() => { onClose(); onOpenMasterData('BUYERS'); }}
                      style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.72rem', textDecoration: 'underline' }}
                    >
                      + Buat Master Buyer
                    </button>
                  )}
                </label>
                <select 
                  className="form-control" 
                  value={buyerId} 
                  onChange={e => setBuyerId(e.target.value)}
                  required
                >
                  {buyers.length === 0 ? (
                    <option value="">Belum ada Master Buyer</option>
                  ) : (
                    buyers.map(b => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.brand_code})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                    <Tag size={14} color="var(--accent-indigo)" /> Jenis Sample (Sample Type): *
                  </span>
                  {sampleTypes.length === 0 && onOpenMasterData && (
                    <button 
                      type="button" 
                      onClick={() => { onClose(); onOpenMasterData('SAMPLE_TYPES'); }}
                      style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.72rem', textDecoration: 'underline' }}
                    >
                      + Buat Jenis Sample
                    </button>
                  )}
                </label>
                <select 
                  className="form-control" 
                  value={sampleType} 
                  onChange={e => setSampleType(e.target.value)}
                  required
                >
                  {sampleTypes.length === 0 ? (
                    <option value="">Belum ada Master Jenis Sample</option>
                  ) : (
                    sampleTypes.map(st => (
                      <option key={st.id || st.type_code} value={st.type_code}>
                        {st.type_name} ({st.type_code})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* Master Dropdowns: Product Item & Size */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                    <Shirt size={14} color="var(--accent-cyan)" /> Item / Product: *
                  </span>
                  {productItems.length === 0 && onOpenMasterData && (
                    <button 
                      type="button" 
                      onClick={() => { onClose(); onOpenMasterData('PRODUCT_ITEMS'); }}
                      style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.72rem', textDecoration: 'underline' }}
                    >
                      + Buat Master Item
                    </button>
                  )}
                </label>
                <select 
                  className="form-control" 
                  value={productItem} 
                  onChange={e => setProductItem(e.target.value)}
                  required
                >
                  {productItems.length === 0 ? (
                    <option value="">Belum ada Master Item</option>
                  ) : (
                    productItems.map(p => (
                      <option key={p.id || p.item_code} value={p.item_code}>
                        {p.item_name} ({p.item_code})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                    <Ruler size={14} color="var(--accent-amber)" /> Ukuran (Size): *
                  </span>
                  {sizes.length === 0 && onOpenMasterData && (
                    <button 
                      type="button" 
                      onClick={() => { onClose(); onOpenMasterData('SIZES'); }}
                      style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.72rem', textDecoration: 'underline' }}
                    >
                      + Buat Master Size
                    </button>
                  )}
                </label>
                <select 
                  className="form-control" 
                  value={size} 
                  onChange={e => setSize(e.target.value)}
                  required
                >
                  {sizes.length === 0 ? (
                    <option value="">Belum ada Master Size</option>
                  ) : (
                    sizes.map(s => (
                      <option key={s.id || s.size_name} value={s.size_name}>
                        {s.size_name} {s.category ? `(${s.category})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* Style & Model */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Nama Style / Article: *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Contoh: Dri-FIT Flex Stride Short" 
                  value={style} 
                  onChange={e => setStyle(e.target.value)}
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Model / Code (Opsional):</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Contoh: DX0838-010" 
                  value={model} 
                  onChange={e => setModel(e.target.value)} 
                />
              </div>
            </div>

            {/* Warna & Qty */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Warna (Colorway): *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Contoh: Black / Anthracite" 
                  value={color} 
                  onChange={e => setColor(e.target.value)}
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Jumlah (Qty): *</label>
                <input 
                  type="number" 
                  className="form-control" 
                  min="1" 
                  max="100" 
                  value={qty} 
                  onChange={e => setQty(e.target.value)}
                  required 
                />
              </div>
            </div>

            {/* Prioritas & Target Tanggal Pengiriman */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Tingkat Prioritas (MD Level):</label>
                <select className="form-control" value={priority} onChange={e => setPriority(e.target.value)}>
                  <option value="1">P1 - Critical / Urgent (High Priority)</option>
                  <option value="2">P2 - Normal Schedule (Default)</option>
                  <option value="3">P3 - Flexible / Low Priority</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={14} color="var(--primary)" /> Target Kirim Sample (Submit Due Date):
                </label>
                <input 
                  type="date" 
                  className="form-control" 
                  value={requiredDueDate} 
                  onChange={e => setRequiredDueDate(e.target.value)}
                />
              </div>
            </div>

            {/* Checklist Karakteristik & Bulk Process */}
            <div style={{ background: 'var(--bg-primary)', padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Karakteristik Alur Produksi:
              </div>
              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={hasPrintEmbro} 
                    onChange={e => setHasPrintEmbro(e.target.checked)} 
                  />
                  <span>Ada Sablon / Bordir (Print / Embro)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={hasWashing} 
                    onChange={e => setHasWashing(e.target.checked)} 
                  />
                  <span>Ada Pencucian / Dyeing (Washing)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={hasBounding} 
                    onChange={e => setHasBounding(e.target.checked)} 
                  />
                  <span>Ada Bounding (Bonding / Lamination)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', cursor: 'pointer', fontWeight: isBulkProcess ? 700 : 400, color: isBulkProcess ? 'var(--primary)' : 'inherit' }}>
                  <input 
                    type="checkbox" 
                    checked={isBulkProcess} 
                    onChange={e => {
                      setIsBulkProcess(e.target.checked);
                      if (!e.target.checked) setPcdDate('');
                    }} 
                  />
                  <span>Masuk Planning Bulk (Bulk Process)</span>
                </label>
              </div>

              {isBulkProcess && (
                <div style={{ marginTop: 6, paddingTop: 10, borderTop: '1px dashed var(--border-medium)', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--primary)', fontWeight: 700 }}>
                      <Calendar size={14} /> PCD Date (Target Cut Date Bulk): *
                    </label>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={pcdDate} 
                      onChange={e => setPcdDate(e.target.value)}
                      required={isBulkProcess}
                    />
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', flex: 2, minWidth: 240 }}>
                    ℹ️ Sample ini terhubung dengan alur produksi bulk. Masukkan tanggal Planned Cut Date (PCD) sesuai jadwal bulk planning.
                  </div>
                </div>
              )}
            </div>

            {/* Manual Form Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
              <button type="button" className="btn-secondary" onClick={handleClose}>
                Batal
              </button>
              <button 
                type="submit" 
                className="btn-primary" 
                disabled={buyers.length === 0 || sampleTypes.length === 0 || sizes.length === 0}
              >
                <Plus size={16} /> Buat Sample Order & Generate Barcode
              </button>
            </div>
          </form>
        )}

        {/* ======================================================== */}
        {/* TAB 2: UPLOAD BERKAS EXCEL & PREVIEW TABLE               */}
        {/* ======================================================== */}
        {activeTab === 'EXCEL' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            
            {/* Top Toolbar / Dropzone */}
            <div style={{ padding: '16px 24px', background: 'var(--bg-primary)', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 12 }}>
                <div>
                  <h4 style={{ fontSize: '0.92rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-main)' }}>
                    <Upload size={16} color="var(--primary)" /> Unggah Berkas Order Sample Excel
                  </h4>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                    Mendukung 33 header kolom (Data Order & Tanggal Aktual aktivitas saja — seluruh Tanggal Plan otomatis dihitung oleh formula leadtime sistem).
                  </p>
                </div>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleDownloadTemplate}
                  style={{ fontSize: '0.74rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
                  title="Unduh template Excel 33 kolom (Data Order & Tanggal Aktual saja — seluruh Tanggal Plan otomatis dihitung formula leadtime)"
                >
                  <Download size={14} color="var(--accent-emerald)" /> Unduh Template Excel (.xlsx)
                </button>
              </div>

              {/* Drag & Drop Box */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                style={{
                  border: isDragging 
                    ? '2px dashed var(--primary)' 
                    : parsedRows.length > 0 
                      ? '1px solid var(--border-medium)' 
                      : '2px dashed var(--border-medium)',
                  background: isDragging 
                    ? 'rgba(56, 189, 248, 0.08)' 
                    : parsedRows.length > 0 
                      ? 'rgba(255, 255, 255, 0.02)' 
                      : 'rgba(0, 0, 0, 0.2)',
                  borderRadius: 'var(--radius-lg)',
                  padding: parsedRows.length > 0 ? '12px 18px' : '24px 20px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: parsedRows.length > 0 ? 'space-between' : 'center',
                  flexWrap: 'wrap',
                  gap: 12
                }}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  accept=".xlsx, .xls, .csv" 
                  style={{ display: 'none' }} 
                  onChange={e => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileProcess(e.target.files[0]);
                    }
                  }} 
                />

                {isProcessingFile ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--primary)' }}>
                    <RefreshCw size={18} className="animate-spin" />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Membaca & memetakan baris berkas Excel...</span>
                  </div>
                ) : parsedRows.length > 0 ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' }}>
                      <div style={{ 
                        width: 38, 
                        height: 38, 
                        borderRadius: 'var(--radius-md)', 
                        background: 'rgba(16, 185, 129, 0.15)', 
                        color: 'var(--accent-emerald)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <CheckCircle2 size={20} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          {excelStats?.fileName}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', display: 'flex', gap: 12, marginTop: 2 }}>
                          <span>Ukuran: {excelStats?.fileSize}</span>
                          <span>• Sheet: {excelStats?.sheetName}</span>
                          <span style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>
                            • {excelStats?.rowCount} baris terbaca
                          </span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (fileInputRef.current) fileInputRef.current.click();
                        }}
                        style={{ fontSize: '0.72rem', padding: '5px 10px' }}
                      >
                        Ganti Berkas Excel
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          resetExcelState();
                        }}
                        style={{ 
                          background: 'none', 
                          border: 'none', 
                          color: 'var(--status-danger)', 
                          cursor: 'pointer',
                          padding: 6 
                        }}
                        title="Hapus data excel yang diunggah"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <div style={{ 
                      width: 44, 
                      height: 44, 
                      borderRadius: 'var(--radius-full)', 
                      background: 'rgba(56, 189, 248, 0.1)', 
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Upload size={22} />
                    </div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      Tarik & Letakkan Berkas Excel di sini atau <span style={{ color: 'var(--primary)', textDecoration: 'underline' }}>Pilih dari Komputer</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                      Mendukung format .xlsx, .xls, .csv (Maksimal 500 baris per unggahan)
                    </div>
                  </div>
                )}
              </div>

              {/* Error Alert */}
              {errorMsg && (
                <div style={{ 
                  marginTop: 10, 
                  padding: '8px 14px', 
                  borderRadius: 'var(--radius-md)', 
                  background: 'rgba(239, 68, 68, 0.15)', 
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: 'var(--status-danger)',
                  fontSize: '0.76rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}>
                  <AlertCircle size={15} flexShrink={0} />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Success Alert */}
              {saveSuccessMsg && (
                <div style={{ 
                  marginTop: 10, 
                  padding: '8px 14px', 
                  borderRadius: 'var(--radius-md)', 
                  background: 'rgba(16, 185, 129, 0.15)', 
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: 'var(--status-safe)',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}>
                  <CheckCircle2 size={16} flexShrink={0} />
                  <span>{saveSuccessMsg}</span>
                </div>
              )}
            </div>

            {/* Preview Section ("tampilkan data pada excel file di table dibawahnya sesuai pembacaan") */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, padding: '14px 24px', background: 'var(--bg-secondary)' }}>
              
              {/* Preview Bar Summary & Filters */}
              {parsedRows.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Eye size={16} color="var(--primary)" />
                        <span>Preview Data Terbaca ({filteredRows.length} Order)</span>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 'var(--radius-full)', background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8' }}>
                          Total Pcs: {parsedRows.reduce((acc, curr) => acc + (Number(curr.qty) || 0), 0)}
                        </span>
                        <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 'var(--radius-full)', background: 'rgba(168, 85, 247, 0.1)', color: '#c084fc' }}>
                          Buyer: {new Set(parsedRows.map(r => r.buyer_name)).size} Brand
                        </span>
                      </div>
                    </div>

                    {/* View Switcher: ALL | TABEL A (15 FIELD) | TABEL B (20 FIELD) */}
                    <div style={{ 
                      display: 'flex', 
                      background: 'var(--bg-primary)', 
                      padding: 3, 
                      borderRadius: 'var(--radius-md)', 
                      border: '1px solid var(--border-medium)',
                      gap: 4
                    }}>
                      <button
                        type="button"
                        onClick={() => { setTablePreviewTab('ALL'); setCurrentPage(1); }}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.72rem',
                          fontWeight: tablePreviewTab === 'ALL' ? 700 : 500,
                          background: tablePreviewTab === 'ALL' ? 'var(--primary)' : 'transparent',
                          color: tablePreviewTab === 'ALL' ? '#0f172a' : 'var(--text-dim)',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          transition: 'all 120ms ease'
                        }}
                      >
                        <Layers size={13} />
                        <span>Semua Kolom</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setTablePreviewTab('HEADER'); setCurrentPage(1); }}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.72rem',
                          fontWeight: tablePreviewTab === 'HEADER' ? 700 : 500,
                          background: tablePreviewTab === 'HEADER' ? '#0284c7' : 'transparent',
                          color: tablePreviewTab === 'HEADER' ? '#ffffff' : 'var(--text-dim)',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          transition: 'all 120ms ease'
                        }}
                      >
                        <Database size={13} />
                        <span>Tabel A: Sample Order</span>
                        <span style={{ 
                          fontSize: '0.64rem', 
                          padding: '1px 5px', 
                          borderRadius: 8, 
                          background: tablePreviewTab === 'HEADER' ? 'rgba(255,255,255,0.25)' : 'rgba(56, 189, 248, 0.15)',
                          color: tablePreviewTab === 'HEADER' ? '#fff' : '#38bdf8',
                          fontWeight: 700
                        }}>
                          18 Field
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setTablePreviewTab('DETAIL'); setCurrentPage(1); }}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.72rem',
                          fontWeight: tablePreviewTab === 'DETAIL' ? 700 : 500,
                          background: tablePreviewTab === 'DETAIL' ? '#7c3aed' : 'transparent',
                          color: tablePreviewTab === 'DETAIL' ? '#ffffff' : 'var(--text-dim)',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          transition: 'all 120ms ease'
                        }}
                      >
                        <Tag size={13} />
                        <span>Tabel B: Sample Order Details</span>
                        <span style={{ 
                          fontSize: '0.64rem', 
                          padding: '1px 5px', 
                          borderRadius: 8, 
                          background: tablePreviewTab === 'DETAIL' ? 'rgba(255,255,255,0.25)' : 'rgba(192, 132, 252, 0.15)',
                          color: tablePreviewTab === 'DETAIL' ? '#fff' : '#c084fc',
                          fontWeight: 700
                        }}>
                          20 Field
                        </span>
                      </button>
                    </div>

                    {/* Filter & Search */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ position: 'relative' }}>
                        <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
                        <input 
                          type="text" 
                          placeholder="Cari style, buyer, model..." 
                          value={searchFilter}
                          onChange={e => { setSearchFilter(e.target.value); setCurrentPage(1); }}
                          style={{
                            background: 'var(--bg-primary)',
                            border: '1px solid var(--border-medium)',
                            borderRadius: 'var(--radius-md)',
                            padding: '5px 10px 5px 30px',
                            fontSize: '0.76rem',
                            color: 'var(--text-main)',
                            outline: 'none',
                            width: 180
                          }}
                        />
                      </div>

                      <select
                        value={sampleTypeFilter}
                        onChange={e => { setSampleTypeFilter(e.target.value); setCurrentPage(1); }}
                        style={{
                          background: 'var(--bg-primary)',
                          border: '1px solid var(--border-medium)',
                          borderRadius: 'var(--radius-md)',
                          padding: '5px 8px',
                          fontSize: '0.76rem',
                          color: 'var(--text-main)',
                          outline: 'none'
                        }}
                      >
                        <option value="ALL">Semua Type ({parsedRows.length})</option>
                        {Array.from(new Set(parsedRows.map(r => r.sample_type || r.sample_order?.sample_type).filter(Boolean))).map(tp => {
                          const count = parsedRows.filter(r => (r.sample_type || r.sample_order?.sample_type) === tp).length;
                          return (
                            <option key={tp} value={tp}>{tp.replace(/_/g, ' ')} ({count})</option>
                          );
                        })}
                      </select>

                      <select
                        value={statusFilter}
                        onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                        style={{
                          background: 'var(--bg-primary)',
                          border: '1px solid var(--border-medium)',
                          borderRadius: 'var(--radius-md)',
                          padding: '5px 8px',
                          fontSize: '0.76rem',
                          color: 'var(--text-main)',
                          outline: 'none'
                        }}
                      >
                        <option value="ALL">Semua Status ({parsedRows.length})</option>
                        {Array.from(new Set(parsedRows.map(r => r.status_sample || r.status).filter(Boolean))).map(st => {
                          const count = parsedRows.filter(r => (r.status_sample || r.status) === st).length;
                          return (
                            <option key={st} value={st}>{st} ({count})</option>
                          );
                        })}
                      </select>
                    </div>
                  </div>

                  {/* Informational Banner for Selected Tab */}
                  {tablePreviewTab === 'HEADER' ? (
                    <div style={{
                      padding: '7px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(2, 132, 199, 0.08)',
                      border: '1px solid rgba(2, 132, 199, 0.25)',
                      color: '#38bdf8',
                      fontSize: '0.73rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}>
                      <Database size={15} flexShrink={0} />
                      <div>
                        <strong>Tabel A: sample_orders (18 Field Header)</strong> — 1.Sample ID, 2.Buyer, 3.Received SR Date, 4.Season, 5.Style, 6.Model, 7.Product Item, 8.Size, 9.Sample Type (FIT/PPS/GMT/MA), 10.Status Sample, 11.Color, 12.Qty, 13.MD Priority, 14.Print/Embro (Y/N), 15.Washing (Y/N), 16.Bounding (Y/N), 17.Created At, 18.Created By.
                      </div>
                    </div>
                  ) : tablePreviewTab === 'DETAIL' ? (
                    <div style={{
                      padding: '7px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(124, 58, 237, 0.08)',
                      border: '1px solid rgba(124, 58, 237, 0.25)',
                      color: '#c084fc',
                      fontSize: '0.73rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}>
                      <Tag size={15} flexShrink={0} />
                      <div>
                        <strong>Tabel B: sample_order_details (20 Field Milestones & Tracking)</strong> — 1.Sample ID Parent (FK), 2.Date Fabric Received, 3.Date Trims Received, 4.Date Embro/Print Send, 5.Date Embro/Print Received, 6.Date Washing Send, 7.Date Washing Received, 8.Date Bounding Send, 9.Date Bounding Received, 10.Plan Pattern Ready, 11.Date Actual Pattern Ready, 12.Plan Cutting, 13.Date Actual Cutting, 14.Plan Sewing Start, 15.Actual Sewing Start, 16.Plan Sewing Finish, 17.Actual Sewing Finish, 18.Actual Submit, 19.Created At, 20.Created By.
                      </div>
                    </div>
                  ) : (
                    <div style={{
                      padding: '7px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(56, 189, 248, 0.05)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-muted)',
                      fontSize: '0.73rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}>
                      <Info size={15} color="var(--primary)" flexShrink={0} />
                      <div>
                        <strong>Preview Gabungan Seluruh Kolom</strong> — Data otomatis dipisahkan ke <strong>table sample_orders (18 field)</strong> dan <strong>table sample_order_details (20 field berelasi)</strong> saat dikirim ke database.
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Data Table Container */}
              <div style={{ 
                flex: 1, 
                overflow: 'auto', 
                border: '1px solid var(--border-subtle)', 
                borderRadius: 'var(--radius-md)', 
                background: 'var(--bg-primary)'
              }}>
                {parsedRows.length === 0 ? (
                  <div style={{ 
                    padding: '60px 20px', 
                    textAlign: 'center', 
                    color: 'var(--text-dim)', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center', 
                    gap: 12 
                  }}>
                    <FileSpreadsheet size={40} strokeWidth={1.2} color="var(--text-dim)" />
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                      Belum Ada Berkas Excel yang Terbaca
                    </div>
                    <div style={{ fontSize: '0.76rem', maxWidth: 420 }}>
                      Silakan unggah berkas Excel (.xlsx) di area atas untuk menampilkan preview tabel data dan memproses penyimpanan ke database.
                    </div>
                  </div>
                ) : filteredRows.length === 0 ? (
                  <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                    Tidak ada baris yang cocok dengan kata kunci pencarian "{searchFilter}".
                  </div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.74rem', textAlign: 'left', whiteSpace: 'nowrap' }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--bg-surface)' }}>
                      {tablePreviewTab === 'HEADER' ? (
                        <tr style={{ borderBottom: '1px solid var(--border-medium)', color: '#38bdf8' }}>
                          <th style={{ padding: '8px 10px', width: 36, textAlign: 'center' }}>#</th>
                          <th style={{ padding: '8px 12px' }}>1. Sample ID</th>
                          <th style={{ padding: '8px 12px' }}>2. Buyer</th>
                          <th style={{ padding: '8px 12px' }}>3. Received SR Date</th>
                          <th style={{ padding: '8px 10px' }}>4. Season</th>
                          <th style={{ padding: '8px 12px' }}>5. Style</th>
                          <th style={{ padding: '8px 12px' }}>6. Model</th>
                          <th style={{ padding: '8px 10px' }}>7. Product Item</th>
                          <th style={{ padding: '8px 10px' }}>8. Size</th>
                          <th style={{ padding: '8px 12px' }}>9. Sample Type</th>
                          <th style={{ padding: '8px 12px' }}>10. Status Sample</th>
                          <th style={{ padding: '8px 10px' }}>11. Color</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>12. Qty</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>13. Priority</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>14. Print/Embro</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>15. Washing</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>16. Bounding</th>
                          <th style={{ padding: '8px 12px' }}>17. Created At</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>18. Created By</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>Aksi</th>
                        </tr>
                      ) : tablePreviewTab === 'DETAIL' ? (
                        <tr style={{ borderBottom: '1px solid var(--border-medium)', color: '#c084fc' }}>
                          <th style={{ padding: '8px 10px', width: 36, textAlign: 'center' }}>#</th>
                          <th style={{ padding: '8px 12px' }}>1. Sample ID Parent (FK)</th>
                          <th style={{ padding: '8px 12px' }}>2. Fabric Received</th>
                          <th style={{ padding: '8px 12px' }}>3. Trims Received</th>
                          <th style={{ padding: '8px 12px' }}>4. Embro/Print Send</th>
                          <th style={{ padding: '8px 12px' }}>5. Embro/Print Rcvd</th>
                          <th style={{ padding: '8px 12px' }}>6. Washing Send</th>
                          <th style={{ padding: '8px 12px' }}>7. Washing Rcvd</th>
                          <th style={{ padding: '8px 12px' }}>8. Bounding Send</th>
                          <th style={{ padding: '8px 12px' }}>9. Bounding Rcvd</th>
                          <th style={{ padding: '8px 12px' }}>10. Plan Pattern</th>
                          <th style={{ padding: '8px 12px' }}>11. Act Pattern</th>
                          <th style={{ padding: '8px 12px' }}>12. Plan Cutting</th>
                          <th style={{ padding: '8px 12px' }}>13. Act Cutting</th>
                          <th style={{ padding: '8px 12px' }}>14. Plan Sew Start</th>
                          <th style={{ padding: '8px 12px' }}>15. Act Sew Start</th>
                          <th style={{ padding: '8px 12px' }}>16. Plan Sew Finish</th>
                          <th style={{ padding: '8px 12px' }}>17. Act Sew Finish</th>
                          <th style={{ padding: '8px 12px' }}>18. Actual Submit</th>
                          <th style={{ padding: '8px 12px' }}>19. Created At</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>20. Created By</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>Aksi</th>
                        </tr>
                      ) : (
                        <tr style={{ borderBottom: '1px solid var(--border-medium)', color: 'var(--text-muted)' }}>
                          <th style={{ padding: '8px 10px', width: 36, textAlign: 'center' }}>#</th>
                          <th style={{ padding: '8px 12px' }}>Sample Type</th>
                          <th style={{ padding: '8px 12px' }}>Status</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>Priority</th>
                          <th style={{ padding: '8px 12px' }}>Buyer</th>
                          <th style={{ padding: '8px 12px' }}>Style</th>
                          <th style={{ padding: '8px 12px' }}>Model</th>
                          <th style={{ padding: '8px 10px' }}>Item</th>
                          <th style={{ padding: '8px 10px' }}>Season</th>
                          <th style={{ padding: '8px 10px' }}>Size / Warna</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>Qty</th>
                          <th style={{ padding: '8px 12px' }}>X-FTY</th>
                          <th style={{ padding: '8px 12px' }}>PCD Date</th>
                          <th style={{ padding: '8px 12px' }}>PLD</th>
                          <th style={{ padding: '8px 12px' }}>Received SR</th>
                          <th style={{ padding: '8px 10px' }}>RM Fabric</th>
                          <th style={{ padding: '8px 10px' }}>RM Trim</th>
                          <th style={{ padding: '8px 10px' }}>Print / Embro</th>
                          <th style={{ padding: '8px 10px' }}>Wash</th>
                          <th style={{ padding: '8px 10px' }}>Bounding</th>
                          <th style={{ padding: '8px 12px' }}>Pattern (Plan / Act)</th>
                          <th style={{ padding: '8px 12px' }}>Cut (Plan / Act)</th>
                          <th style={{ padding: '8px 12px' }}>Sewing (Plan / Act)</th>
                          <th style={{ padding: '8px 12px' }}>Wash-QC</th>
                          <th style={{ padding: '8px 12px' }}>Sending Target</th>
                          <th style={{ padding: '8px 12px' }}>Operator</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>Created By</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center' }}>Aksi</th>
                        </tr>
                      )}
                    </thead>
                    <tbody>
                      {paginatedRows.map((r, rowIdx) => {
                        const actualIdx = (currentPage - 1) * pageSize + rowIdx;
                        const badgeStyle = getStageBadgeStyle(r.status_sample || r.status);
                        const orderHdr = r.sample_order || r;
                        const orderDtl = r.sample_order_detail || r;

                        return (
                          <tr 
                            key={r.id || actualIdx}
                            style={{ 
                              borderBottom: '1px solid var(--border-subtle)',
                              background: rowIdx % 2 === 0 ? 'rgba(255, 255, 255, 0.01)' : 'transparent',
                              transition: 'background 100ms ease'
                            }}
                          >
                            <td style={{ padding: '8px 10px', textAlign: 'center', color: 'var(--text-dim)', fontWeight: 600 }}>
                              {actualIdx + 1}
                            </td>

                            {tablePreviewTab === 'HEADER' ? (
                              <>
                                <td style={{ padding: '8px 12px', fontFamily: 'monospace', fontWeight: 700, color: '#38bdf8' }}>
                                  {orderHdr.sample_id}
                                </td>
                                <td style={{ padding: '8px 12px', fontWeight: 600, color: 'var(--text-main)' }}>
                                  {orderHdr.buyer || r.buyer_name}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderHdr.received_sr_date || r.received_sr || '-'}
                                </td>
                                <td style={{ padding: '8px 10px', color: 'var(--text-dim)' }}>
                                  {orderHdr.season || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', fontWeight: 700, color: 'var(--primary)' }}>
                                  {orderHdr.style}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderHdr.model || '-'}
                                </td>
                                <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--primary)' }}>
                                  {orderHdr.product_item || r.product_item || 'PANT'}
                                </td>
                                <td style={{ padding: '8px 10px', fontWeight: 600, color: 'var(--text-main)' }}>
                                  {orderHdr.size}
                                </td>
                                <td style={{ padding: '8px 12px' }}>
                                  <span style={{
                                    display: 'inline-block',
                                    padding: '2px 8px',
                                    borderRadius: 'var(--radius-full)',
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    background: 'rgba(99, 102, 241, 0.16)',
                                    color: '#a5b4fc',
                                    border: '1px solid rgba(99, 102, 241, 0.35)'
                                  }}>
                                    {(orderHdr.sample_type || r.sample_type || '1ST_FIT').replace(/_/g, ' ')}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 12px' }}>
                                  <span style={{ 
                                    display: 'inline-block',
                                    padding: '2px 8px', 
                                    borderRadius: 'var(--radius-full)', 
                                    fontSize: '0.68rem', 
                                    fontWeight: 700, 
                                    background: badgeStyle.bg, 
                                    color: badgeStyle.color,
                                    border: `1px solid ${badgeStyle.border}`
                                  }}>
                                    {orderHdr.status_sample || r.status}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 10px', color: 'var(--text-main)' }}>
                                  {orderHdr.color}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                                  {orderHdr.qty}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                  <span className={`priority-chip p${orderHdr.md_priority_level || r.md_priority_level || 2}`}>
                                    P{orderHdr.md_priority_level || r.md_priority_level || 2}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                  {orderHdr.print_embro ? (
                                    <span style={{ color: '#c084fc', fontWeight: 700 }}>YES</span>
                                  ) : (
                                    <span style={{ color: 'var(--text-dim)' }}>NO</span>
                                  )}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                  {orderHdr.washing ? (
                                    <span style={{ color: '#22d3ee', fontWeight: 700 }}>YES</span>
                                  ) : (
                                    <span style={{ color: 'var(--text-dim)' }}>NO</span>
                                  )}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                  {orderHdr.bounding ? (
                                    <span style={{ color: '#f59e0b', fontWeight: 700 }}>YES</span>
                                  ) : (
                                    <span style={{ color: 'var(--text-dim)' }}>NO</span>
                                  )}
                                </td>
                                <td style={{ padding: '8px 12px', fontSize: '0.68rem', color: 'var(--text-dim)' }}>
                                  {(orderHdr.created_at || '').slice(0, 10)}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                  <span style={{ 
                                    display: 'inline-block',
                                    padding: '2px 7px', 
                                    borderRadius: 'var(--radius-full)', 
                                    fontSize: '0.65rem', 
                                    fontWeight: 700, 
                                    background: 'rgba(56, 189, 248, 0.15)', 
                                    color: '#38bdf8' 
                                  }}>
                                    {orderHdr.created_by || 'upload'}
                                  </span>
                                </td>
                              </>
                            ) : tablePreviewTab === 'DETAIL' ? (
                              <>
                                <td style={{ padding: '8px 12px', fontFamily: 'monospace', fontWeight: 700, color: '#c084fc' }}>
                                  {orderDtl.sample_id}
                                </td>
                                <td style={{ padding: '8px 12px', color: orderDtl.date_fabric_received ? 'var(--status-safe)' : 'var(--text-dim)' }}>
                                  {orderDtl.date_fabric_received || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: orderDtl.date_trims_received ? 'var(--status-safe)' : 'var(--text-dim)' }}>
                                  {orderDtl.date_trims_received || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderDtl.date_embro_print_send || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderDtl.date_embro_print_received || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderDtl.date_washing_send || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderDtl.date_washing_received || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderDtl.date_bounding_send || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderDtl.date_bounding_received || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderDtl.plan_pattern_ready || r.plan_pattern_date || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: orderDtl.date_actual_pattern_ready ? 'var(--status-safe)' : 'var(--text-dim)' }}>
                                  {orderDtl.date_actual_pattern_ready || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderDtl.plan_cutting || r.plan_cutting_date || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: orderDtl.date_actual_cutting ? 'var(--status-safe)' : 'var(--text-dim)' }}>
                                  {orderDtl.date_actual_cutting || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderDtl.plan_sewing_start || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: orderDtl.actual_sewing_start ? 'var(--status-safe)' : 'var(--text-dim)' }}>
                                  {orderDtl.actual_sewing_start || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {orderDtl.plan_sewing_finish || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: orderDtl.actual_sewing_finish ? 'var(--status-safe)' : 'var(--text-dim)' }}>
                                  {orderDtl.actual_sewing_finish || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', fontWeight: 600, color: orderDtl.actual_submit ? 'var(--status-safe)' : 'var(--text-muted)' }}>
                                  {orderDtl.actual_submit || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', fontSize: '0.68rem', color: 'var(--text-dim)' }}>
                                  {(orderDtl.created_at || '').slice(0, 10)}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                  <span style={{ 
                                    display: 'inline-block',
                                    padding: '2px 7px', 
                                    borderRadius: 'var(--radius-full)', 
                                    fontSize: '0.65rem', 
                                    fontWeight: 700, 
                                    background: 'rgba(192, 132, 252, 0.15)', 
                                    color: '#c084fc' 
                                  }}>
                                    {orderDtl.created_by || 'upload'}
                                  </span>
                                </td>
                              </>
                            ) : (
                              /* Combined Operational Columns */
                              <>
                                <td style={{ padding: '8px 12px' }}>
                                  <span style={{
                                    display: 'inline-block',
                                    padding: '2px 8px',
                                    borderRadius: 'var(--radius-full)',
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    background: 'rgba(99, 102, 241, 0.16)',
                                    color: '#a5b4fc',
                                    border: '1px solid rgba(99, 102, 241, 0.35)'
                                  }}>
                                    {(r.sample_type || '1ST_FIT').replace(/_/g, ' ')}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 12px' }}>
                                  <span style={{ 
                                    display: 'inline-block',
                                    padding: '2px 8px', 
                                    borderRadius: 'var(--radius-full)', 
                                    fontSize: '0.68rem', 
                                    fontWeight: 700, 
                                    background: badgeStyle.bg, 
                                    color: badgeStyle.color,
                                    border: `1px solid ${badgeStyle.border}`
                                  }}>
                                    {r.status}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                  <span className={`priority-chip p${r.md_priority_level || 2}`}>
                                    P{r.md_priority_level || 2}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 12px', fontWeight: 600, color: 'var(--text-main)' }}>
                                  {r.buyer_name}
                                </td>
                                <td style={{ padding: '8px 12px', fontWeight: 700, color: 'var(--primary)' }}>
                                  {r.style}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {r.model || '-'}
                                </td>
                                <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--primary)' }}>
                                  {r.product_item || 'PANT'}
                                </td>
                                <td style={{ padding: '8px 10px', color: 'var(--text-dim)' }}>
                                  {r.season || '-'}
                                </td>
                                <td style={{ padding: '8px 10px' }}>
                                  <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{r.size}</span>
                                  <span style={{ color: 'var(--text-dim)', marginLeft: 6 }}>• {r.color}</span>
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                                  {r.qty}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {r.x_fty_date || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {r.pcd_date || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {r.pld_date || '-'}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {r.received_sr || '-'}
                                </td>
                                <td style={{ padding: '8px 10px' }}>
                                  <span style={{
                                    padding: '1px 6px',
                                    borderRadius: 4,
                                    fontSize: '0.66rem',
                                    fontWeight: 700,
                                    background: r.is_fabric_received ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                    color: r.is_fabric_received ? 'var(--status-safe)' : 'var(--status-danger)'
                                  }}>
                                    {r.is_fabric_received ? 'READY' : 'NOT READY'}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 10px' }}>
                                  <span style={{
                                    padding: '1px 6px',
                                    borderRadius: 4,
                                    fontSize: '0.66rem',
                                    fontWeight: 700,
                                    background: r.trim_status === 'RECEIVED' 
                                      ? 'rgba(16, 185, 129, 0.15)' 
                                      : r.trim_status === 'PARTIAL' 
                                        ? 'rgba(245, 158, 11, 0.15)' 
                                        : 'rgba(239, 68, 68, 0.15)',
                                    color: r.trim_status === 'RECEIVED' 
                                      ? 'var(--status-safe)' 
                                      : r.trim_status === 'PARTIAL' 
                                        ? 'var(--status-warning)' 
                                        : 'var(--status-danger)'
                                  }}>
                                    {r.trim_status}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 10px' }}>
                                  {r.has_print_embro ? (
                                    <span style={{ color: '#c084fc', fontWeight: 600 }}>YES</span>
                                  ) : (
                                    <span style={{ color: 'var(--text-dim)' }}>NO</span>
                                  )}
                                </td>
                                <td style={{ padding: '8px 10px' }}>
                                  {r.has_washing || r.washing ? (
                                    <span style={{ color: '#22d3ee', fontWeight: 600 }}>YES</span>
                                  ) : (
                                    <span style={{ color: 'var(--text-dim)' }}>NO</span>
                                  )}
                                </td>
                                <td style={{ padding: '8px 10px' }}>
                                  {r.has_bounding || r.bounding ? (
                                    <span style={{ color: '#f59e0b', fontWeight: 600 }}>YES</span>
                                  ) : (
                                    <span style={{ color: 'var(--text-dim)' }}>NO</span>
                                  )}
                                </td>
                                <td style={{ padding: '8px 12px', fontSize: '0.7rem' }}>
                                  <div>{r.plan_pattern_date || '-'}</div>
                                  {r.actual_pattern_date && (
                                    <div style={{ color: 'var(--accent-emerald)', fontSize: '0.65rem' }}>✓ {r.actual_pattern_date}</div>
                                  )}
                                </td>
                                <td style={{ padding: '8px 12px', fontSize: '0.7rem' }}>
                                  <div>{r.plan_cutting_date || '-'}</div>
                                  {r.actual_cutting && (
                                    <div style={{ color: 'var(--accent-emerald)', fontSize: '0.65rem' }}>✓ {r.actual_cutting}</div>
                                  )}
                                </td>
                                <td style={{ padding: '8px 12px', fontSize: '0.7rem' }}>
                                  <div>{r.plan_sewing_start || '-'}</div>
                                  {r.actual_sewing_start && (
                                    <div style={{ color: 'var(--accent-emerald)', fontSize: '0.65rem' }}>✓ Start: {r.actual_sewing_start}</div>
                                  )}
                                </td>
                                <td style={{ padding: '8px 12px', fontSize: '0.7rem' }}>
                                  <div>{r.plan_qc_date || '-'}</div>
                                  {r.actual_qc_date && (
                                    <div style={{ color: 'var(--accent-emerald)', fontSize: '0.65rem' }}>✓ {r.actual_qc_date}</div>
                                  )}
                                </td>
                                <td style={{ padding: '8px 12px', fontSize: '0.7rem' }}>
                                  <div style={{ fontWeight: 600 }}>{r.target_submit_due_date || r.plan_delivery_date || '-'}</div>
                                  {r.actual_sample_submit && (
                                    <div style={{ color: 'var(--accent-emerald)', fontSize: '0.65rem' }}>✓ Kirim: {r.actual_sample_submit}</div>
                                  )}
                                </td>
                                <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                                  {r.operator_name || '-'}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                  <span style={{ 
                                    display: 'inline-block',
                                    padding: '2px 8px', 
                                    borderRadius: 'var(--radius-full)', 
                                    fontSize: '0.66rem', 
                                    fontWeight: 700, 
                                    background: 'rgba(56, 189, 248, 0.15)', 
                                    color: '#38bdf8',
                                    border: '1px solid rgba(56, 189, 248, 0.3)'
                                  }}>
                                    {r.created_by || 'upload'}
                                  </span>
                                </td>
                              </>
                            )}

                            {/* Delete Action */}
                            <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(actualIdx)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: 'var(--status-danger)',
                                  cursor: 'pointer',
                                  padding: 4,
                                  opacity: 0.7,
                                  transition: 'opacity 100ms ease'
                                }}
                                onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                                onMouseLeave={e => e.currentTarget.style.opacity = '0.7'}
                                title="Hapus baris dari daftar impor"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Pagination Controls */}
              {parsedRows.length > pageSize && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, fontSize: '0.74rem', color: 'var(--text-dim)', flexShrink: 0 }}>
                  <div>
                    Menampilkan {Math.min((currentPage - 1) * pageSize + 1, filteredRows.length)} - {Math.min(currentPage * pageSize, filteredRows.length)} dari {filteredRows.length} order
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      style={{ fontSize: '0.7rem', padding: '3px 8px' }}
                    >
                      Sebelumnya
                    </button>
                    <span style={{ padding: '4px 8px', fontWeight: 600, color: 'var(--text-main)' }}>
                      Hal {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      style={{ fontSize: '0.7rem', padding: '3px 8px' }}
                    >
                      Berikutnya
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Footer Actions ("lalu proses entry ke database 2 tabel") */}
            <div style={{ 
              padding: '12px 24px', 
              borderTop: '1px solid var(--border-subtle)', 
              background: 'var(--bg-primary)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              flexShrink: 0 
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    color: replaceExisting ? '#fca5a5' : 'var(--text-main)',
                    background: replaceExisting ? 'rgba(239, 68, 68, 0.14)' : 'rgba(255, 255, 255, 0.03)',
                    border: replaceExisting ? '1px solid rgba(239, 68, 68, 0.45)' : '1px solid var(--border-medium)',
                    padding: '6px 10px',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    disabled={isSaving}
                    onChange={(e) => {
                      const nextChecked = e.target.checked;
                      setReplaceExisting(nextChecked);
                      if (parsedRows.length > 0) {
                        setParsedRows(prev =>
                          enrichBulkSamplesWithAutoPlan(prev, nextChecked ? [] : sampleOrders, operators, holidays)
                        );
                      }
                    }}
                    style={{ accentColor: '#ef4444', width: 15, height: 15, cursor: 'pointer' }}
                  />
                  <span>Kosongkan semua data Sample Orders lama di Supabase sebelum simpan (Replace All)</span>
                </label>
                <div style={{ fontSize: '0.71rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Database size={13} color="var(--primary)" />
                  <span>Tanggal Plan dihitung otomatis oleh formula leadtime sistem & disimpan batch cepat ke <strong>sample_orders</strong> + <strong>sample_order_details</strong>.</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleClose}
                  disabled={isSaving}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSaveBulkOrders}
                  disabled={parsedRows.length === 0 || isSaving}
                  style={{
                    minWidth: 230,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: replaceExisting ? 'linear-gradient(135deg, #ef4444, #dc2626)' : undefined
                  }}
                >
                  {isSaving ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      <span>{replaceExisting ? 'Mengosongkan & Menyimpan...' : 'Menyimpan ke Database...'}</span>
                    </>
                  ) : (
                    <>
                      <Database size={15} />
                      <span>
                        {replaceExisting ? 'Kosongkan & Upload ' : 'Simpan '}
                        {parsedRows.length > 0 ? `(${parsedRows.length}) ` : ''}Order
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
