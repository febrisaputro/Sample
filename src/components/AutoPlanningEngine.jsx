import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, 
  Clock, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  Users, 
  Sliders, 
  ArrowRight, 
  ChevronLeft, 
  ChevronRight, 
  CalendarDays, 
  UploadCloud, 
  Check, 
  X, 
  Edit2, 
  Shirt, 
  Package, 
  Sparkles, 
  Info,
  CalendarCheck2,
  SlidersHorizontal,
  Search,
  Filter,
  Zap,
  RefreshCw,
  RotateCcw
} from 'lucide-react';

import { 
  getWorkingDaysInMonth, 
  calculateSampleSchedule,
  calculateFleetSampleSchedules,
  calculateDailyOperatorLoad,
  isSamplePendingSubmit,
  getAvailableOperatorsCount,
  getEffectiveOperatorCapacity,
  extractSampleOperatorNames,
  cleanPlanDateStr,
  formatDateKey,
  formatShortDateWithDay
} from '../utils/workingDays';

import HolidayManagerModal from './HolidayManagerModal';

export default function AutoPlanningEngine({ 
  sampleOrders = [],
  allSampleOrders = null,
  operators = [], 
  holidays = [],
  onSelectSample = null,
  onUpdatePlanning,
  onReplanSettingStart,
  onSyncForecastPcd,
  onAddHoliday,
  onDeleteHoliday,
  onSeedDefaultHolidays,
  onOpenSimulation
}) {
  // Calendar month & year navigation states
  const now = new Date();
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(now.getMonth()); // 0-11

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'WASHING' | 'NON_WASHING' | 'DELAYED'
  // Default 'PENDING' -> Tampilkan data pada table berdasarkan sample yang belum kirim/submit
  const [submissionFilter, setSubmissionFilter] = useState('PENDING'); // 'PENDING' | 'SUBMITTED' | 'ALL'

  // Draft input state for Setting Start date column.
  // Tanggal yang diketik/dipilih TIDAK langsung dihitung ulang; baru dieksekusi saat tombol "Replan" diklik.
  const [settingStartDrafts, setSettingStartDrafts] = useState({});
  const [isReplanning, setIsReplanning] = useState(false);
  const [replanResultMsg, setReplanResultMsg] = useState(null); // { type: 'success' | 'error', text }

  // Full sample source for factory-wide operator capacity scheduling
  const fleetOrdersSource = useMemo(() => {
    return Array.isArray(allSampleOrders) && allSampleOrders.length >= sampleOrders.length
      ? allSampleOrders
      : sampleOrders;
  }, [allSampleOrders, sampleOrders]);

  // Total kapasitas operator available terdaftar
  const availableOperatorsCount = useMemo(() => getAvailableOperatorsCount(operators), [operators]);
  const totalActiveOperators = useMemo(() => getEffectiveOperatorCapacity(operators), [operators]);

  // Modals
  const [holidayModalOpen, setHolidayModalOpen] = useState(false);
  const [sewingModalSample, setSewingModalSample] = useState(null);
  const [sewingForm, setSewingForm] = useState({
    useCustom: false,
    ops: 1,
    prod: 0.8,
    manualDays: 4,
    assignedOperators: [],
    customOperatorInput: ''
  });

  // Helper: tanggal Setting Start efektif (prioritas manual setting_start_date, fallback actual_sewing_start)
  const getEffectiveSavedStart = (sample) =>
    cleanPlanDateStr(sample?.setting_start_date) || cleanPlanDateStr(sample?.actual_sewing_start) || '';

  // Quick edit due date modal
  const [quickEditSample, setQuickEditSample] = useState(null);
  const [quickDueDate, setQuickDueDate] = useState('');
  const [quickPcdDate, setQuickPcdDate] = useState('');

  // Forecast Planning Upload Modal State
  const [forecastModalOpen, setForecastModalOpen] = useState(false);
  const [forecastInputText, setForecastInputText] = useState('');
  const [parsedForecastList, setParsedForecastList] = useState([]);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState('');

  // Generate working day columns (Monday - Friday only, skipping Saturdays & Sundays)
  const workingDays = getWorkingDaysInMonth(currentYear, currentMonth, holidays);

  // Month navigation handlers
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const handleResetCurrentMonth = () => {
    const today = new Date();
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
  };

  // Open sewing parameter configuration modal (pre-fill operator dari tabel sample_orders)
  const handleOpenSewingModal = (sample) => {
    setSewingModalSample(sample);
    const isCustom = Boolean(sample.use_custom_sewing);
    const opInfo = extractSampleOperatorNames(sample, operators);
    const initialOps = isCustom
      ? Math.max(1, Number(sample.sewing_operators || sample.allocated_operators || opInfo.count || 1))
      : Math.max(1, opInfo.count || 1);
    setSewingForm({
      useCustom: isCustom,
      ops: initialOps,
      prod: isCustom
        ? Number(sample.sewing_productivity || sample.target_productivity_per_op_day || 0.8)
        : 0.8,
      manualDays: 4, // Ketentuan: Default lama sewing 4 hari
      assignedOperators: opInfo.names,
      customOperatorInput: ''
    });
  };

  const handleToggleSewingOperator = (opName) => {
    const cleanName = String(opName || '').trim();
    if (!cleanName) return;
    setSewingForm(prev => {
      const exists = prev.assignedOperators.some(n => n.toLowerCase() === cleanName.toLowerCase());
      const nextAssigned = exists
        ? prev.assignedOperators.filter(n => n.toLowerCase() !== cleanName.toLowerCase())
        : [...prev.assignedOperators, cleanName];
      return {
        ...prev,
        assignedOperators: nextAssigned,
        ops: nextAssigned.length > 0 ? nextAssigned.length : prev.ops
      };
    });
  };

  const handleAddCustomSewingOperator = () => {
    const cleanName = String(sewingForm.customOperatorInput || '').trim();
    if (!cleanName) return;
    setSewingForm(prev => {
      const exists = prev.assignedOperators.some(n => n.toLowerCase() === cleanName.toLowerCase());
      const nextAssigned = exists ? prev.assignedOperators : [...prev.assignedOperators, cleanName];
      return {
        ...prev,
        assignedOperators: nextAssigned,
        ops: nextAssigned.length > 0 ? nextAssigned.length : prev.ops,
        customOperatorInput: ''
      };
    });
  };

  // Save Setting Start date (if filled -> follow Setting Start; if cleared -> follow default auto-planning)
  const handleSaveSettingStart = (sample, rawDateOrNull) => {
    if (!sample || !onUpdatePlanning) return;
    const normalizedDate = rawDateOrNull && String(rawDateOrNull).trim() ? String(rawDateOrNull).trim() : null;
    if ((sample.setting_start_date || null) === normalizedDate) return;

    const updatedFleet = fleetOrdersSource.map(s =>
      s.sample_id === sample.sample_id ? { ...s, setting_start_date: normalizedDate } : s
    );
    const { schedulesMap } = calculateFleetSampleSchedules(updatedFleet, holidays, totalActiveOperators);
    const newSchedule = schedulesMap[sample.sample_id] || calculateSampleSchedule(
      { ...sample, setting_start_date: normalizedDate },
      holidays
    );

    onUpdatePlanning(sample.sample_id, {
      setting_start_date: normalizedDate,
      plan_pattern_ready: newSchedule.patternDate,
      plan_pattern_date: newSchedule.patternDate,
      plan_cutting: newSchedule.cuttingDate,
      plan_cutting_date: newSchedule.cuttingDate,
      plan_sewing_start: newSchedule.sewingStartDate,
      plan_sewing_finish: newSchedule.sewingFinishDate,
      plan_washing_send: newSchedule.washingSendDate,
      plan_washing_receive: newSchedule.washingReceiveDate,
      plan_delivery_date: newSchedule.deliveryDate,
      planned_start_date: newSchedule.sewingStartDate,
      estimated_finish_date: newSchedule.deliveryDate,
      pcd_risk_status: newSchedule.riskStatus
    });
  };

  const clearSettingStartDraft = (sampleId) => {
    setSettingStartDrafts(prev => {
      if (prev[sampleId] === undefined) return prev;
      const next = { ...prev };
      delete next[sampleId];
      return next;
    });
  };

  // Input Setting Start hanya mengubah draft (belum dihitung ulang sampai tombol Replan diklik)
  const handleSettingStartInputChange = (sample, rawVal) => {
    const sampleId = sample.sample_id;
    const savedVal = getEffectiveSavedStart(sample);
    const nextVal = rawVal || '';
    if (nextVal === savedVal) {
      clearSettingStartDraft(sampleId);
      return;
    }
    setSettingStartDrafts(prev => ({ ...prev, [sampleId]: nextVal }));
  };

  const handleSettingStartInputBlur = () => {
    // Sengaja tidak auto-save: eksekusi dilakukan via tombol Replan
  };

  const isValidSettingStartDraft = (val) => {
    if (val === '') return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
    const yr = parseInt(val.slice(0, 4), 10);
    return yr >= 2020 && yr <= 2099;
  };

  // Daftar draft Setting Start yang berbeda dari data tersimpan (menunggu Replan)
  const pendingSettingStartIds = useMemo(() => {
    return Object.keys(settingStartDrafts).filter(id => {
      const sample = fleetOrdersSource.find(s => s.sample_id === id);
      if (!sample) return false;
      return getEffectiveSavedStart(sample) !== settingStartDrafts[id];
    });
  }, [settingStartDrafts, fleetOrdersSource]);

  const handleDiscardSettingStartDrafts = () => {
    setSettingStartDrafts({});
    setReplanResultMsg(null);
  };

  // REPLAN: eksekusi perhitungan ulang jadwal berdasarkan tanggal Setting Start yang di-set manual
  // onlySampleId -> replan hanya 1 baris; tanpa argumen -> replan semua draft (atau hitung ulang semua jika tidak ada draft)
  const handleExecuteReplan = async (onlySampleId = null) => {
    const targetIds = onlySampleId ? [onlySampleId] : pendingSettingStartIds;

    const invalidIds = targetIds.filter(id => !isValidSettingStartDraft(settingStartDrafts[id] ?? ''));
    if (invalidIds.length > 0) {
      setReplanResultMsg({
        type: 'error',
        text: `Format tanggal Setting Start tidak valid untuk: ${invalidIds.join(', ')}. Gunakan tanggal tahun 2020-2099.`
      });
      return;
    }

    const settingStartMap = {};
    for (const id of targetIds) {
      const draft = settingStartDrafts[id] ?? '';
      settingStartMap[id] = draft === '' ? null : draft;
    }

    setIsReplanning(true);
    try {
      let result = null;
      if (onReplanSettingStart) {
        result = await onReplanSettingStart(settingStartMap);
      } else {
        // Fallback: simpan satu per satu melalui onUpdatePlanning
        for (const id of Object.keys(settingStartMap)) {
          const sample = fleetOrdersSource.find(s => s.sample_id === id);
          if (sample) handleSaveSettingStart(sample, settingStartMap[id]);
        }
        result = { appliedCount: Object.keys(settingStartMap).length, movedCount: 0 };
      }

      setSettingStartDrafts(prev => {
        const next = { ...prev };
        for (const id of targetIds) delete next[id];
        return next;
      });

      const applied = result?.appliedCount ?? targetIds.length;
      const moved = result?.movedCount ?? 0;
      setReplanResultMsg({
        type: 'success',
        text: applied > 0
          ? `Replan selesai: ${applied} Setting Start diterapkan • ${moved} order jadwal SEW/KIRIM ter-update (menyesuaikan ${totalActiveOperators} operator available).`
          : `Replan selesai: seluruh jadwal dihitung ulang • ${moved} order ter-update (menyesuaikan ${totalActiveOperators} operator available).`
      });
    } catch (err) {
      setReplanResultMsg({ type: 'error', text: 'Replan gagal: ' + (err?.message || err) });
    } finally {
      setIsReplanning(false);
    }
  };

  // Auto-hide pesan hasil replan
  useEffect(() => {
    if (!replanResultMsg) return undefined;
    const t = setTimeout(() => setReplanResultMsg(null), 7000);
    return () => clearTimeout(t);
  }, [replanResultMsg]);

  // Save sewing parameter configuration & assigned operator(s)
  const handleSaveSewingConfig = (e) => {
    e.preventDefault();
    if (!sewingModalSample) return;

    const qty = Number(sewingModalSample.qty) || 1;
    const isCustom = Boolean(sewingForm.useCustom);
    const assignedNames = Array.isArray(sewingForm.assignedOperators) ? sewingForm.assignedOperators : [];
    const assignedAssignments = assignedNames.map(name => {
      const matched = operators.find(o => o.name && o.name.toLowerCase() === name.toLowerCase());
      return {
        operator_id: matched?.operator_id || matched?.id || null,
        name: matched?.name || name,
        operator_name: matched?.name || name
      };
    });
    const operatorNameStr = assignedNames.length > 0 ? assignedNames.join(', ') : null;

    // Ketentuan:
    // Default: 4 hari kerja, jumlah operator mengikuti operator yang sudah di-assign (min 1).
    // Formula: ops diset secara manual, durasi = ceil(qty / (ops * prod)).
    const ops = isCustom
      ? Math.max(1, Number(sewingForm.ops) || assignedNames.length || 1)
      : Math.max(1, assignedNames.length || 1);
    const prod = Math.max(0.1, Number(sewingForm.prod) || 0.8);
    const calculatedDays = Math.max(1, Math.ceil(qty / (ops * prod)));
    const finalSewingDays = isCustom ? calculatedDays : 4;

    // Recompute schedule with new parameter & operator capacity
    const updatedMock = {
      ...sewingModalSample,
      operator_name: operatorNameStr,
      operator_count: assignedNames.length,
      operator_assignments: assignedAssignments,
      use_custom_sewing: isCustom,
      sewing_operators: ops,
      sewing_productivity: prod,
      sewing_lead_time_days: finalSewingDays
    };

    const updatedFleet = fleetOrdersSource.map(s =>
      s.sample_id === sewingModalSample.sample_id ? updatedMock : s
    );
    const { schedulesMap } = calculateFleetSampleSchedules(updatedFleet, holidays, totalActiveOperators);
    const newSchedule = schedulesMap[sewingModalSample.sample_id] || calculateSampleSchedule(updatedMock, holidays);

    onUpdatePlanning(sewingModalSample.sample_id, {
      operator_name: operatorNameStr,
      operator_count: assignedNames.length,
      operator_assignments: assignedAssignments,
      use_custom_sewing: isCustom,
      sewing_operators: ops,
      sewing_productivity: prod,
      sewing_lead_time_days: finalSewingDays,
      allocated_operators: ops,
      target_productivity_per_op_day: prod,
      calculated_require_days: finalSewingDays,
      plan_pattern_ready: newSchedule.patternDate,
      plan_pattern_date: newSchedule.patternDate,
      plan_cutting: newSchedule.cuttingDate,
      plan_cutting_date: newSchedule.cuttingDate,
      plan_sewing_start: newSchedule.sewingStartDate,
      plan_sewing_finish: newSchedule.sewingFinishDate,
      plan_washing_send: newSchedule.washingSendDate,
      plan_washing_receive: newSchedule.washingReceiveDate,
      plan_delivery_date: newSchedule.deliveryDate,
      planned_start_date: newSchedule.sewingStartDate,
      estimated_finish_date: newSchedule.deliveryDate,
      pcd_risk_status: newSchedule.riskStatus
    });

    setSewingModalSample(null);
  };

  // Quick edit due date
  const handleOpenQuickEdit = (sample) => {
    setQuickEditSample(sample);
    setQuickDueDate(sample.target_submit_due_date || '');
    setQuickPcdDate(sample.pcd_date || '');
  };

  const handleSaveQuickEdit = (e) => {
    e.preventDefault();
    if (!quickEditSample) return;

    const targetDue = quickDueDate || null;
    const effectiveTarget = targetDue || quickPcdDate || null;
    const schedule = fleetSchedules.schedulesMap[quickEditSample.sample_id] || calculateSampleSchedule(quickEditSample, holidays);
    const isDelayed = Boolean(effectiveTarget && schedule.deliveryDate > effectiveTarget);

    onUpdatePlanning(quickEditSample.sample_id, {
      target_submit_due_date: targetDue,
      pcd_date: quickPcdDate || null,
      pcd_risk_status: isDelayed ? 'DELAYED' : (effectiveTarget && schedule.deliveryDate === effectiveTarget ? 'AT_RISK' : 'SAFE_ON_TIME')
    });
    setQuickEditSample(null);
  };

  // Forecast PCD upload parser
  const handleParseForecast = (rawText) => {
    setForecastInputText(rawText);
    setUploadSuccessMsg('');
    if (!rawText.trim()) {
      setParsedForecastList([]);
      return;
    }

    const lines = rawText.trim().split(/\r?\n/);
    const results = [];

    for (const line of lines) {
      if (!line.trim()) continue;
      const lower = line.toLowerCase();
      if (lower.includes('style') && (lower.includes('pcd') || lower.includes('date'))) continue;

      const parts = line.split(/[,\t;]+/).map(s => s.trim());
      if (parts.length >= 2) {
        const styleOrId = parts[0];
        let pcdVal = '';
        let dueVal = '';

        for (let i = 1; i < parts.length; i++) {
          const val = parts[i];
          if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
            if (!pcdVal) pcdVal = val;
            else if (!dueVal) dueVal = val;
          }
        }
        if (!pcdVal && parts[1]) pcdVal = parts[1];

        const matched = sampleOrders.find(s => 
          s.style.toLowerCase() === styleOrId.toLowerCase() ||
          s.sample_id.toLowerCase() === styleOrId.toLowerCase()
        );

        results.push({
          raw_style: styleOrId,
          forecast_pcd: pcdVal,
          forecast_due: dueVal,
          matched_sample: matched || null
        });
      }
    }
    setParsedForecastList(results);
  };

  const handleExecuteForecastSync = () => {
    const matchedItems = parsedForecastList
      .filter(item => item.matched_sample && item.forecast_pcd)
      .map(item => ({
        sample_id: item.matched_sample.sample_id,
        style: item.matched_sample.style,
        pcd_date: item.forecast_pcd,
        target_submit_due_date: item.forecast_due || item.matched_sample.target_submit_due_date
      }));

    if (matchedItems.length === 0) {
      alert('Tidak ada item forecast yang cocok dengan sample order aktif.');
      return;
    }

    if (onSyncForecastPcd) {
      onSyncForecastPcd(matchedItems);
    }
    setUploadSuccessMsg(`Berhasil menyinkronkan PCD untuk ${matchedItems.length} sample order!`);
    setTimeout(() => {
      setForecastModalOpen(false);
      setForecastInputText('');
      setParsedForecastList([]);
      setUploadSuccessMsg('');
    }, 1500);
  };

  // Pemisahan dataset sample yang belum kirim vs sudah kirim
  const unsubmittedSamples = useMemo(() => {
    return sampleOrders.filter(isSamplePendingSubmit);
  }, [sampleOrders]);

  const submittedSamples = useMemo(() => {
    return sampleOrders.filter(s => !isSamplePendingSubmit(s));
  }, [sampleOrders]);

  // Dataset aktif berdasarkan submissionFilter (Default: PENDING / Belum Kirim)
  const baseSamples = useMemo(() => {
    if (submissionFilter === 'SUBMITTED') return submittedSamples;
    if (submissionFilter === 'ALL') return sampleOrders;
    return unsubmittedSamples; // Default: PENDING
  }, [submissionFilter, unsubmittedSamples, submittedSamples, sampleOrders]);

  // Compute capacity-aware fleet schedules across all orders
  const fleetSchedules = useMemo(() => {
    return calculateFleetSampleSchedules(fleetOrdersSource, holidays, totalActiveOperators);
  }, [fleetOrdersSource, holidays, totalActiveOperators]);

  // Compute schedules for each sample in baseSamples
  const sampleSchedules = useMemo(() => {
    return baseSamples.map(sample => ({
      sample,
      schedule: fleetSchedules.schedulesMap[sample.sample_id] || calculateSampleSchedule(sample, holidays)
    }));
  }, [baseSamples, fleetSchedules, holidays]);

  // Filter samples based on user criteria (search & mode)
  const filteredSampleSchedules = useMemo(() => {
    return sampleSchedules.filter(({ sample, schedule }) => {
      const q = searchQuery.toLowerCase();
      const matchQuery = !q || 
        sample.sample_id.toLowerCase().includes(q) ||
        sample.style.toLowerCase().includes(q) ||
        sample.buyer_name.toLowerCase().includes(q) ||
        (sample.product_item || '').toLowerCase().includes(q);

      if (!matchQuery) return false;

      if (filterMode === 'WASHING') return Boolean(sample.has_washing);
      if (filterMode === 'NON_WASHING') return !sample.has_washing;
      if (filterMode === 'DELAYED') return schedule.isDelayed;

      return true;
    });
  }, [sampleSchedules, searchQuery, filterMode]);

  // Daily operator allocation load calculation across active base sample orders
  const dailyLoadData = useMemo(() => {
    return calculateDailyOperatorLoad(
      baseSamples,
      workingDays,
      holidays,
      totalActiveOperators,
      fleetSchedules.schedulesMap
    );
  }, [baseSamples, workingDays, holidays, totalActiveOperators, fleetSchedules]);

  // KPI Metrics
  const delayedCount = sampleSchedules.filter(s => s.schedule.isDelayed).length;
  const onTimeCount = sampleSchedules.filter(s => !s.schedule.isDelayed).length;
  const washingCount = sampleSchedules.filter(s => s.sample.has_washing).length;
  const pendingCount = unsubmittedSamples.length;
  const submittedCount = submittedSamples.length;

  const monthLabel = new Date(currentYear, currentMonth, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric'
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      
      {/* TOP HEADER & CONTROLS CARD */}
      <div className="pipeline-funnel-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
              <CalendarDays size={22} color="var(--primary)" /> Project Lead Time & Auto-Planning Gantt Chart
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Kalender hari kerja (Senin s/d Jumat, tanpa akhir pekan) terintegrasi daftar hari libur pabrik dan formula dinamis operator jahit.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button 
              className="btn-secondary" 
              onClick={() => setHolidayModalOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}
            >
              <CalendarCheck2 size={16} color="var(--primary)" />
              <span>Kalender Hari Libur</span>
              <span className="kanban-badge" style={{ background: holidays.length > 0 ? '#ef4444' : 'var(--bg-input)' }}>
                {holidays.length}
              </span>
            </button>

            <button 
              className="btn-secondary" 
              onClick={() => setForecastModalOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}
            >
              <UploadCloud size={16} /> Import Forecast PCD
            </button>

            {onOpenSimulation && (
              <button 
                className="btn-secondary" 
                onClick={onOpenSimulation}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 6, 
                  fontSize: '0.8rem',
                  background: 'rgba(245, 158, 11, 0.15)',
                  color: 'var(--accent-amber)',
                  borderColor: 'rgba(245, 158, 11, 0.35)',
                  fontWeight: 700
                }}
              >
                <Zap size={16} /> Simulasi Sample Urgent
              </button>
            )}
          </div>
        </div>

        {/* Month Switcher & Filter Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
          
          {/* Month Navigator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-input)', padding: '4px 8px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <button 
              className="btn-icon" 
              onClick={handlePrevMonth} 
              title="Bulan Sebelumnya"
              style={{ width: 28, height: 28 }}
            >
              <ChevronLeft size={16} />
            </button>

            <div style={{ minWidth: 150, textAlign: 'center', fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-main)', textTransform: 'capitalize' }}>
              {monthLabel}
            </div>

            <button 
              className="btn-icon" 
              onClick={handleNextMonth} 
              title="Bulan Berikutnya"
              style={{ width: 28, height: 28 }}
            >
              <ChevronRight size={16} />
            </button>

            <button 
              type="button" 
              onClick={handleResetCurrentMonth} 
              className="btn-secondary"
              style={{ fontSize: '0.72rem', padding: '3px 8px', marginLeft: 4 }}
            >
              Bulan Ini
            </button>
          </div>

          {/* Status Kirim / Submit Selector */}
          <div style={{ 
            display: 'flex', 
            background: 'var(--bg-input)', 
            padding: 3, 
            borderRadius: 'var(--radius-md)', 
            border: '1px solid var(--border-subtle)',
            alignItems: 'center'
          }}>
            <button
              type="button"
              onClick={() => setSubmissionFilter('PENDING')}
              className={`mode-tab-btn ${submissionFilter === 'PENDING' ? 'active' : ''}`}
              style={{
                padding: '4px 10px',
                fontSize: '0.74rem',
                fontWeight: submissionFilter === 'PENDING' ? 800 : 500,
                color: submissionFilter === 'PENDING' ? '#38bdf8' : 'var(--text-muted)'
              }}
              title="Tampilkan hanya sample yang belum dikirim / submit"
            >
              ● Belum Kirim ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setSubmissionFilter('SUBMITTED')}
              className={`mode-tab-btn ${submissionFilter === 'SUBMITTED' ? 'active' : ''}`}
              style={{
                padding: '4px 10px',
                fontSize: '0.74rem',
                fontWeight: submissionFilter === 'SUBMITTED' ? 800 : 500,
                color: submissionFilter === 'SUBMITTED' ? 'var(--status-safe)' : 'var(--text-muted)'
              }}
              title="Tampilkan sample yang sudah selesai kirim"
            >
              ✓ Terkirim ({submittedCount})
            </button>
            <button
              type="button"
              onClick={() => setSubmissionFilter('ALL')}
              className={`mode-tab-btn ${submissionFilter === 'ALL' ? 'active' : ''}`}
              style={{
                padding: '4px 10px',
                fontSize: '0.74rem',
                fontWeight: submissionFilter === 'ALL' ? 800 : 500
              }}
              title="Tampilkan semua sample"
            >
              Semua ({sampleOrders.length})
            </button>
          </div>

          {/* Filter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Filter size={13} /> Filter:
            </span>
            {[
              { id: 'ALL', label: `Semua (${baseSamples.length})` },
              { id: 'WASHING', label: `Washing (${washingCount})` },
              { id: 'NON_WASHING', label: `Non-Washing (${baseSamples.length - washingCount})` },
              { id: 'DELAYED', label: `Kritis/Terlambat (${delayedCount})` }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`mode-tab-btn ${filterMode === tab.id ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <div className="search-bar" style={{ minWidth: 200, maxWidth: 260 }}>
            <Search size={15} className="search-icon" />
            <input 
              type="text" 
              placeholder="Cari style, buyer, item..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ fontSize: '0.78rem' }}
            />
          </div>
        </div>

        {/* Legend Banner */}
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: '0.74rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, color: 'var(--text-dim)' }}>LEGENDA TAHAPAN:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="gantt-milestone-pill mat-prep" style={{ width: 24, height: 18, fontSize: '0.6rem' }}>MAT</span>
              <span>1. Material Ready (Hari H)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="gantt-milestone-pill pat-cut" style={{ width: 34, height: 18, fontSize: '0.6rem' }}>P+C</span>
              <span>2 & 3. Pattern & Cutting (Hari yang sama)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="gantt-milestone-pill sewing-flow" style={{ width: 28, height: 18, fontSize: '0.6rem' }}>SEW</span>
              <span>4. Sewing Line</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="gantt-milestone-pill wash-flow" style={{ width: 36, height: 18, fontSize: '0.6rem' }}>WASH</span>
              <span>5. Washing Cycle (3 Hari: Kirim → Cuci → Terima)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="gantt-milestone-pill delivery-finish" style={{ width: 24, height: 18, fontSize: '0.6rem' }}>✓</span>
              <span>6. Kirim Sample ke Buyer (Finish)</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--text-dim)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 10, background: 'rgba(239, 68, 68, 0.25)', border: '1px solid #ef4444', borderRadius: 2 }}></span>
              Hari Libur Pabrik
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 10, background: 'rgba(56, 189, 248, 0.25)', border: '1px solid var(--primary)', borderRadius: 2 }}></span>
              Hari Ini
            </span>
          </div>
        </div>
      </div>

      {/* OVER-ALLOCATION CAPACITY ALERT BANNER */}
      {dailyLoadData.hasOverAllocation && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid rgba(239, 68, 68, 0.4)',
          borderRadius: 'var(--radius-md)',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={22} color="#ef4444" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#ef4444' }}>
                PERINGATAN KAPASITAS OPERATOR: ALOKASI MELEBIHI JUMLAH OPERATOR!
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-main)', marginTop: 2 }}>
                Terdeteksi <strong>{dailyLoadData.totalOverAllocatedDays} hari kerja</strong> di mana total alokasi operator pada style sample melebihi jumlah operator pabrik ({totalActiveOperators} operator aktif). Total alokasi pada style sample tidak boleh melebihi jumlah operator.
              </div>
            </div>
          </div>
          <div style={{
            fontSize: '0.74rem',
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(239, 68, 68, 0.2)',
            color: '#ef4444'
          }}>
            Batas Maks: {totalActiveOperators} Operator
          </div>
        </div>
      )}

      {/* GANTT CHART TABLE CARD */}
      <div className="gantt-card">
        {/* Table Viewport Sub-header */}
        <div style={{
          padding: '10px 16px',
          background: 'rgba(15, 23, 42, 0.75)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          fontSize: '0.76rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ 
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 10px',
              borderRadius: 'var(--radius-full)',
              background: submissionFilter === 'PENDING' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.08)',
              color: submissionFilter === 'PENDING' ? '#38bdf8' : 'var(--text-main)',
              fontWeight: 700,
              border: submissionFilter === 'PENDING' ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid var(--border-subtle)'
            }}>
              {submissionFilter === 'PENDING' ? '📦 Sample Belum Kirim / Submit' : submissionFilter === 'SUBMITTED' ? '✓ Sample Sudah Kirim / Selesai' : '📋 Semua Sample Order'}
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              Menampilkan <strong>{filteredSampleSchedules.length}</strong> order • Space 10 baris data aktif (Scrollable)
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: 'var(--text-dim)', fontSize: '0.72rem', flexWrap: 'wrap' }}>
            {/* REPLAN CONTROLS */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {pendingSettingStartIds.length > 0 && (
                <>
                  <span style={{ color: 'var(--accent-amber)', fontWeight: 700 }}>
                    ⏳ {pendingSettingStartIds.length} Setting Start belum di-replan
                  </span>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleDiscardSettingStartDrafts}
                    disabled={isReplanning}
                    style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.72rem', padding: '4px 8px' }}
                    title="Batalkan semua perubahan Setting Start yang belum di-replan"
                  >
                    <RotateCcw size={12} /> Batal
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => handleExecuteReplan()}
                disabled={isReplanning}
                title={pendingSettingStartIds.length > 0
                  ? `Eksekusi replan berdasarkan ${pendingSettingStartIds.length} tanggal Setting Start yang di-set manual`
                  : 'Hitung ulang seluruh jadwal (Setting Start tersimpan + kapasitas operator available)'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: pendingSettingStartIds.length > 0 ? '1px solid rgba(245, 158, 11, 0.7)' : '1px solid rgba(56, 189, 248, 0.45)',
                  background: pendingSettingStartIds.length > 0 ? 'rgba(245, 158, 11, 0.22)' : 'rgba(56, 189, 248, 0.14)',
                  color: pendingSettingStartIds.length > 0 ? 'var(--accent-amber)' : '#38bdf8',
                  fontWeight: 800,
                  fontSize: '0.76rem',
                  cursor: isReplanning ? 'wait' : 'pointer',
                  boxShadow: pendingSettingStartIds.length > 0 ? '0 0 10px rgba(245, 158, 11, 0.35)' : 'none'
                }}
              >
                <RefreshCw size={14} style={isReplanning ? { animation: 'spin 1s linear infinite' } : undefined} />
                {isReplanning
                  ? 'Replanning...'
                  : pendingSettingStartIds.length > 0
                    ? `Replan (${pendingSettingStartIds.length})`
                    : 'Replan'}
              </button>
            </div>

            <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#38bdf8', fontWeight: 600 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#38bdf8', boxShadow: '0 0 6px #38bdf8' }} />
              Header & Footer Freeze
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              ↕ Scroll Atas-Bawah • ↔ Scroll Kiri-Kanan
            </span>
          </div>
        </div>

        {/* Replan Notification Banner */}
        {replanResultMsg && (
          <div style={{
            padding: '8px 16px',
            background: replanResultMsg.type === 'error' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
            borderBottom: replanResultMsg.type === 'error' ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid rgba(16, 185, 129, 0.35)',
            color: replanResultMsg.type === 'error' ? '#f87171' : 'var(--accent-emerald)',
            fontSize: '0.78rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {replanResultMsg.type === 'error' ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
              <span>{replanResultMsg.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setReplanResultMsg(null)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="gantt-scroll-wrapper">
          <table className="gantt-table">
            <thead>
              <tr>
                {/* Frozen Left Columns Header */}
                <th className="gantt-frozen-header" style={{ width: 185, minWidth: 185, position: 'sticky', top: 0, left: 0, zIndex: 25, background: '#0f172a' }}>
                  Sample ID, Style & Color
                </th>
                <th style={{ width: 140, minWidth: 140, position: 'sticky', top: 0, zIndex: 10, background: '#0f172a' }}>
                  Buyer & Item
                </th>
                <th style={{ width: 100, minWidth: 100, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: '#0f172a' }}>
                  Qty & Wash
                </th>
                <th style={{ width: 150, minWidth: 150, position: 'sticky', top: 0, zIndex: 10, background: '#0f172a' }}>
                  Setting Sewing
                </th>
                <th style={{ width: 168, minWidth: 168, position: 'sticky', top: 0, zIndex: 10, background: '#0f172a' }} title="Kosongkan untuk perhitungan default otomatis, atau isi tanggal untuk menentukan mulai proses jahit">
                  Setting Start
                </th>
                <th style={{ width: 130, minWidth: 130, position: 'sticky', top: 0, zIndex: 10, background: '#0f172a' }}>
                  Target Due Date
                </th>
                <th style={{ width: 130, minWidth: 130, position: 'sticky', top: 0, zIndex: 10, background: '#0f172a' }}>
                  Est. Kirim (Leadtime)
                </th>

                {/* Right Working Days Columns (Monday - Friday Only) */}
                {workingDays.map(day => (
                  <th 
                    key={day.dateKey}
                    className={`gantt-day-header ${day.isHoliday ? 'holiday-col' : ''} ${day.isToday ? 'today-col' : ''}`}
                    title={day.isHoliday ? `LIBUR: ${day.holidayName} (${day.dayName}, ${day.dayNum} ${day.monthName} ${day.year})` : `${day.dayName}, ${day.dayNum} ${day.monthName} ${day.year}`}
                  >
                    <div style={{ fontSize: '0.65rem', color: day.isHoliday ? '#f87171' : 'var(--text-dim)', fontWeight: 700 }}>
                      {day.dayName}
                    </div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, color: day.isHoliday ? '#f87171' : day.isToday ? 'var(--primary)' : 'inherit', lineHeight: 1.15 }}>
                      {day.dayNum}
                    </div>
                    <div style={{ fontSize: '0.64rem', fontWeight: 700, color: day.isHoliday ? '#fca5a5' : 'var(--text-dim)' }}>
                      {day.monthName}
                    </div>
                    {day.isHoliday && (
                      <div style={{ width: 5, height: 5, background: '#ef4444', borderRadius: '50%', margin: '2px auto 0' }} />
                    )}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredSampleSchedules.length === 0 ? (
                <tr>
                  <td colSpan={7 + workingDays.length} style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-dim)' }}>
                    Tidak ada sample order yang sesuai filter untuk bulan {monthLabel}.
                  </td>
                </tr>
              ) : (
                filteredSampleSchedules.map(({ sample, schedule }) => {
                  const settingStartInputValue =
                    settingStartDrafts[sample.sample_id] !== undefined
                      ? settingStartDrafts[sample.sample_id]
                      : (sample.setting_start_date || '');
                  const hasSavedCustomStart = Boolean(sample.setting_start_date);

                  return (
                    <tr key={sample.sample_id}>
                      
                      {/* Column 1: Sample ID, Style & Color */}
                      <td 
                        className="gantt-frozen-cell"
                        onClick={() => onSelectSample && onSelectSample(sample)}
                        style={{ cursor: onSelectSample ? 'pointer' : 'default' }}
                        title={onSelectSample ? "Klik untuk melihat detail & opsi hapus/edit" : undefined}
                      >
                        <div style={{ fontWeight: 800, color: onSelectSample ? 'var(--primary)' : 'var(--text-main)', fontSize: '0.85rem', lineHeight: 1.2 }}>
                          {sample.sample_id}
                        </div>
                        <div 
                          style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: 5, 
                            marginTop: 3, 
                            maxWidth: 175, 
                            overflow: 'hidden' 
                          }}
                        >
                          <span 
                            style={{ 
                              fontSize: '0.73rem', 
                              color: 'var(--text-muted)', 
                              fontWeight: 600, 
                              whiteSpace: 'nowrap', 
                              overflow: 'hidden', 
                              textOverflow: 'ellipsis',
                              flexShrink: 0,
                              maxWidth: sample.color ? 85 : 170
                            }}
                            title={`Style: ${sample.style}`}
                          >
                            {sample.style}
                          </span>
                          {sample.color && (
                            <span 
                              style={{ 
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                padding: '1px 5px', 
                                borderRadius: 3, 
                                background: 'rgba(255, 255, 255, 0.08)', 
                                color: '#e2e8f0', 
                                fontSize: '0.66rem', 
                                fontWeight: 600, 
                                border: '1px solid rgba(255, 255, 255, 0.12)',
                                whiteSpace: 'nowrap', 
                                overflow: 'hidden', 
                                textOverflow: 'ellipsis',
                                flexShrink: 1,
                                maxWidth: 85
                              }}
                              title={`Color: ${sample.color}`}
                            >
                              <span style={{ color: 'var(--primary)', fontSize: '0.55rem' }}>●</span>
                              {sample.color}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Column 2: Buyer & Item */}
                      <td>
                        <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{sample.buyer_name}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                          {sample.product_item && (
                            <span 
                              style={{ 
                                padding: '1px 6px', 
                                background: 'rgba(56, 189, 248, 0.15)', 
                                color: 'var(--primary)', 
                                borderRadius: 3, 
                                fontSize: '0.68rem', 
                                fontWeight: 800 
                              }}
                            >
                              {sample.product_item}
                            </span>
                          )}
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>{sample.sample_type}</span>
                        </div>
                      </td>

                      {/* Column 3: Qty & Wash */}
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 800, fontFamily: 'var(--font-mono)' }}>{sample.qty} Pcs</div>
                        <span 
                          style={{ 
                            display: 'inline-block',
                            marginTop: 3,
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.65rem',
                            fontWeight: 800,
                            background: sample.has_washing ? 'rgba(192, 132, 252, 0.18)' : 'rgba(255, 255, 255, 0.05)',
                            color: sample.has_washing ? '#c084fc' : 'var(--text-dim)'
                          }}
                        >
                          {sample.has_washing ? 'WASHING' : 'NON-WASH'}
                        </span>
                      </td>

                      {/* Column 4: Sewing Setting Button (langsung menampilkan operator dari sample_orders) */}
                      <td>
                        {(() => {
                          const assignedOpInfo = extractSampleOperatorNames(sample, operators);
                          const hasAssignedOp = assignedOpInfo.names.length > 0;
                          return (
                            <button
                              type="button"
                              onClick={() => handleOpenSewingModal(sample)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 6,
                                width: '100%',
                                padding: '5px 8px',
                                background: hasAssignedOp ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-input)',
                                border: hasAssignedOp ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid var(--border-subtle)',
                                borderRadius: 'var(--radius-sm)',
                                cursor: 'pointer',
                                fontSize: '0.72rem',
                                color: 'var(--text-normal)',
                                textAlign: 'left'
                              }}
                              title={
                                hasAssignedOp
                                  ? `Operator: ${assignedOpInfo.names.join(', ')} • Klik untuk ubah operator / parameter jahit`
                                  : 'Klik untuk pilih operator & ubah parameter jahit'
                              }
                            >
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontWeight: 700, color: 'var(--accent-amber)' }}>
                                  {schedule.sewingDurationDays} Hari Jahit
                                </div>
                                <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>
                                  {schedule.sewingOps} Op • {schedule.sewingProd}/d
                                </div>
                                {hasAssignedOp ? (
                                  <div
                                    style={{
                                      fontSize: '0.65rem',
                                      fontWeight: 700,
                                      color: '#34d399',
                                      marginTop: 2,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis'
                                    }}
                                  >
                                    👤 {assignedOpInfo.names.join(', ')}
                                  </div>
                                ) : (
                                  <div style={{ fontSize: '0.61rem', color: 'var(--text-dim)', marginTop: 2, opacity: 0.7 }}>
                                    Belum ada operator
                                  </div>
                                )}
                              </div>
                              <Edit2 size={13} color="var(--primary)" style={{ flexShrink: 0 }} />
                            </button>
                          );
                        })()}
                      </td>

                      {/* Column 5: Setting Start (Prioritas manual setting_start_date, otomatis terisi dari actual_sewing_start jika sudah ada) */}
                      <td>
                        {(() => {
                          const savedManualStart = cleanPlanDateStr(sample.setting_start_date) || '';
                          const savedActualStart = cleanPlanDateStr(sample.actual_sewing_start) || '';
                          const savedEffectiveStart = savedManualStart || savedActualStart;
                          const isUsingActualStart = Boolean(
                            savedActualStart && (!savedManualStart || savedManualStart === savedActualStart)
                          );
                          const draftVal = settingStartDrafts[sample.sample_id];
                          const hasDraft = draftVal !== undefined && draftVal !== savedEffectiveStart;
                          const displayVal = draftVal !== undefined ? draftVal : savedEffectiveStart;
                          const hasActiveValue = Boolean(displayVal);

                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <input
                                  type="date"
                                  value={displayVal}
                                  onChange={e => handleSettingStartInputChange(sample, e.target.value)}
                                  title={
                                    hasDraft
                                      ? `Draft tanggal baru: ${displayVal || '(Reset ke Default)'}. Klik Replan untuk mengeksekusi.`
                                      : isUsingActualStart
                                        ? `Otomatis mengikuti Actual Sewing Start (${savedActualStart}). Ubah tanggal lalu klik Replan jika ingin override manual.`
                                        : hasSavedCustomStart
                                          ? `Setting Start manual aktif (${savedManualStart}). Kosongkan & klik Replan untuk kembali ke default.`
                                          : `Kosong = ikuti perhitungan default otomatis (${schedule.sewingStartDate}). Masukkan tanggal lalu klik Replan.`
                                  }
                                  style={{
                                    width: '100%',
                                    minWidth: 0,
                                    padding: '3px 6px',
                                    fontSize: '0.72rem',
                                    fontFamily: 'var(--font-mono)',
                                    borderRadius: 'var(--radius-sm)',
                                    border: hasDraft
                                      ? '1px solid rgba(245, 158, 11, 0.85)'
                                      : isUsingActualStart
                                        ? '1px solid rgba(16, 185, 129, 0.65)'
                                        : hasSavedCustomStart
                                          ? '1px solid rgba(56, 189, 248, 0.55)'
                                          : '1px solid var(--border-subtle)',
                                    background: hasDraft
                                      ? 'rgba(245, 158, 11, 0.15)'
                                      : isUsingActualStart
                                        ? 'rgba(16, 185, 129, 0.12)'
                                        : hasSavedCustomStart
                                          ? 'rgba(56, 189, 248, 0.1)'
                                          : 'var(--bg-input)',
                                    color: hasDraft
                                      ? '#fbbf24'
                                      : isUsingActualStart
                                        ? '#34d399'
                                        : hasSavedCustomStart
                                          ? '#38bdf8'
                                          : 'var(--text-main)',
                                    outline: 'none',
                                    cursor: 'pointer'
                                  }}
                                />
                                {hasActiveValue && (hasDraft || Boolean(savedManualStart)) && (
                                  <button
                                    type="button"
                                    className="btn-icon"
                                    onClick={() => handleSettingStartInputChange(sample, '')}
                                    title={savedActualStart ? 'Reset ke Actual / Default (klik Replan untuk menerapkan)' : 'Kosongkan tanggal Setting Start (klik Replan untuk menerapkan default)'}
                                    style={{
                                      width: 21,
                                      height: 21,
                                      flexShrink: 0,
                                      color: '#f87171',
                                      borderColor: 'rgba(248, 113, 113, 0.35)'
                                    }}
                                  >
                                    <X size={11} />
                                  </button>
                                )}
                              </div>

                              {hasDraft ? (
                                <div style={{
                                  fontSize: '0.62rem',
                                  fontWeight: 700,
                                  color: 'var(--accent-amber)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 4
                                }}>
                                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title="Perubahan tanggal belum dihitung ulang">
                                    ⏳ {displayVal ? `Draft: ${formatShortDateWithDay(displayVal)}` : 'Draft: Reset Default'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleExecuteReplan(sample.sample_id)}
                                    disabled={isReplanning}
                                    style={{
                                      padding: '1px 6px',
                                      fontSize: '0.6rem',
                                      borderRadius: 'var(--radius-sm)',
                                      border: '1px solid rgba(245, 158, 11, 0.65)',
                                      background: 'rgba(245, 158, 11, 0.25)',
                                      color: 'var(--accent-amber)',
                                      fontWeight: 800,
                                      cursor: isReplanning ? 'wait' : 'pointer',
                                      flexShrink: 0
                                    }}
                                    title="Klik untuk langsung eksekusi replan order ini"
                                  >
                                    Replan
                                  </button>
                                </div>
                              ) : isUsingActualStart ? (
                                <div
                                  style={{ fontSize: '0.63rem', fontWeight: 800, color: '#10b981', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                  title={`Otomatis menggunakan Actual Mulai Jahit: ${savedActualStart}`}
                                >
                                  ✓ Actual: {formatShortDateWithDay(savedActualStart)}
                                </div>
                              ) : schedule.hasCustomStart ? (
                                <div
                                  style={{ fontSize: '0.63rem', fontWeight: 700, color: '#38bdf8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                  title={`Mengikuti Setting Start manual -> Mulai SEW: ${schedule.sewingStartDate}`}
                                >
                                  Manual: {formatShortDateWithDay(schedule.sewingStartDate)}
                                </div>
                              ) : schedule.isShiftedByCapacity ? (
                                <div
                                  style={{ fontSize: '0.63rem', fontWeight: 700, color: 'var(--accent-amber)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                  title={`Default awal ${schedule.defaultSewingStartDate}, digeser +${schedule.shiftedWorkingDays} hari kerja ke ${schedule.sewingStartDate} menyesuaikan ketersediaan operator (${totalActiveOperators} Op)`}
                                >
                                  Auto: {formatShortDateWithDay(schedule.sewingStartDate)} (+{schedule.shiftedWorkingDays}h Op)
                                </div>
                              ) : (
                                <div
                                  style={{ fontSize: '0.63rem', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                  title={`Mengikuti perhitungan default otomatis -> Mulai SEW: ${schedule.sewingStartDate}`}
                                >
                                  Default: {formatShortDateWithDay(schedule.sewingStartDate)}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Column 6: Target Due Date */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.78rem' }} title={sample.target_submit_due_date || '-'}>
                              {sample.target_submit_due_date ? formatShortDateWithDay(sample.target_submit_due_date) : '-'}
                            </div>
                            {sample.pcd_date && (
                              <div style={{ fontSize: '0.65rem', color: 'var(--accent-purple)' }} title={`PCD: ${sample.pcd_date}`}>
                                PCD: {formatShortDateWithDay(sample.pcd_date)}
                              </div>
                            )}
                          </div>
                          <button
                            className="btn-icon"
                            onClick={() => handleOpenQuickEdit(sample)}
                            title="Edit Target Due Date & PCD"
                            style={{ width: 22, height: 22 }}
                          >
                            <Edit2 size={11} />
                          </button>
                        </div>
                      </td>

                      {/* Column 7: Est. Kirim & Risk Status */}
                      <td>
                        {sample.actual_submit ? (
                          <div>
                            <div 
                              style={{ fontWeight: 800, color: '#10b981', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}
                              title={`Telah Dikirim ke Buyer: ${sample.actual_submit}`}
                            >
                              <span>✓ {formatShortDateWithDay(sample.actual_submit)}</span>
                            </div>
                            <div style={{ fontSize: '0.65rem', color: '#10b981', fontWeight: 700 }}>
                              Actual Selesai Kirim
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div 
                              style={{ fontWeight: 800, color: schedule.isDelayed ? '#f87171' : '#34d399', fontSize: '0.8rem' }}
                              title={schedule.deliveryDate}
                            >
                              {formatShortDateWithDay(schedule.deliveryDate)}
                            </div>
                            <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>
                              Total: {schedule.totalWorkingDays} Hari Kerja
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Right Working Days Columns (Monday - Friday Only) */}
                      {workingDays.map(day => {
                        const dateKey = day.dateKey;
                        const isHoliday = day.isHoliday;
                        const isToday = day.isToday;

                        // Check milestones
                        const isMaterial = dateKey === schedule.materialDate;
                        const isPatternCutting = dateKey === schedule.patternDate;
                        const isSewing = dateKey >= schedule.sewingStartDate && dateKey <= schedule.sewingFinishDate;
                        
                        // Washing cycle
                        const isWashSend = schedule.hasWashing && dateKey === schedule.washingSendDate;
                        const isWashProcess = schedule.hasWashing && dateKey > schedule.washingSendDate && dateKey < schedule.washingReceiveDate;
                        const isWashReceive = schedule.hasWashing && dateKey === schedule.washingReceiveDate;
                        
                        // Delivery
                        const isDelivery = dateKey === schedule.deliveryDate;
                        const isTargetDue = dateKey === schedule.effectiveTarget;

                        return (
                          <td 
                            key={dateKey}
                            className={`gantt-cell ${isHoliday ? 'holiday-col' : ''} ${isToday ? 'today-col' : ''}`}
                          >
                            {/* Target Deadline Pin Indicator */}
                            {isTargetDue && (
                              <div className="due-date-target-marker" title="Target Deadline Buyer" />
                            )}

                            {/* Milestone Badges */}
                            {isMaterial && (
                              <span 
                                className="gantt-milestone-pill mat-prep" 
                                title={`Material Received: ${dateKey}`}
                              >
                                MAT
                              </span>
                            )}

                            {isPatternCutting && (
                              <span 
                                className="gantt-milestone-pill pat-cut" 
                                title={`Pattern Preparation & Cutting (Hari yang sama): ${dateKey}`}
                              >
                                P+C
                              </span>
                            )}

                            {isSewing && (
                              <span 
                                className="gantt-milestone-pill sewing-flow" 
                                title={`Proses Sewing Line: ${dateKey}`}
                              >
                                SEW
                              </span>
                            )}

                            {isWashSend && (
                              <span 
                                className="gantt-milestone-pill wash-flow" 
                                title={`Washing Hari 1 (Kirim ke Laundry): ${dateKey}`}
                              >
                                W-1
                              </span>
                            )}

                            {isWashProcess && (
                              <span 
                                className="gantt-milestone-pill wash-flow" 
                                title={`Washing Hari 2 (Proses Cuci & Kirim Balik): ${dateKey}`}
                                style={{ opacity: 0.85 }}
                              >
                                W-2
                              </span>
                            )}

                            {isWashReceive && (
                              <span 
                                className="gantt-milestone-pill wash-flow" 
                                title={`Washing Hari 3 (Factory Terima dari Laundry): ${dateKey}`}
                              >
                                W-3
                              </span>
                            )}

                            {isDelivery && (
                              <span 
                                className="gantt-milestone-pill delivery-finish" 
                                title={`Kirim Sample ke Buyer (Plan): ${dateKey}`}
                              >
                                KIRIM
                              </span>
                            )}

                            {sample.actual_submit === dateKey && (
                              <span 
                                className="gantt-milestone-pill" 
                                style={{ background: '#10b981', color: '#fff', fontWeight: 800, border: '1px solid rgba(255,255,255,0.4)', marginTop: 2 }}
                                title={`✓ Actual Kirim Selesai: ${dateKey}`}
                              >
                                ✓ACT
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* TFOOT: REKAPITULASI KAPASITAS & BEBAN OPERATOR HARIAN */}
            <tfoot style={{ position: 'sticky', bottom: 0, zIndex: 12, background: '#0f172a' }}>
              <tr style={{ borderTop: '2px solid var(--border-medium)', background: '#0f172a' }}>
                <td colSpan={7} className="gantt-frozen-cell" style={{ padding: '8px 12px', background: '#0f172a', position: 'sticky', bottom: 0, left: 0, zIndex: 28 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Users size={16} color="var(--primary)" />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.8rem', color: 'var(--text-main)' }}>
                          Total Beban Alokasi Operator
                        </div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)' }}>
                          {availableOperatorsCount > 0 ? (
                            <>Batas Maksimal: <strong>{totalActiveOperators} Operator</strong> Tersedia</>
                          ) : (
                            <>Operator Available: <strong>0 Op</strong> (Fallback Kapasitas Min: 1 Op)</>
                          )}
                        </div>
                      </div>
                    </div>
                    {dailyLoadData.hasOverAllocation && (
                      <span className="kanban-badge danger" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                        ⚠️ Over Capacity
                      </span>
                    )}
                  </div>
                </td>

                {workingDays.map(day => {
                  const load = dailyLoadData.dailyLoads[day.dateKey] || { allocatedOps: 0, maxOps: totalActiveOperators, isOverAllocated: false };
                  const isOver = load.isOverAllocated;
                  const isUsed = load.allocatedOps > 0;

                  return (
                    <td 
                      key={day.dateKey}
                      className={`gantt-cell ${day.isHoliday ? 'holiday-col' : ''} ${day.isToday ? 'today-col' : ''}`}
                      style={{
                        position: 'sticky',
                        bottom: 0,
                        zIndex: 12,
                        textAlign: 'center',
                        padding: '6px 2px',
                        background: isOver ? 'rgba(239, 68, 68, 0.28)' : (isUsed ? 'rgba(16, 185, 129, 0.16)' : '#0f172a'),
                        borderTop: isOver ? '2px solid #ef4444' : '1px solid var(--border-subtle)'
                      }}
                      title={isOver ? `Over Capacity: ${load.allocatedOps}/${totalActiveOperators} Op! Melebihi kapasitas pabrik!` : `Alokasi: ${load.allocatedOps}/${totalActiveOperators} Op`}
                    >
                      <div style={{
                        display: 'inline-flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: isOver ? '#ef4444' : (isUsed ? '#10b981' : 'var(--text-dim)'),
                        padding: '2px 4px',
                        borderRadius: 'var(--radius-sm)',
                        background: isOver ? 'rgba(239, 68, 68, 0.25)' : (isUsed ? 'rgba(16, 185, 129, 0.15)' : 'transparent')
                      }}>
                        <span>{load.allocatedOps}/{totalActiveOperators}</span>
                        <span style={{ fontSize: '0.55rem', opacity: 0.8 }}>Op</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* MODAL 1: SETTING PARAMETER SEWING & LEADTIME */}
      {sewingModalSample && (
        <div className="modal-overlay" onClick={() => setSewingModalSample(null)}>
          <div className="scanner-modal-content" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <SlidersHorizontal size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>Pengaturan Parameter Sewing</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    {sewingModalSample.sample_id} • {sewingModalSample.style} {sewingModalSample.color ? `• ${sewingModalSample.color}` : ''} (Qty: {sewingModalSample.qty} Pcs)
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setSewingModalSample(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveSewingConfig} style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
              
              {/* Operator Jahit Assigned (otomatis terisi dari data operator di sample_orders) */}
              <div style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Users size={15} color="#34d399" /> Operator Jahit Sample
                  </span>
                  <span style={{ fontSize: '0.7rem', color: sewingForm.assignedOperators.length > 0 ? '#34d399' : 'var(--text-dim)', fontWeight: 700 }}>
                    {sewingForm.assignedOperators.length > 0
                      ? `${sewingForm.assignedOperators.length} Operator Terpilih`
                      : 'Belum ada operator'}
                  </span>
                </div>

                {/* Selected operator badges */}
                {sewingForm.assignedOperators.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {sewingForm.assignedOperators.map(name => (
                      <span
                        key={name}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '3px 8px',
                          borderRadius: 'var(--radius-full)',
                          background: 'rgba(16, 185, 129, 0.18)',
                          border: '1px solid rgba(16, 185, 129, 0.45)',
                          color: '#34d399',
                          fontSize: '0.74rem',
                          fontWeight: 700
                        }}
                      >
                        <span>👤 {name}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleSewingOperator(name)}
                          style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                          title={`Hapus operator ${name}`}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Master operators quick-pick pills */}
                {operators.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 96, overflowY: 'auto' }}>
                    {operators.map(op => {
                      const opName = op.name || op.operator_name || op.operator_id;
                      const isSelected = sewingForm.assignedOperators.some(n => n.toLowerCase() === String(opName).toLowerCase());
                      return (
                        <button
                          key={op.id || op.operator_id || opName}
                          type="button"
                          onClick={() => handleToggleSewingOperator(opName)}
                          style={{
                            padding: '3px 9px',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.72rem',
                            fontWeight: isSelected ? 700 : 500,
                            cursor: 'pointer',
                            border: isSelected ? '1px solid rgba(16, 185, 129, 0.65)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'rgba(16, 185, 129, 0.2)' : 'var(--bg-card)',
                            color: isSelected ? '#34d399' : 'var(--text-muted)'
                          }}
                        >
                          {isSelected ? '✓ ' : '+ '}{opName}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Manual custom operator name input */}
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ketik nama operator lain jika belum ada di master..."
                    value={sewingForm.customOperatorInput}
                    onChange={e => setSewingForm(prev => ({ ...prev, customOperatorInput: e.target.value }))}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSewingOperator();
                      }
                    }}
                    style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleAddCustomSewingOperator}
                    style={{ fontSize: '0.74rem', padding: '5px 10px', flexShrink: 0 }}
                  >
                    + Tambah
                  </button>
                </div>
              </div>

              {/* Mode Toggle: Default 4 Hari vs Custom Formula */}
              <div style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                  <input 
                    type="checkbox"
                    checked={sewingForm.useCustom}
                    onChange={e => setSewingForm({ ...sewingForm, useCustom: e.target.checked })}
                  />
                  <span>Gunakan Formula Produktivitas Operator</span>
                </label>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: 4, marginLeft: 24 }}>
                  Rumus: <code>Lama Hari Sewing = Qty / (Jumlah Operator × Produktivitas per Hari)</code>
                </div>
              </div>

              {sewingForm.useCustom ? (
                /* Dynamic Formula Inputs */
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span>Jumlah Operator Jahit: *</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                          Maks: {totalActiveOperators} Op
                        </span>
                      </label>
                      <input 
                        type="number"
                        min="1"
                        max={totalActiveOperators}
                        className="form-control"
                        value={sewingForm.ops}
                        onChange={e => setSewingForm({ ...sewingForm, ops: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                        required
                      />
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                        Jumlah operator yang dialokasikan
                      </span>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Target Produktivitas (Pcs/Op/Hari): *</label>
                      <input 
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="50"
                        className="form-control"
                        value={sewingForm.prod}
                        onChange={e => setSewingForm({ ...sewingForm, prod: Math.max(0.1, parseFloat(e.target.value) || 1) })}
                        required
                      />
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                        Target output harian per operator
                      </span>
                    </div>
                  </div>

                  {/* Warning if ops exceeds total active operators */}
                  {sewingForm.ops > totalActiveOperators && (
                    <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <AlertTriangle size={15} />
                      <span>Alokasi operator ({sewingForm.ops} Op) melebihi total operator pabrik yang tersedia ({totalActiveOperators} Op)!</span>
                    </div>
                  )}
                </div>
              ) : (
                /* Mode Standar Default */
                <div style={{ background: 'var(--bg-input)', padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    Mode Standar Sample Room
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', lineHeight: 1.5 }}>
                    • Lama pengerjaan jahit: <strong>4 hari kerja</strong> (default tanpa Sabtu & Minggu).<br />
                    • Alokasi operator yang digunakan: <strong>1 operator</strong> secara default.<br />
                    • Untuk mengubah jumlah operator atau menghitung berdasarkan kuantitas & produktivitas, aktifkan centang <em>"Gunakan Formula Produktivitas Operator"</em> di atas.
                  </div>
                </div>
              )}

              {/* Live Calculation Preview Banner */}
              {(() => {
                const qty = Number(sewingModalSample.qty) || 1;
                const isCustom = Boolean(sewingForm.useCustom);
                const assignedCount = Array.isArray(sewingForm.assignedOperators) ? sewingForm.assignedOperators.length : 0;
                const ops = isCustom ? Math.max(1, Number(sewingForm.ops) || assignedCount || 1) : Math.max(1, assignedCount || 1);
                const prod = Math.max(0.1, Number(sewingForm.prod) || 0.8);
                const calculatedDays = Math.max(1, Math.ceil(qty / (ops * prod)));
                const activeDays = isCustom ? calculatedDays : 4;

                const previewMock = {
                  ...sewingModalSample,
                  operator_name: assignedCount > 0 ? sewingForm.assignedOperators.join(', ') : null,
                  operator_assignments: (sewingForm.assignedOperators || []).map(name => ({ name })),
                  use_custom_sewing: isCustom,
                  sewing_operators: ops,
                  sewing_productivity: prod,
                  sewing_lead_time_days: activeDays
                };
                const previewFleet = fleetOrdersSource.map(s =>
                  s.sample_id === sewingModalSample.sample_id ? previewMock : s
                );
                const { schedulesMap: previewSchedulesMap } = calculateFleetSampleSchedules(
                  previewFleet,
                  holidays,
                  totalActiveOperators
                );
                const previewSchedule = previewSchedulesMap[sewingModalSample.sample_id] || calculateSampleSchedule(previewMock, holidays);

                return (
                  <div style={{ background: 'var(--bg-card)', padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>Hasil Simulasi Jadwal:</span>
                      <span>Durasi Sewing: {activeDays} Hari Kerja</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, fontSize: '0.75rem' }}>
                      <div>Pola & Cutting: <strong>{previewSchedule.patternDate}</strong></div>
                      <div>Mulai Jahit: <strong>{previewSchedule.sewingStartDate}</strong></div>
                      <div>Selesai Jahit: <strong>{previewSchedule.sewingFinishDate}</strong></div>
                      {previewSchedule.hasWashing ? (
                        <div>Siklus Washing (3 hr): <strong>{previewSchedule.washingSendDate} s/d {previewSchedule.washingReceiveDate}</strong></div>
                      ) : (
                        <div>Washing: <em>Tanpa Pencucian</em></div>
                      )}
                    </div>

                    <div style={{ marginTop: 4, paddingTop: 6, borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                      <span>Estimasi Kirim ke Buyer: <strong style={{ color: previewSchedule.isDelayed ? '#f87171' : '#34d399' }}>{previewSchedule.deliveryDate}</strong></span>
                      <span className={`pcd-risk-tag ${previewSchedule.riskStatus}`}>
                        {previewSchedule.isDelayed ? 'Terlambat Target' : 'Aman Tepat Waktu'}
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setSewingModalSample(null)}>
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  <Check size={16} /> Terapkan ke Gantt Chart
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: QUICK EDIT TARGET DUE DATE & PCD */}
      {quickEditSample && (
        <div className="modal-overlay" onClick={() => setQuickEditSample(null)}>
          <div className="scanner-modal-content" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <Calendar size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>Atur Jadwal & Target Tanggal</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    {quickEditSample.sample_id} • {quickEditSample.style} {quickEditSample.color ? `• ${quickEditSample.color}` : ''}
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setQuickEditSample(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveQuickEdit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={14} color="var(--primary)" /> Required Due Date (Target Submit Buyer):
                </label>
                <input 
                  type="date" 
                  className="form-control"
                  value={quickDueDate}
                  onChange={e => setQuickDueDate(e.target.value)}
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  Tanggal batas akhir penyerahan sample ke buyer.
                </span>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={14} color="var(--accent-purple)" /> PCD Target (Planned Cut Date Bulk):
                </label>
                <input 
                  type="date" 
                  className="form-control"
                  value={quickPcdDate}
                  onChange={e => setQuickPcdDate(e.target.value)}
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  Hanya diisi jika sample terhubung dengan jadwal produksi bulk.
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setQuickEditSample(null)}>
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  <Check size={16} /> Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: IMPORT FORECAST PCD CSV / TEXT */}
      {forecastModalOpen && (
        <div className="modal-overlay" onClick={() => setForecastModalOpen(false)}>
          <div className="scanner-modal-content" style={{ maxWidth: 640 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <UploadCloud size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>Import Forecast PCD Dari Excel / CSV</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    Paste kolom Excel [Style / Sample ID, PCD Date, Target Due Date]
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setForecastModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {uploadSuccessMsg && (
                <div style={{ padding: 10, background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={16} /> {uploadSuccessMsg}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Paste Data Dari Spreadsheet:</label>
                <textarea 
                  className="form-control"
                  rows="6"
                  placeholder="Contoh:&#10;SMP-2026-101, 2026-10-25, 2026-11-05&#10;Polo Pima Shirt, 2026-10-28, 2026-11-08"
                  value={forecastInputText}
                  onChange={e => handleParseForecast(e.target.value)}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}
                />
              </div>

              {parsedForecastList.length > 0 && (
                <div style={{ maxHeight: 180, overflowY: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)' }}>
                  <table className="timeline-table" style={{ margin: 0 }}>
                    <thead>
                      <tr>
                        <th>Style / ID</th>
                        <th>Forecast PCD</th>
                        <th>Target Due</th>
                        <th>Status Cocok</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedForecastList.map((item, idx) => (
                        <tr key={idx}>
                          <td>{item.raw_style}</td>
                          <td>{item.forecast_pcd || '-'}</td>
                          <td>{item.forecast_due || '-'}</td>
                          <td>
                            {item.matched_sample ? (
                              <span style={{ color: '#34d399', fontWeight: 700 }}>✓ Cocok ({item.matched_sample.sample_id})</span>
                            ) : (
                              <span style={{ color: '#f87171' }}>✗ Tidak Ditemukan</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setForecastModalOpen(false)}>
                  Batal
                </button>
                <button 
                  type="button" 
                  className="btn-primary" 
                  disabled={parsedForecastList.filter(i => i.matched_sample).length === 0}
                  onClick={handleExecuteForecastSync}
                >
                  <Check size={16} /> Sinkronkan PCD
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: HOLIDAY MANAGER MODAL */}
      <HolidayManagerModal 
        isOpen={holidayModalOpen}
        onClose={() => setHolidayModalOpen(false)}
        holidays={holidays}
        onAddHoliday={onAddHoliday}
        onDeleteHoliday={onDeleteHoliday}
        onSeedDefaultHolidays={onSeedDefaultHolidays}
      />
    </div>
  );
}
