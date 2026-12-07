import React, { useState, useEffect } from 'react';
import { 
  Barcode, 
  QrCode, 
  Layers, 
  Calendar, 
  Package, 
  Award, 
  Users, 
  FileText, 
  Search, 
  Plus, 
  Menu, 
  X, 
  Bell, 
  Clock, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle,
  History,
  Moon,
  Sun,
  ShieldCheck,
  Database,
  Zap,
  FileSpreadsheet,
  MessageSquareCheck,
  LogOut
} from 'lucide-react';

import { supabase, isSupabaseConfigured } from './lib/supabaseClient';
import AuthGate from './components/AuthGate';

import { 
  INITIAL_BUYERS, 
  INITIAL_SIZES,
  INITIAL_PRODUCT_ITEMS,
  INITIAL_OPERATORS, 
  INITIAL_SAMPLE_ORDERS, 
  INITIAL_QC_INSPECTIONS, 
  INITIAL_BUYER_FEEDBACKS,
  INITIAL_SCAN_LOGS,
  INITIAL_DEFECT_AREAS,
  INITIAL_DEFECT_TYPES,
  STAGES_CONFIG 
} from './data/mockData';

import { DEMO_MODE } from './config/appConfig';
import {
  DEMO_BUYERS,
  DEMO_SAMPLE_TYPES,
  DEMO_SIZES,
  DEMO_PRODUCT_ITEMS,
  DEMO_HOLIDAYS,
  DEMO_OPERATORS,
  DEMO_DEFECT_AREAS,
  DEMO_DEFECT_TYPES,
  DEMO_SAMPLE_ORDERS,
  DEMO_QC_INSPECTIONS,
  DEMO_BUYER_FEEDBACKS,
  DEMO_SCAN_LOGS,
  DEMO_PRE_PRODUCTION_ORDERS
} from './data/demoData';

import {
  calculateFleetSampleSchedules,
  isSamplePendingSubmit,
  isOperatorAvailable,
  getEffectiveOperatorCapacity,
  applyScheduleToSampleObject,
  enrichNewSampleWithAutoPlan,
  enrichBulkSamplesWithAutoPlan
} from './utils/workingDays';

import KanbanPipeline from './components/KanbanPipeline';
import AutoPlanningEngine from './components/AutoPlanningEngine';
import PlanningSimulationView from './components/PlanningSimulationView';
import MaterialReadinessGate from './components/MaterialReadinessGate';
import QcInspectionSuite from './components/QcInspectionSuite';
import PreProductionFollowUp from './components/PreProductionFollowUp';
import BuyerFeedbackManager from './components/BuyerFeedbackManager';
import OperatorWorkforce from './components/OperatorWorkforce';
import ScannerModal from './components/ScannerModal';
import SampleDetailModal from './components/SampleDetailModal';
import NewSampleModal from './components/NewSampleModal';
import MasterDataManager from './components/MasterDataManager';

import { 
  checkBackendHealth, 
  fetchSampleOrders, 
  fetchOperators,
  createOperator,
  updateOperator,
  deleteOperator,
  seedDefaultOperators,
  fetchBuyers,
  createBuyer,
  updateBuyer,
  deleteBuyer,
  seedDefaultBuyers,
  fetchSampleTypes,
  createSampleType,
  updateSampleType,
  deleteSampleType,
  seedDefaultSampleTypes,
  fetchSizes,
  createSize,
  updateSize,
  deleteSize,
  seedDefaultSizes,
  fetchProductItems,
  createProductItem,
  updateProductItem,
  deleteProductItem,
  seedDefaultProductItems,
  fetchHolidays,
  createHoliday,
  deleteHoliday,
  seedDefaultHolidays,
  fetchDefectAreas,
  createDefectArea,
  updateDefectArea,
  deleteDefectArea,
  seedDefaultDefectAreas,
  fetchDefectTypes,
  createDefectType,
  updateDefectType,
  deleteDefectType,
  seedDefaultDefectTypes,
  fetchScanLogs,
  fetchQcInspections,
  fetchPreProductionOrders,
  saveBulkPreProductionOrders,
  createPreProductionOrder,
  updatePreProductionOrder,
  deletePreProductionOrder,
  clearPreProductionOrders,
  fetchBuyerFeedbacks,
  createBuyerFeedback,
  updateBuyerFeedback,
  deleteBuyerFeedback,
  advanceSampleStage, 
  deleteSampleOrder,
  updateMaterialReadiness, 
  updateAutoPlanning, 
  syncForecastPcd,
  saveQcInspection, 
  createSampleOrder,
  saveBulkSampleOrders,
  updateOperatorAvailability,
  updateSampleOrderActuals,
  holdSampleOrder,
  resumeSampleOrder,
  cancelSampleOrder
} from './services/api';

export default function App() {
  // Database States mirroring schema.sql
  // DEMO_MODE (src/config/appConfig.js) -> seluruh state memakai data dummy Ann Taylor (ATR) tanpa MySQL
  const [buyers, setBuyers] = useState(DEMO_MODE ? DEMO_BUYERS : INITIAL_BUYERS);
  const [sampleTypes, setSampleTypes] = useState(DEMO_MODE ? DEMO_SAMPLE_TYPES : []);
  const [sizes, setSizes] = useState(DEMO_MODE ? DEMO_SIZES : INITIAL_SIZES);
  const [productItems, setProductItems] = useState(DEMO_MODE ? DEMO_PRODUCT_ITEMS : INITIAL_PRODUCT_ITEMS);
  const [holidays, setHolidays] = useState(DEMO_MODE ? DEMO_HOLIDAYS : []);
  const [operators, setOperators] = useState(DEMO_MODE ? DEMO_OPERATORS : INITIAL_OPERATORS);
  const [defectAreas, setDefectAreas] = useState(DEMO_MODE ? DEMO_DEFECT_AREAS : INITIAL_DEFECT_AREAS);
  const [defectTypes, setDefectTypes] = useState(DEMO_MODE ? DEMO_DEFECT_TYPES : INITIAL_DEFECT_TYPES);
  const [sampleOrders, setSampleOrders] = useState(DEMO_MODE ? DEMO_SAMPLE_ORDERS : INITIAL_SAMPLE_ORDERS);
  const [inspections, setInspections] = useState(DEMO_MODE ? DEMO_QC_INSPECTIONS : INITIAL_QC_INSPECTIONS);
  const [buyerFeedbacks, setBuyerFeedbacks] = useState(DEMO_MODE ? DEMO_BUYER_FEEDBACKS : INITIAL_BUYER_FEEDBACKS);
  const [scanLogs, setScanLogs] = useState(DEMO_MODE ? DEMO_SCAN_LOGS : INITIAL_SCAN_LOGS);
  const [preProductionOrders, setPreProductionOrders] = useState(DEMO_MODE ? DEMO_PRE_PRODUCTION_ORDERS : []);

  // Backend Health & Auth States
  const [dbStatus, setDbStatus] = useState({ online: false, dbConnected: false, demo: DEMO_MODE, dialect: 'postgres' });
  const [authSession, setAuthSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(!DEMO_MODE && isSupabaseConfigured);

  // UI States
  const [activeTab, setActiveTab] = useState('KANBAN'); // 'KANBAN' | 'PLANNING' | 'SIMULATION' | 'PRE_PRODUCTION' | 'MATERIAL' | 'QC' | 'OPERATORS' | 'MASTER' | 'LOGS'
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Monitor Supabase Auth Session
  React.useEffect(() => {
    if (DEMO_MODE || !isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return undefined;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setAuthSession(data?.session || null);
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setAuthSession(session || null);
      setAuthLoading(false);
    });
    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // Load Backend Data on mount & after login
  React.useEffect(() => {
    async function checkDb() {
      // Mode Demo: jangan sentuh database, gunakan data dummy saja
      if (DEMO_MODE) {
        setDbStatus({ online: false, dbConnected: false, demo: true });
        return;
      }
      if (isSupabaseConfigured && !authSession) {
        return;
      }
      const health = await checkBackendHealth();
      setDbStatus(health);
      if (health.online && health.dbConnected) {
        const liveOrders = await fetchSampleOrders();
        if (liveOrders !== null) setSampleOrders(liveOrders);

        const liveOps = await fetchOperators();
        if (liveOps !== null) setOperators(liveOps);

        const liveBuyers = await fetchBuyers();
        if (liveBuyers !== null) setBuyers(liveBuyers);

        const liveTypes = await fetchSampleTypes();
        if (liveTypes !== null) setSampleTypes(liveTypes);

        const liveSizes = await fetchSizes();
        if (liveSizes !== null) setSizes(liveSizes);

        const liveProductItems = await fetchProductItems();
        if (liveProductItems !== null) setProductItems(liveProductItems);

        const liveHolidays = await fetchHolidays();
        if (liveHolidays !== null) setHolidays(liveHolidays);

        const liveDefectAreas = await fetchDefectAreas();
        if (liveDefectAreas !== null) setDefectAreas(liveDefectAreas);

        const liveDefectTypes = await fetchDefectTypes();
        if (liveDefectTypes !== null) setDefectTypes(liveDefectTypes);

        const liveLogs = await fetchScanLogs();
        if (liveLogs !== null) setScanLogs(liveLogs);

        const liveQc = await fetchQcInspections();
        if (liveQc !== null) setInspections(liveQc);

        const livePreProd = await fetchPreProductionOrders();
        if (livePreProd !== null) setPreProductionOrders(livePreProd);

        const liveFeedbacks = await fetchBuyerFeedbacks();
        if (liveFeedbacks !== null) setBuyerFeedbacks(liveFeedbacks);
      }
    }
    checkDb();
  }, [authSession?.access_token]);

  // Modals
  const [scannerOpen, setScannerOpen] = useState(false);
  const [selectedSampleForDetail, setSelectedSampleForDetail] = useState(null);
  const [newSampleModalOpen, setNewSampleModalOpen] = useState(false);
  const [newSampleModalInitialTab, setNewSampleModalInitialTab] = useState('MANUAL');

  // Theme toggle
  const toggleTheme = () => {
    const nextTheme = isDarkMode ? 'light' : 'dark';
    setIsDarkMode(!isDarkMode);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Filter samples based on search query
  const filteredSamples = sampleOrders.filter(s => {
    const q = searchQuery.toLowerCase();
    return s.sample_id.toLowerCase().includes(q) ||
           s.style.toLowerCase().includes(q) ||
           s.buyer_name.toLowerCase().includes(q) ||
           s.model.toLowerCase().includes(q);
  });

  // Action: Advance Stage via Scanner or UI (supports backdating with customDate)
  const handleScanAdvanceStage = (sampleId, nextStage, operatorIds = [], notes = '', customDate = null) => {
    const effectiveTime = customDate ? new Date(customDate).toISOString() : new Date().toISOString();

    if (dbStatus.online && dbStatus.dbConnected) {
      advanceSampleStage(sampleId, nextStage, operatorIds, notes, customDate);
    }
    
    setSampleOrders(prev => prev.map(sample => {
      if (sample.sample_id === sampleId) {
        const updateData = { 
          ...sample, 
          status: nextStage, 
          status_sample: nextStage, 
          updated_at: effectiveTime 
        };

        // Set timestamps according to stage
        if (nextStage === 'CUTTING') {
          updateData.date_actual_cutting = effectiveTime;
          updateData.actual_cutting = effectiveTime;
          // Ketentuan 1: Sudah potong belum sewing -> Pola, Marker, Kain OK, Trims belum
          updateData.is_pattern_received = true;
          updateData.is_marker_received = true;
          updateData.is_fabric_received = true;
          updateData.date_fabric_received = updateData.date_fabric_received || effectiveTime.slice(0, 10);
          updateData.date_actual_pattern_ready = updateData.date_actual_pattern_ready || effectiveTime.slice(0, 10);
          updateData.trim_status = sample.trim_status || 'NOT_RECEIVED';
        } else if (nextStage === 'PRINT_EMBRO') {
          updateData.date_embro_print_send = effectiveTime;
          updateData.actual_send_print_embro = effectiveTime;
          // Ketentuan 1: Sudah potong belum sewing -> Pola, Marker, Kain OK, Trims belum
          updateData.is_pattern_received = true;
          updateData.is_marker_received = true;
          updateData.is_fabric_received = true;
          updateData.date_fabric_received = updateData.date_fabric_received || effectiveTime.slice(0, 10);
          updateData.date_actual_pattern_ready = updateData.date_actual_pattern_ready || effectiveTime.slice(0, 10);
          updateData.trim_status = sample.trim_status || 'NOT_RECEIVED';
        } else if (nextStage === 'SEWING') {
          updateData.actual_sewing_start = effectiveTime;
          // Ketentuan 2: Sudah sewing (artinya sudah potong) -> Pola, Marker, Kain, Trims OK
          updateData.is_pattern_received = true;
          updateData.is_marker_received = true;
          updateData.is_fabric_received = true;
          updateData.trim_status = 'RECEIVED';
          updateData.date_trims_received = updateData.date_trims_received || effectiveTime.slice(0, 10);
          updateData.date_fabric_received = updateData.date_fabric_received || effectiveTime.slice(0, 10);
          updateData.date_actual_pattern_ready = updateData.date_actual_pattern_ready || effectiveTime.slice(0, 10);
          updateData.date_actual_cutting = updateData.date_actual_cutting || effectiveTime;
        } else if (nextStage === 'WASHING') {
          updateData.date_washing_send = effectiveTime;
          updateData.actual_send_washing = effectiveTime;
          // Ketentuan 2: Sudah sewing -> Pola, Marker, Kain, Trims OK
          updateData.is_pattern_received = true;
          updateData.is_marker_received = true;
          updateData.is_fabric_received = true;
          updateData.trim_status = 'RECEIVED';
          updateData.date_trims_received = updateData.date_trims_received || effectiveTime.slice(0, 10);
        } else if (nextStage === 'QC') {
          updateData.actual_sewing_finish = effectiveTime;
          // Ketentuan 2: Sudah sewing -> Pola, Marker, Kain, Trims OK
          updateData.is_pattern_received = true;
          updateData.is_marker_received = true;
          updateData.is_fabric_received = true;
          updateData.trim_status = 'RECEIVED';
          updateData.date_trims_received = updateData.date_trims_received || effectiveTime.slice(0, 10);
        } else if (nextStage === 'COMPLETED') {
          updateData.actual_qc_completed = effectiveTime;
          updateData.actual_complete = effectiveTime.slice(0, 10);
          updateData.actual_submit = effectiveTime.slice(0, 10);
          // Ketentuan 2: Sudah sewing -> Pola, Marker, Kain, Trims OK
          updateData.is_pattern_received = true;
          updateData.is_marker_received = true;
          updateData.is_fabric_received = true;
          updateData.trim_status = 'RECEIVED';
          updateData.date_trims_received = updateData.date_trims_received || effectiveTime.slice(0, 10);
        }

        return updateData;
      }
      return sample;
    }));

    // Record in scan_logs table
    const newScanLog = {
      scan_id: `SCN-${Date.now().toString().slice(-4)}`,
      sample_id: sampleId,
      stage: nextStage,
      operator_ids: operatorIds,
      scanned_at: effectiveTime,
      notes: notes || (customDate ? `Stage dimajukan ke ${nextStage} (Tanggal: ${customDate.slice(0, 10)}).` : `Stage berhasil dimajukan ke ${nextStage} melalui scanner.`)
    };
    setScanLogs(prev => [newScanLog, ...prev]);
  };

  // Action: Hold Sample Order by Buyer
  const handleHoldSampleOrder = async (sampleId, reason, customDate = null) => {
    let result = null;
    if (dbStatus.online && dbStatus.dbConnected) {
      result = await holdSampleOrder(sampleId, reason, customDate);
      if (result && result.success === false) {
        alert(result.error || 'Gagal memproses hold sample order');
        return false;
      }
    }

    const effectiveTime = customDate ? new Date(customDate).toISOString() : new Date().toISOString();

    setSampleOrders(prev => prev.map(sample => {
      if (sample.sample_id === sampleId) {
        const curStage = sample.status_sample || sample.status || 'DRAFT';
        return {
          ...sample,
          status: 'ON_HOLD',
          status_sample: 'ON_HOLD',
          previous_stage: curStage,
          hold_reason: reason,
          hold_date: effectiveTime,
          is_on_hold: true,
          updated_at: effectiveTime
        };
      }
      return sample;
    }));

    setSelectedSampleForDetail(prev => {
      if (prev && prev.sample_id === sampleId) {
        const curStage = prev.status_sample || prev.status || 'DRAFT';
        return {
          ...prev,
          status: 'ON_HOLD',
          status_sample: 'ON_HOLD',
          previous_stage: curStage,
          hold_reason: reason,
          hold_date: effectiveTime,
          is_on_hold: true,
          updated_at: effectiveTime
        };
      }
      return prev;
    });

    const newLog = {
      scan_id: `SCN-HLD-${Date.now().toString().slice(-6)}`,
      sample_id: sampleId,
      stage: 'ON_HOLD',
      operator_ids: [],
      notes: `[HOLD BUYER] ${reason}`,
      scanned_at: effectiveTime
    };
    setScanLogs(prev => [newLog, ...prev]);

    return true;
  };

  // Action: Resume / Unhold Sample Order
  const handleResumeSampleOrder = async (sampleId, notes = '', customDate = null) => {
    let result = null;
    if (dbStatus.online && dbStatus.dbConnected) {
      result = await resumeSampleOrder(sampleId, notes, customDate);
      if (result && result.success === false) {
        alert(result.error || 'Gagal mengaktifkan kembali sample order');
        return false;
      }
    }

    const effectiveTime = customDate ? new Date(customDate).toISOString() : new Date().toISOString();

    setSampleOrders(prev => prev.map(sample => {
      if (sample.sample_id === sampleId) {
        const restoreStage = (sample.previous_stage && sample.previous_stage !== 'ON_HOLD') ? sample.previous_stage : 'DRAFT';
        return {
          ...sample,
          status: restoreStage,
          status_sample: restoreStage,
          hold_reason: null,
          hold_date: null,
          is_on_hold: false,
          updated_at: effectiveTime
        };
      }
      return sample;
    }));

    setSelectedSampleForDetail(prev => {
      if (prev && prev.sample_id === sampleId) {
        const restoreStage = (prev.previous_stage && prev.previous_stage !== 'ON_HOLD') ? prev.previous_stage : 'DRAFT';
        return {
          ...prev,
          status: restoreStage,
          status_sample: restoreStage,
          hold_reason: null,
          hold_date: null,
          is_on_hold: false,
          updated_at: effectiveTime
        };
      }
      return prev;
    });

    const newLog = {
      scan_id: `SCN-RSM-${Date.now().toString().slice(-6)}`,
      sample_id: sampleId,
      stage: selectedSampleForDetail?.previous_stage || 'DRAFT',
      operator_ids: [],
      notes: `[RESUME / UNHOLD] Sample order diaktifkan kembali. ${notes || ''}`,
      scanned_at: effectiveTime
    };
    setScanLogs(prev => [newLog, ...prev]);

    return true;
  };

  // Action: Cancel Sample Order by Buyer
  const handleCancelSampleOrder = async (sampleId, reason, customDate = null) => {
    let result = null;
    if (dbStatus.online && dbStatus.dbConnected) {
      result = await cancelSampleOrder(sampleId, reason, customDate);
      if (result && result.success === false) {
        alert(result.error || 'Gagal membatalkan sample order');
        return false;
      }
    }

    const effectiveTime = customDate ? new Date(customDate).toISOString() : new Date().toISOString();

    setSampleOrders(prev => prev.map(sample => {
      if (sample.sample_id === sampleId) {
        const curStage = sample.status_sample || sample.status || 'DRAFT';
        return {
          ...sample,
          status: 'CANCELLED',
          status_sample: 'CANCELLED',
          previous_stage: curStage,
          cancel_reason: reason,
          cancel_date: effectiveTime,
          is_cancelled: true,
          updated_at: effectiveTime
        };
      }
      return sample;
    }));

    setSelectedSampleForDetail(prev => {
      if (prev && prev.sample_id === sampleId) {
        const curStage = prev.status_sample || prev.status || 'DRAFT';
        return {
          ...prev,
          status: 'CANCELLED',
          status_sample: 'CANCELLED',
          previous_stage: curStage,
          cancel_reason: reason,
          cancel_date: effectiveTime,
          is_cancelled: true,
          updated_at: effectiveTime
        };
      }
      return prev;
    });

    const newLog = {
      scan_id: `SCN-CNC-${Date.now().toString().slice(-6)}`,
      sample_id: sampleId,
      stage: 'CANCELLED',
      operator_ids: [],
      notes: `[CANCEL BUYER] ${reason}`,
      scanned_at: effectiveTime
    };
    setScanLogs(prev => [newLog, ...prev]);

    return true;
  };

  // Action: Assign Operator
  const handleAssignOperator = (sampleId, operatorId) => {
    const op = operators.find(o => o.operator_id === operatorId);
    if (!op) return;

    const now = new Date().toISOString();

    setSampleOrders(prev => prev.map(sample => {
      if (sample.sample_id === sampleId) {
        const existingAssignments = sample.operator_assignments || [];
        const updatedAssignments = [
          ...existingAssignments.filter(a => a.operator_id !== operatorId),
          { operator_id: op.operator_id, operator_name: op.name, assigned_at: now }
        ];

        return {
          ...sample,
          operator_count: updatedAssignments.length,
          operator_assignments: updatedAssignments,
          updated_at: now
        };
      }
      return sample;
    }));

    // Mark operator as assigned
    setOperators(prev => prev.map(o => {
      if (o.operator_id === operatorId) {
        return { ...o, is_available: false, current_active_task: sampleId };
      }
      return o;
    }));

    // Record in scan_logs
    const newScanLog = {
      scan_id: `SCN-${Date.now().toString().slice(-4)}`,
      sample_id: sampleId,
      stage: 'ASSIGN_OPERATOR',
      operator_ids: [operatorId],
      scanned_at: now,
      notes: `Operator ${op.name} (${op.skill_level}) dialokasikan untuk sample ini.`
    };
    setScanLogs(prev => [newScanLog, ...prev]);
  };

  // Action: Toggle Material readiness in Pre-production gate
  const handleToggleMaterial = (sampleId, field, value) => {
    const now = new Date().toISOString();
    if (dbStatus.online && dbStatus.dbConnected) {
      updateMaterialReadiness(sampleId, { [field]: value });
    }
    setSampleOrders(prev => prev.map(sample => {
      if (sample.sample_id === sampleId) {
        return {
          ...sample,
          [field]: value,
          updated_at: now
        };
      }
      return sample;
    }));
  };

  // Helper: Recompute capacity-aware schedules across active sample orders in React state
  const rebalanceActiveSampleOrders = (ordersList, opsList, holList) => {
    if (!Array.isArray(ordersList) || ordersList.length === 0) return ordersList;
    const capacity = getEffectiveOperatorCapacity(opsList);
    const { schedulesMap } = calculateFleetSampleSchedules(ordersList, holList, capacity);
    return ordersList.map(s => {
      if (!isSamplePendingSubmit(s)) return s;
      const sched = schedulesMap[s.sample_id];
      return sched ? applyScheduleToSampleObject(s, sched) : s;
    });
  };

  // Action: Update Auto-Planning
  const handleUpdatePlanning = async (sampleId, planningUpdates) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      await updateAutoPlanning(sampleId, planningUpdates);
    }
    setSampleOrders(prev => {
      const updated = prev.map(sample => {
        if (sample.sample_id === sampleId) {
          return {
            ...sample,
            ...planningUpdates,
            updated_at: new Date().toISOString()
          };
        }
        return sample;
      });
      return rebalanceActiveSampleOrders(updated, operators, holidays);
    });
  };

  // Action: REPLAN berdasarkan tanggal Setting Start yang di-set manual
  // settingStartMap: { [sample_id]: 'YYYY-MM-DD' | null }  (null = kembali ke perhitungan default)
  const handleReplanSettingStart = async (settingStartMap = {}) => {
    const changedIds = Object.keys(settingStartMap);
    const nowIso = new Date().toISOString();

    const merged = sampleOrders.map(s => {
      if (!Object.prototype.hasOwnProperty.call(settingStartMap, s.sample_id)) return s;
      return { ...s, setting_start_date: settingStartMap[s.sample_id] || null, updated_at: nowIso };
    });
    const replanned = rebalanceActiveSampleOrders(merged, operators, holidays);

    // Hitung order yang jadwal SEW / KIRIM-nya berubah akibat replan
    const beforeMap = new Map(sampleOrders.map(s => [s.sample_id, s]));
    const movedSamples = replanned.filter(s => {
      const prev = beforeMap.get(s.sample_id);
      if (!prev || !isSamplePendingSubmit(s)) return false;
      return prev.plan_sewing_start !== s.plan_sewing_start || prev.plan_delivery_date !== s.plan_delivery_date;
    });

    setSampleOrders(replanned);

    if (dbStatus.online && dbStatus.dbConnected) {
      const idsToPersist = new Set([...changedIds, ...movedSamples.map(s => s.sample_id)]);
      for (const id of idsToPersist) {
        const s = replanned.find(x => x.sample_id === id);
        if (!s) continue;
        await updateAutoPlanning(id, {
          setting_start_date: s.setting_start_date || null,
          plan_pattern_ready: s.plan_pattern_ready,
          plan_pattern_date: s.plan_pattern_date,
          plan_cutting: s.plan_cutting,
          plan_cutting_date: s.plan_cutting_date,
          plan_sewing_start: s.plan_sewing_start,
          plan_sewing_finish: s.plan_sewing_finish,
          plan_washing_send: s.plan_washing_send,
          plan_washing_receive: s.plan_washing_receive,
          plan_delivery_date: s.plan_delivery_date,
          planned_start_date: s.planned_start_date,
          estimated_finish_date: s.estimated_finish_date,
          pcd_risk_status: s.pcd_risk_status
        });
      }
    }

    if (changedIds.length > 0) {
      const replanLog = {
        scan_id: `SCN-${Date.now().toString().slice(-4)}`,
        sample_id: changedIds[0],
        stage: 'REPLAN',
        operator_ids: [],
        scanned_at: nowIso,
        notes: `Replan Setting Start untuk ${changedIds.length} order (${changedIds.join(', ')}). ${movedSamples.length} order jadwalnya ter-update.`
      };
      setScanLogs(prev => [replanLog, ...prev]);
    }

    return {
      success: true,
      appliedCount: changedIds.length,
      movedCount: movedSamples.length,
      movedIds: movedSamples.map(s => s.sample_id)
    };
  };

  // Action: Apply Simulation Result to Live Planning
  const handleApplySimulation = async ({ urgentSample, impactedUpdates = [] }) => {
    // 1. Create urgent sample
    if (dbStatus.online && dbStatus.dbConnected) {
      await createSampleOrder(urgentSample);
    }
    setSampleOrders(prev => [urgentSample, ...prev]);

    // Create initial scan log for urgent order
    const initialLog = {
      scan_id: `SCN-${Date.now().toString().slice(-4)}`,
      sample_id: urgentSample.sample_id,
      stage: 'DRAFT',
      operator_ids: [],
      scanned_at: new Date().toISOString(),
      notes: `Sample urgent (${urgentSample.style}) resmi diterapkan melalui Simulasi Planning.`
    };
    setScanLogs(prev => [initialLog, ...prev]);

    // 2. Batch update impacted samples planning
    for (const { sample_id, updates } of impactedUpdates) {
      if (dbStatus.online && dbStatus.dbConnected) {
        await updateAutoPlanning(sample_id, updates);
      }
      setSampleOrders(prev => prev.map(s => s.sample_id === sample_id ? { ...s, ...updates, updated_at: new Date().toISOString() } : s));
    }
  };

  // Action: Sync Forecast PCD
  const handleSyncForecastPcd = async (forecastItems) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      await syncForecastPcd(forecastItems);
    }
    setSampleOrders(prev => {
      const updated = prev.map(sample => {
        const match = forecastItems.find(f => 
          (f.sample_id && f.sample_id === sample.sample_id) ||
          (f.style && f.style.toLowerCase() === (sample.style || '').toLowerCase())
        );
        if (match) {
          return {
            ...sample,
            pcd_date: match.pcd_date || sample.pcd_date,
            target_submit_due_date: match.target_submit_due_date || sample.target_submit_due_date,
            updated_at: new Date().toISOString()
          };
        }
        return sample;
      });
      return rebalanceActiveSampleOrders(updated, operators, holidays);
    });
  };

  // Action: Save QC Inspection
  const handleSaveInspection = (inspectionData) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      saveQcInspection(inspectionData);
    }
    setInspections(prev => [inspectionData, ...prev]);
    // If passed or minor touchup, optionally move to COMPLETED
    if (inspectionData.result === 'PASS' || inspectionData.result === 'PASS_WITH_MINOR_TOUCHUP') {
      handleScanAdvanceStage(inspectionData.sample_id, 'COMPLETED');
    }
  };

  // Action: Toggle Operator Availability
  const handleToggleAvailability = (operatorId) => {
    const target = operators.find(o => o.operator_id === operatorId);
    const nextAvailable = target ? !isOperatorAvailable(target) : true;
    if (target && dbStatus.online && dbStatus.dbConnected) {
      updateOperatorAvailability(operatorId, nextAvailable);
    }
    const nextOperators = operators.map(op => {
      if (op.operator_id === operatorId) {
        return {
          ...op,
          is_available: nextAvailable,
          current_active_task: nextAvailable ? null : op.current_active_task
        };
      }
      return op;
    });
    setOperators(nextOperators);
    setSampleOrders(prev => rebalanceActiveSampleOrders(prev, nextOperators, holidays));
  };

  // Action: Add new sample (auto-planned considering available operators)
  const handleAddSample = async (newSample) => {
    const enrichedSample = enrichNewSampleWithAutoPlan(newSample, sampleOrders, operators, holidays);
    const localReadySample = {
      ...enrichedSample,
      target_submit_due_date: enrichedSample.target_submit_due_date || enrichedSample.plan_delivery_date
    };

    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await createSampleOrder(newSample);
      const savedSample = (res && res.data) ? res.data : localReadySample;
      setSampleOrders(prev => rebalanceActiveSampleOrders([savedSample, ...prev], operators, holidays));
    } else {
      setSampleOrders(prev => rebalanceActiveSampleOrders([localReadySample, ...prev], operators, holidays));
    }

    // Create initial scan log
    const initialLog = {
      scan_id: `SCN-${Date.now().toString().slice(-4)}`,
      sample_id: newSample.sample_id,
      stage: 'DRAFT',
      operator_ids: [],
      scanned_at: new Date().toISOString(),
      notes: 'Sample order terdaftar di Sample Room & Barcode diterbitkan.'
    };
    setScanLogs(prev => [initialLog, ...prev]);
  };

  // Action: Add bulk samples from Excel (auto-planned considering available operators)
  const handleAddBulkSamples = async (newSamples, replaceExisting = false) => {
    const baseExisting = replaceExisting ? [] : sampleOrders;
    const enrichedBatch = enrichBulkSamplesWithAutoPlan(newSamples, baseExisting, operators, holidays).map(s => ({
      ...s,
      target_submit_due_date: s.target_submit_due_date || s.plan_delivery_date
    }));

    let result = { success: true, inserted_count: enrichedBatch.length };
    if (dbStatus.online && dbStatus.dbConnected) {
      result = await saveBulkSampleOrders(newSamples, replaceExisting);
      if (result && result.success === false) {
        return result;
      }

      const [liveOrders, liveBuyers, liveTypes, liveItems, liveScanLogs] = await Promise.all([
        fetchSampleOrders(),
        fetchBuyers(),
        fetchSampleTypes(),
        fetchProductItems(),
        fetchScanLogs()
      ]);
      if (liveBuyers !== null) setBuyers(liveBuyers);
      if (liveTypes !== null) setSampleTypes(liveTypes);
      if (liveItems !== null) setProductItems(liveItems);
      if (liveScanLogs !== null) setScanLogs(liveScanLogs);
      if (liveOrders !== null) {
        setSampleOrders(liveOrders);
      } else {
        setSampleOrders(prev =>
          rebalanceActiveSampleOrders(replaceExisting ? enrichedBatch : [...enrichedBatch, ...prev], operators, holidays)
        );
      }
      return result;
    }

    setSampleOrders(prev =>
      rebalanceActiveSampleOrders(replaceExisting ? enrichedBatch : [...enrichedBatch, ...prev], operators, holidays)
    );

    // Create initial scan logs (offline fallback)
    const newLogs = newSamples.map((sample, idx) => ({
      scan_id: `SCN-${Date.now().toString().slice(-4)}-${idx + 1}`,
      sample_id: sample.sample_id,
      stage: sample.status || 'DRAFT',
      operator_ids: [],
      scanned_at: new Date().toISOString(),
      notes: 'Sample order terdaftar via Upload File Excel (sample_orders & sample_order_details).'
    }));
    setScanLogs(prev => (replaceExisting ? newLogs : [...newLogs, ...prev]));
    return result;
  };

  // Action: Delete Sample Order from Database & State
  const handleDeleteSampleOrder = async (sampleId) => {
    if (!sampleId) return;
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await deleteSampleOrder(sampleId);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menghapus sample order dari database');
        return;
      }
    }
    setSampleOrders(prev => {
      const remaining = prev.filter(s => s.sample_id !== sampleId && s.id !== sampleId);
      return rebalanceActiveSampleOrders(remaining, operators, holidays);
    });
    setSelectedSampleForDetail(null);
  };

  // Action: Update Milestone Actual Dates (Plan vs Actual Revision & Backdate)
  const handleUpdateActuals = async (sampleId, actualsPayload) => {
    if (!sampleId) return;
    const nowIso = new Date().toISOString();

    if (dbStatus.online && dbStatus.dbConnected) {
      await updateSampleOrderActuals(sampleId, actualsPayload);
    }

    setSampleOrders(prev => {
      const updated = prev.map(s => {
        if (s.sample_id === sampleId || s.id === sampleId) {
          const nextSettingStart =
            actualsPayload.actual_sewing_start !== undefined && actualsPayload.actual_sewing_start
              ? actualsPayload.actual_sewing_start
              : s.setting_start_date;
          return {
            ...s,
            ...actualsPayload,
            setting_start_date: nextSettingStart,
            updated_at: nowIso
          };
        }
        return s;
      });
      return rebalanceActiveSampleOrders(updated, operators, holidays);
    });

    // Keep selected sample modal in sync
    setSelectedSampleForDetail(prev => {
      if (!prev || (prev.sample_id !== sampleId && prev.id !== sampleId)) return prev;
      return { ...prev, ...actualsPayload, updated_at: nowIso };
    });

    const changedKeys = Object.keys(actualsPayload).filter(k => actualsPayload[k] !== undefined);
    if (changedKeys.length > 0) {
      const log = {
        scan_id: `ACT-${Date.now().toString().slice(-4)}`,
        sample_id: sampleId,
        stage: 'REVISI_AKTUAL',
        operator_ids: [],
        scanned_at: nowIso,
        notes: `Update/Revisi tanggal aktual (${changedKeys.join(', ')}).`
      };
      setScanLogs(prev => [log, ...prev]);
    }
  };

  // Master Buyer Actions
  const handleSaveBuyer = async (buyerData, id = null) => {
    if (id) {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await updateBuyer(id, buyerData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal update buyer');
          return res;
        }
      }
      setBuyers(prev => prev.map(b => b.id === id ? { ...b, ...buyerData } : b));
      return { success: true };
    } else {
      const newId = `BUY-${Date.now().toString().slice(-4)}`;
      const fullData = { id: newId, ...buyerData };
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await createBuyer(fullData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal membuat buyer');
          return res;
        }
        if (res && res.data) {
          setBuyers(prev => [...prev, res.data]);
          return { success: true };
        }
      }
      setBuyers(prev => [...prev, fullData]);
      return { success: true };
    }
  };

  const handleDeleteBuyer = async (id) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await deleteBuyer(id);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menghapus buyer');
        return;
      }
    }
    setBuyers(prev => prev.filter(b => b.id !== id));
  };

  const handleSeedDefaultBuyers = async () => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await seedDefaultBuyers();
      if (res && res.success) {
        if (res.data) setBuyers(res.data);
        alert(res.message || 'Daftar buyer standar berhasil dimuat ke database master.');
      } else {
        alert(res?.error || 'Gagal memuat buyer standar');
      }
    } else {
      setBuyers(INITIAL_BUYERS);
      alert('Mode Offline: Memuat preset buyer standar.');
    }
  };

  // Master Sample Type Actions
  const handleSaveSampleType = async (typeData, id = null) => {
    if (id) {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await updateSampleType(id, typeData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal update jenis sample');
          return res;
        }
      }
      setSampleTypes(prev => prev.map(st => st.id === id ? { ...st, ...typeData } : st));
      return { success: true };
    } else {
      const newId = `ST-${Date.now().toString().slice(-4)}`;
      const fullData = { id: newId, ...typeData };
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await createSampleType(fullData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal membuat jenis sample');
          return res;
        }
        if (res && res.data) {
          setSampleTypes(prev => [...prev, res.data]);
          return { success: true };
        }
      }
      setSampleTypes(prev => [...prev, fullData]);
      return { success: true };
    }
  };

  const handleDeleteSampleType = async (id) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await deleteSampleType(id);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menghapus jenis sample');
        return;
      }
    }
    setSampleTypes(prev => prev.filter(st => st.id !== id));
  };

  const handleSeedDefaultSampleTypes = async () => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await seedDefaultSampleTypes();
      if (res && res.success) {
        if (res.data) setSampleTypes(res.data);
        alert(res.message || 'Daftar jenis sample standar berhasil dimuat ke database.');
      } else {
        alert(res?.error || 'Gagal memuat jenis sample standar');
      }
    } else {
      setSampleTypes(DEMO_SAMPLE_TYPES);
      alert('Mode Offline: Memuat preset jenis sample standar.');
    }
  };

  const handleSaveSize = async (sizeData, id = null) => {
    if (id) {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await updateSize(id, sizeData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal update master size');
          return res;
        }
      }
      setSizes(prev => prev.map(sz => sz.id === id ? { ...sz, ...sizeData } : sz).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)));
      return { success: true };
    } else {
      const newId = `SZ-${Date.now().toString().slice(-4)}`;
      const fullData = { id: newId, ...sizeData };
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await createSize(fullData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal membuat master size');
          return res;
        }
        if (res && res.data) {
          setSizes(prev => [...prev, res.data].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)));
          return { success: true };
        }
      }
      setSizes(prev => [...prev, fullData].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)));
      return { success: true };
    }
  };

  const handleDeleteSize = async (id) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await deleteSize(id);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menghapus master size');
        return;
      }
    }
    setSizes(prev => prev.filter(sz => sz.id !== id));
  };

  const handleSeedDefaultSizes = async () => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await seedDefaultSizes();
      if (res && res.success) {
        if (res.data) setSizes(res.data);
        alert(res.message || 'Ukuran standar berhasil dimuat ke database master.');
      } else {
        alert(res?.error || 'Gagal memuat ukuran standar');
      }
    } else {
      const fallbackDefaults = [
        { id: 'SZ-XS', size_name: 'XS', category: 'Alpha (Atasan/Kaos)', sort_order: 1, description: 'Extra Small' },
        { id: 'SZ-S', size_name: 'S', category: 'Alpha (Atasan/Kaos)', sort_order: 2, description: 'Small' },
        { id: 'SZ-M', size_name: 'M', category: 'Alpha (Atasan/Kaos)', sort_order: 3, description: 'Medium' },
        { id: 'SZ-L', size_name: 'L', category: 'Alpha (Atasan/Kaos)', sort_order: 4, description: 'Large' },
        { id: 'SZ-XL', size_name: 'XL', category: 'Alpha (Atasan/Kaos)', sort_order: 5, description: 'Extra Large' },
        { id: 'SZ-XXL', size_name: 'XXL', category: 'Alpha (Atasan/Kaos)', sort_order: 6, description: 'Double Extra Large' },
        { id: 'SZ-28', size_name: '28', category: 'Numeric (Bawahan/Celana)', sort_order: 10, description: 'Waist 28' },
        { id: 'SZ-30', size_name: '30', category: 'Numeric (Bawahan/Celana)', sort_order: 11, description: 'Waist 30' },
        { id: 'SZ-32', size_name: '32', category: 'Numeric (Bawahan/Celana)', sort_order: 12, description: 'Waist 32' },
        { id: 'SZ-34', size_name: '34', category: 'Numeric (Bawahan/Celana)', sort_order: 13, description: 'Waist 34' },
        { id: 'SZ-FREE', size_name: 'FREE SIZE', category: 'All Size', sort_order: 20, description: 'Universal' }
      ];
      setSizes(fallbackDefaults);
      alert('Ukuran standar berhasil dimuat.');
    }
  };

  // Master Item / Product Garment Actions (PANT, SHORT, SKIRT, dll)
  const handleSaveProductItem = async (itemData, id = null) => {
    if (id) {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await updateProductItem(id, itemData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal update master item / product');
          return res;
        }
      }
      setProductItems(prev => prev.map(p => p.id === id ? { ...p, ...itemData } : p));
      return { success: true };
    } else {
      const newId = `ITM-${Date.now().toString().slice(-4)}`;
      const fullData = { id: newId, ...itemData };
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await createProductItem(fullData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal membuat master item / product');
          return res;
        }
        if (res && res.data) {
          setProductItems(prev => [...prev, res.data]);
          return { success: true };
        }
      }
      setProductItems(prev => [...prev, fullData]);
      return { success: true };
    }
  };

  const handleDeleteProductItem = async (id) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await deleteProductItem(id);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menghapus master item / product');
        return;
      }
    }
    setProductItems(prev => prev.filter(p => p.id !== id));
  };

  const handleSeedDefaultProductItems = async () => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await seedDefaultProductItems();
      if (res && res.success) {
        if (res.data) setProductItems(res.data);
        alert(res.message || 'Item garmen standar berhasil dimuat ke database master.');
      } else {
        alert(res?.error || 'Gagal memuat item garmen standar');
      }
    } else {
      const fallbackPreset = [
        { id: 'ITM-01', item_code: 'PANT', item_name: 'Pants / Celana Panjang', category: 'BOTTOM', description: 'Celana panjang formal maupun kasual' },
        { id: 'ITM-02', item_code: 'SHORT', item_name: 'Shorts / Celana Pendek', category: 'BOTTOM', description: 'Celana pendek kasual, chino short, boardshort' },
        { id: 'ITM-03', item_code: 'SKIRT', item_name: 'Skirt / Rok', category: 'BOTTOM', description: 'Rok wanita midi, mini, maxi, pleated' },
        { id: 'ITM-04', item_code: 'SHIRT', item_name: 'Shirt / Kemeja', category: 'TOP', description: 'Kemeja lengan panjang dan pendek' },
        { id: 'ITM-05', item_code: 'T-SHIRT', item_name: 'T-Shirt / Kaos Oblong', category: 'TOP', description: 'Kaos oblong round neck, v-neck' },
        { id: 'ITM-06', item_code: 'POLO', item_name: 'Polo Shirt / Kaos Wangki', category: 'TOP', description: 'Kaos berkerah dengan kancing' },
        { id: 'ITM-07', item_code: 'JACKET', item_name: 'Jacket / Jaket', category: 'OUTERWEAR', description: 'Jaket bomber, windbreaker, denim' },
        { id: 'ITM-08', item_code: 'HOODIE', item_name: 'Hoodie / Sweater', category: 'OUTERWEAR', description: 'Hoodie pullover, zipper hoodie, crewneck' },
        { id: 'ITM-09', item_code: 'DRESS', item_name: 'Dress / Gaun', category: 'ONE_PIECE', description: 'Gaun terusan wanita, one piece dress' },
        { id: 'ITM-10', item_code: 'BLAZER', item_name: 'Blazer / Jas', category: 'OUTERWEAR', description: 'Jas dan blazer semi-formal / formal' }
      ];
      setProductItems(fallbackPreset);
      alert('Item garmen standar berhasil dimuat.');
    }
  };

  // Master Holiday Actions
  const handleSaveHoliday = async (holidayData) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await createHoliday(holidayData);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menyimpan hari libur');
        return res;
      }
      if (res && res.data) {
        setHolidays(prev => [...prev.filter(h => h.id !== res.data.id), res.data]);
        return { success: true };
      }
    }
    const newEntry = {
      id: Date.now(),
      ...holidayData
    };
    setHolidays(prev => [...prev, newEntry]);
    return { success: true };
  };

  const handleDeleteHoliday = async (id) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await deleteHoliday(id);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menghapus hari libur');
        return;
      }
    }
    setHolidays(prev => prev.filter(h => h.id !== id));
  };

  const handleSeedDefaultHolidays = async () => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await seedDefaultHolidays();
      if (res && res.success) {
        if (res.data) setHolidays(res.data);
        alert(res.message || 'Daftar hari libur nasional berhasil dimuat.');
      } else {
        alert(res?.error || 'Gagal memuat hari libur');
      }
    } else {
      const sampleDefaults = [
        { id: 1, holiday_date: '2026-01-01', holiday_name: 'Tahun Baru Masehi', holiday_type: 'NATIONAL' },
        { id: 2, holiday_date: '2026-03-20', holiday_name: 'Hari Raya Idul Fitri 1447 H', holiday_type: 'NATIONAL' },
        { id: 3, holiday_date: '2026-03-21', holiday_name: 'Cuti Bersama Idul Fitri', holiday_type: 'FACTORY' },
        { id: 4, holiday_date: '2026-05-01', holiday_name: 'Hari Buruh Internasional', holiday_type: 'NATIONAL' },
        { id: 5, holiday_date: '2026-08-17', holiday_name: 'Hari Kemerdekaan RI', holiday_type: 'NATIONAL' },
        { id: 6, holiday_date: '2026-12-25', holiday_name: 'Hari Raya Natal', holiday_type: 'NATIONAL' }
      ];
      setHolidays(sampleDefaults);
      alert('Daftar hari libur nasional default dimuat (Mode Lokal).');
    }
  };

  // Master Operator Actions
  const handleSaveOperator = async (opData, id = null) => {
    if (id) {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await updateOperator(id, opData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal update operator');
          return res;
        }
      }
      setOperators(prev => prev.map(o => (o.operator_id === id || o.id === id) ? { ...o, ...opData } : o));
      return { success: true };
    } else {
      const newId = opData.operator_id || `OP-${Date.now().toString().slice(-4)}`;
      const fullData = { id: newId, operator_id: newId, ...opData };
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await createOperator(fullData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal membuat operator');
          return res;
        }
        if (res && res.data) {
          setOperators(prev => [...prev.filter(o => o.operator_id !== res.data.operator_id), res.data]);
          return { success: true };
        }
      }
      setOperators(prev => [...prev, fullData]);
      return { success: true };
    }
  };

  const handleDeleteOperator = async (id) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await deleteOperator(id);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menghapus operator');
        return;
      }
    }
    setOperators(prev => prev.filter(o => o.operator_id !== id && o.id !== id));
  };

  const handleSeedDefaultOperators = async () => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await seedDefaultOperators();
      if (res && res.success) {
        if (res.data) setOperators(res.data);
        alert(res.message || 'Operator standar berhasil dimuat.');
      } else {
        alert(res?.error || 'Gagal memuat operator');
      }
    } else {
      const allTypes = ['PROTO', 'LR', 'FIT/QR', 'MA', 'PPS', 'GMT', 'PHS', 'SMS'];
      const nonFitPps = ['PROTO', 'LR', 'MA', 'GMT', 'PHS', 'SMS'];
      const defaultOps = [
        { id: 'OP-001', operator_id: 'OP-001', name: 'Nanik', skill_level: 'INTERMEDIATE', specialties: allTypes, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-002', operator_id: 'OP-002', name: 'Siti', skill_level: 'INTERMEDIATE', specialties: allTypes, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-003', operator_id: 'OP-003', name: 'Ika', skill_level: 'INTERMEDIATE', specialties: allTypes, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-004', operator_id: 'OP-004', name: 'Inun', skill_level: 'INTERMEDIATE', specialties: allTypes, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-005', operator_id: 'OP-005', name: 'Tina', skill_level: 'INTERMEDIATE', specialties: nonFitPps, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-006', operator_id: 'OP-006', name: 'Alfi', skill_level: 'INTERMEDIATE', specialties: ['GMT', 'MA', 'PROTO'], daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-007', operator_id: 'OP-007', name: 'Enjel', skill_level: 'JUNIOR', specialties: ['GMT', 'MA'], daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-008', operator_id: 'OP-008', name: 'Aisah', skill_level: 'SENIOR', specialties: allTypes, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-009', operator_id: 'OP-009', name: 'Wini', skill_level: 'INTERMEDIATE', specialties: nonFitPps, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-010', operator_id: 'OP-010', name: 'Noviana', skill_level: 'INTERMEDIATE', specialties: allTypes, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-011', operator_id: 'OP-011', name: 'Titis', skill_level: 'INTERMEDIATE', specialties: allTypes, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-012', operator_id: 'OP-012', name: 'Farhan', skill_level: 'JUNIOR', specialties: ['GMT', 'MA'], daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-013', operator_id: 'OP-013', name: 'Girly', skill_level: 'INTERMEDIATE', specialties: allTypes, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-014', operator_id: 'OP-014', name: 'Retno', skill_level: 'INTERMEDIATE', specialties: nonFitPps, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-015', operator_id: 'OP-015', name: 'Harti', skill_level: 'INTERMEDIATE', specialties: allTypes, daily_capacity_minutes: 480, is_available: true },
        { id: 'OP-016', operator_id: 'OP-016', name: 'Ayu', skill_level: 'SENIOR', specialties: allTypes, daily_capacity_minutes: 480, is_available: true }
      ];
      setOperators(defaultOps);
      alert('Daftar operator standar default dimuat (Mode Lokal).');
    }
  };

  // Master Area Garment Defect Actions
  const handleSaveDefectArea = async (areaData, id = null) => {
    if (id) {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await updateDefectArea(id, areaData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal update area garment');
          return res;
        }
      }
      setDefectAreas(prev => prev.map(a => a.id === id ? { ...a, ...areaData } : a));
      return { success: true };
    } else {
      const newId = `AR-${Date.now().toString().slice(-4)}`;
      const fullData = { id: newId, ...areaData };
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await createDefectArea(fullData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal membuat area garment');
          return res;
        }
        if (res && res.data) {
          setDefectAreas(prev => [...prev, res.data]);
          return { success: true };
        }
      }
      setDefectAreas(prev => [...prev, fullData]);
      return { success: true };
    }
  };

  const handleDeleteDefectArea = async (id) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await deleteDefectArea(id);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menghapus area garment');
        return;
      }
    }
    setDefectAreas(prev => prev.filter(a => a.id !== id));
  };

  const handleSeedDefaultDefectAreas = async () => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await seedDefaultDefectAreas();
      if (res && res.success) {
        if (res.data) setDefectAreas(res.data);
        alert(res.message || 'Master area garment standar berhasil dimuat.');
      } else {
        alert(res?.error || 'Gagal memuat area garment');
      }
    } else {
      setDefectAreas(INITIAL_DEFECT_AREAS);
      alert('Master area garment standar berhasil dimuat (Mode Lokal).');
    }
  };

  // Master Jenis Defect / Cacat Actions
  const handleSaveDefectType = async (typeData, id = null) => {
    if (id) {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await updateDefectType(id, typeData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal update jenis cacat');
          return res;
        }
      }
      setDefectTypes(prev => prev.map(t => t.id === id ? { ...t, ...typeData } : t));
      return { success: true };
    } else {
      const newId = `DF-${Date.now().toString().slice(-4)}`;
      const fullData = { id: newId, ...typeData };
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await createDefectType(fullData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal membuat jenis cacat');
          return res;
        }
        if (res && res.data) {
          setDefectTypes(prev => [...prev, res.data]);
          return { success: true };
        }
      }
      setDefectTypes(prev => [...prev, fullData]);
      return { success: true };
    }
  };

  const handleDeleteDefectType = async (id) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await deleteDefectType(id);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menghapus jenis cacat');
        return;
      }
    }
    setDefectTypes(prev => prev.filter(t => t.id !== id));
  };

  const handleSeedDefaultDefectTypes = async () => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await seedDefaultDefectTypes();
      if (res && res.success) {
        if (res.data) setDefectTypes(res.data);
        alert(res.message || 'Master jenis cacat standar QC berhasil dimuat.');
      } else {
        alert(res?.error || 'Gagal memuat jenis cacat');
      }
    } else {
      setDefectTypes(INITIAL_DEFECT_TYPES);
      alert('Master jenis cacat standar QC berhasil dimuat (Mode Lokal).');
    }
  };

  // Pre-production Follow Up Actions dengan Lock (Style Number, Order Qty, X-Fty Date)
  const handleSaveBulkPreProductionOrders = async (items, replaceExisting = false) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await saveBulkPreProductionOrders(items, replaceExisting);
      if (res && res.success && res.data) {
        setPreProductionOrders(res.data);
        return res;
      }
    }
    if (replaceExisting) {
      setPreProductionOrders(items);
      return { success: true, message: `Berhasil memuat ${items.length} data Pre-production.` };
    }

    // Helper lock key composite (Style Number + Order Qty + X-Fty Date)
    const makeLockKey = (s, q, x) => `${String(s || '').trim().toLowerCase()}___${parseInt(q, 10) || 0}___${String(x || '').trim().slice(0, 10)}`;

    let inserted = 0;
    let updated = 0;

    setPreProductionOrders(prev => {
      const resultList = [...prev];
      for (const item of items) {
        const itemStyle = item.style_number || item.style || item.style_no || item.styleno || '';
        const itemQty = parseInt(item.order_qty ?? item.qty ?? 0, 10) || 0;
        const itemXFty = item.x_fty_date || item.x_fty || item.shipment_date || '';
        const key = makeLockKey(itemStyle, itemQty, itemXFty);

        const matchIdx = resultList.findIndex(p => makeLockKey(p.style_number, p.order_qty, p.x_fty_date) === key);
        if (matchIdx >= 0) {
          // Data lama ditemukan -> UPDATE dengan data Excel terbaru
          const existing = resultList[matchIdx];
          resultList[matchIdx] = {
            ...existing,
            ...item,
            id: existing.id, // Pertahankan ID
            style_number: itemStyle || existing.style_number,
            order_qty: itemQty || existing.order_qty,
            x_fty_date: itemXFty || existing.x_fty_date,
            remarks: item.remarks || existing.remarks || null,
            pp_sample_status: (item.pp_sample_status && item.pp_sample_status !== 'PENDING') ? item.pp_sample_status : existing.pp_sample_status
          };
          updated++;
        } else {
          // Data baru -> INSERT
          const newId = item.id || `PP-${itemStyle ? itemStyle.replace(/[^a-zA-Z0-9]/g, '') : 'ORD'}-${itemQty}-${Date.now().toString().slice(-4)}`;
          resultList.unshift({
            ...item,
            id: newId,
            style_number: itemStyle,
            order_qty: itemQty,
            x_fty_date: itemXFty
          });
          inserted++;
        }
      }
      return resultList;
    });

    return { 
      success: true, 
      message: `Sinkronisasi selesai (Mode Lokal): ${inserted} baru, ${updated} diperbarui (Lock: Style, Qty, X-Fty).` 
    };
  };

  const handleSaveSinglePreProductionOrder = async (orderData, id = null) => {
    if (id && preProductionOrders.some(p => p.id === id)) {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await updatePreProductionOrder(id, orderData);
        if (res && res.success && res.data) {
          setPreProductionOrders(prev => prev.map(p => p.id === id ? res.data : p));
          return res;
        }
      }
      setPreProductionOrders(prev => prev.map(p => p.id === id ? { ...p, ...orderData } : p));
      return { success: true };
    } else {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await createPreProductionOrder(orderData);
        if (res && res.success && res.data) {
          setPreProductionOrders(prev => [res.data, ...prev]);
          return res;
        }
      }
      setPreProductionOrders(prev => [orderData, ...prev]);
      return { success: true };
    }
  };

  const handleDeletePreProductionOrder = async (id) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      await deletePreProductionOrder(id);
    }
    setPreProductionOrders(prev => prev.filter(p => p.id !== id));
  };

  const handleClearPreProductionOrders = async () => {
    if (dbStatus.online && dbStatus.dbConnected) {
      await clearPreProductionOrders();
    }
    setPreProductionOrders([]);
  };

  const handleRefreshPreProductionOrders = async () => {
    if (DEMO_MODE) return;
    if (dbStatus.online && dbStatus.dbConnected) {
      const livePreProd = await fetchPreProductionOrders();
      if (livePreProd !== null) {
        setPreProductionOrders(livePreProd);
      }
    }
  };

  // Sinkronkan ulang data Pre-production dari Supabase saat tab dibuka
  React.useEffect(() => {
    if (activeTab === 'PRE_PRODUCTION' && !DEMO_MODE && dbStatus.online && dbStatus.dbConnected) {
      fetchPreProductionOrders().then((livePreProd) => {
        if (livePreProd !== null) setPreProductionOrders(livePreProd);
      });
    }
  }, [activeTab, dbStatus.online, dbStatus.dbConnected]);

  // Buyer Feedback Actions
  const handleSaveBuyerFeedback = async (feedbackData, id = null) => {
    if (id) {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await updateBuyerFeedback(id, feedbackData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal update feedback buyer');
          return res;
        }
        if (res && res.data) {
          setBuyerFeedbacks(prev => prev.map(f => f.feedback_id === id ? res.data : f));
          return { success: true };
        }
      }
      setBuyerFeedbacks(prev => prev.map(f => f.feedback_id === id ? { ...f, ...feedbackData } : f));
      return { success: true };
    } else {
      if (dbStatus.online && dbStatus.dbConnected) {
        const res = await createBuyerFeedback(feedbackData);
        if (res && res.success === false) {
          alert(res.error || 'Gagal menyimpan feedback buyer');
          return res;
        }
        if (res && res.data) {
          setBuyerFeedbacks(prev => [res.data, ...prev]);
          return { success: true };
        }
      }
      const newFb = { 
        feedback_id: `FB-${Date.now().toString().slice(-4)}`, 
        ...feedbackData, 
        created_at: new Date().toISOString() 
      };
      setBuyerFeedbacks(prev => [newFb, ...prev]);
      return { success: true };
    }
  };

  const handleDeleteBuyerFeedback = async (id) => {
    if (dbStatus.online && dbStatus.dbConnected) {
      const res = await deleteBuyerFeedback(id);
      if (res && res.success === false) {
        alert(res.error || 'Gagal menghapus feedback buyer');
        return;
      }
    }
    setBuyerFeedbacks(prev => prev.filter(f => f.feedback_id !== id));
  };

  // KPI Calculations
  const totalActive = sampleOrders.filter(s => s.status !== 'COMPLETED' && s.status !== 'CANCELLED' && s.status !== 'ON_HOLD').length;
  const inSewingCount = sampleOrders.filter(s => s.status === 'SEWING').length;
  const inQcCount = sampleOrders.filter(s => s.status === 'QC').length;
  const onHoldCount = sampleOrders.filter(s => (s.status || s.status_sample) === 'ON_HOLD').length;
  const cancelledCount = sampleOrders.filter(s => (s.status || s.status_sample) === 'CANCELLED').length;
  const delayedRiskCount = sampleOrders.filter(s => s.pcd_risk_status === 'DELAYED' && s.status !== 'COMPLETED' && s.status !== 'CANCELLED' && s.status !== 'ON_HOLD').length;

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
      setAuthSession(null);
    }
  };

  if (!DEMO_MODE && isSupabaseConfigured && authLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Memeriksa sesi login...
      </div>
    );
  }

  if (!DEMO_MODE && isSupabaseConfigured && !authSession) {
    return <AuthGate />;
  }

  return (
    <div className="app-container">
      {/* SIDEBAR NAVIGATION */}
      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-icon-box">
            <Barcode size={22} />
          </div>
          <div className="brand-text">
            <h1>SRMS Garment</h1>
            <div className="brand-tagline">Monitoring & Planning</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeTab === 'KANBAN' ? 'active' : ''}`}
            onClick={() => { setActiveTab('KANBAN'); setMobileMenuOpen(false); }}
          >
            <Layers size={18} />
            <span>Pipeline Tahapan (7 Stage)</span>
            <span className="nav-badge">{totalActive}</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'PLANNING' ? 'active' : ''}`}
            onClick={() => { setActiveTab('PLANNING'); setMobileMenuOpen(false); }}
          >
            <Calendar size={18} />
            <span>Auto-Planning & PCD</span>
            {delayedRiskCount > 0 && <span className="nav-badge danger">{delayedRiskCount} Late</span>}
          </button>

          <button 
            className={`nav-item ${activeTab === 'SIMULATION' ? 'active' : ''}`}
            onClick={() => { setActiveTab('SIMULATION'); setMobileMenuOpen(false); }}
            style={{ color: activeTab === 'SIMULATION' ? 'var(--accent-amber)' : undefined }}
          >
            <Zap size={18} color={activeTab === 'SIMULATION' ? 'var(--accent-amber)' : undefined} />
            <span>Simulasi Planning Urgent</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'PRE_PRODUCTION' ? 'active' : ''}`}
            onClick={() => { setActiveTab('PRE_PRODUCTION'); setMobileMenuOpen(false); }}
            style={{ color: activeTab === 'PRE_PRODUCTION' ? 'var(--accent-emerald)' : undefined }}
          >
            <FileSpreadsheet size={18} color={activeTab === 'PRE_PRODUCTION' ? 'var(--accent-emerald)' : undefined} />
            <span>Pre-production Follow Up</span>
            <span className="nav-badge" style={{ background: 'rgba(16, 185, 129, 0.2)', color: 'var(--accent-emerald)' }}>
              {preProductionOrders.length}
            </span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'BUYER_FEEDBACK' ? 'active' : ''}`}
            onClick={() => { setActiveTab('BUYER_FEEDBACK'); setMobileMenuOpen(false); }}
            style={{ color: activeTab === 'BUYER_FEEDBACK' ? 'var(--accent-cyan)' : undefined }}
          >
            <MessageSquareCheck size={18} color={activeTab === 'BUYER_FEEDBACK' ? 'var(--accent-cyan)' : undefined} />
            <span>Feedback Buyer</span>
            <span className="nav-badge" style={{ background: 'rgba(6, 182, 212, 0.2)', color: 'var(--accent-cyan)' }}>
              {buyerFeedbacks.length}
            </span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'MATERIAL' ? 'active' : ''}`}
            onClick={() => { setActiveTab('MATERIAL'); setMobileMenuOpen(false); }}
          >
            <Package size={18} />
            <span>Kesiapan Material Gate</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'QC' ? 'active' : ''}`}
            onClick={() => { setActiveTab('QC'); setMobileMenuOpen(false); }}
          >
            <Award size={18} />
            <span>Inspeksi Mutu QC</span>
            {inQcCount > 0 && <span className="nav-badge">{inQcCount}</span>}
          </button>

          <button 
            className={`nav-item ${activeTab === 'OPERATORS' ? 'active' : ''}`}
            onClick={() => { setActiveTab('OPERATORS'); setMobileMenuOpen(false); }}
          >
            <Users size={18} />
            <span>Tenaga Kerja (Operators)</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'MASTER' ? 'active' : ''}`}
            onClick={() => { setActiveTab('MASTER'); setMobileMenuOpen(false); }}
          >
            <Database size={18} />
            <span>Master Data (Buyer, Item, Size, Op)</span>
            <span className="nav-badge">{buyers.length + sampleTypes.length + sizes.length + productItems.length + operators.length}</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'LOGS' ? 'active' : ''}`}
            onClick={() => { setActiveTab('LOGS'); setMobileMenuOpen(false); }}
          >
            <History size={18} />
            <span>Audit Scan Logs</span>
            <span className="nav-badge">{scanLogs.length}</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          {/* Quick Scanner Shortcut */}
          <div className="scanner-shortcut-card" onClick={() => setScannerOpen(true)}>
            <QrCode size={22} color="var(--primary)" />
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Buka Stasiun Scan
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                Kamera HP / Gun Barcode
              </div>
            </div>
          </div>

          <div className="system-status" title={dbStatus.demo ? "Mode Demo aktif: semua data dummy (tanpa database). Ubah DEMO_MODE di src/config/appConfig.js untuk kembali ke database." : dbStatus.dbConnected ? `Terhubung ke ${dbStatus.dialect === 'postgres' ? 'Supabase PostgreSQL' : 'MySQL'}` : "Menunggu koneksi Database Backend"}>
            <span 
              className="pulse-dot" 
              style={{ 
                background: dbStatus.demo ? 'var(--primary)' : dbStatus.dbConnected ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                boxShadow: `0 0 8px ${dbStatus.demo ? 'var(--primary)' : dbStatus.dbConnected ? 'var(--accent-emerald)' : 'var(--accent-amber)'}` 
              }}
            ></span>
            <span>
              {dbStatus.demo
                ? 'Mode Demo • Data Dummy (Ann Taylor)'
                : dbStatus.dbConnected 
                ? (dbStatus.dialect === 'postgres' ? 'Supabase PostgreSQL Online' : 'MySQL 8.0 / MariaDB Online')
                : dbStatus.online 
                  ? 'API Aktif (Menunggu Database)' 
                  : 'Database Standby (Local Mode)'}
            </span>
          </div>

          {authSession?.user && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.72rem'
              }}
            >
              <span style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={authSession.user.email}>
                {authSession.user.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar dari akun"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#f87171',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontWeight: 700,
                  flexShrink: 0
                }}
              >
                <LogOut size={13} /> Keluar
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* MAIN CONTENT WRAPPER */}
      <div className="main-wrapper">
        {/* TOP BAR */}
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            <div className="search-bar-container">
              <Search size={16} color="var(--text-dim)" />
              <input 
                type="text" 
                className="search-input"
                placeholder="Cari Sample ID, Buyer, Style..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="topbar-right">
            {/* Primary Action: Trigger Barcode / QR Scanner */}
            <button className="btn-scan-trigger" onClick={() => setScannerOpen(true)}>
              <QrCode size={18} />
              <span>Scan Barcode / Kamera</span>
            </button>

            {/* Upload Excel Sample Order */}
            <button 
              className="btn-secondary" 
              onClick={() => {
                setNewSampleModalInitialTab('EXCEL');
                setNewSampleModalOpen(true);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              title="Unggah berkas Excel untuk entry data Sample Order"
            >
              <FileSpreadsheet size={16} color="var(--accent-emerald)" />
              <span>Upload Excel</span>
            </button>

            {/* Add New Sample Order */}
            <button 
              className="btn-secondary" 
              onClick={() => {
                setNewSampleModalInitialTab('MANUAL');
                setNewSampleModalOpen(true);
              }}
            >
              <Plus size={16} />
              <span>Order Baru</span>
            </button>

            {/* Theme Toggle */}
            <button className="icon-btn" onClick={toggleTheme} title="Toggle Theme">
              {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="page-container">
          {/* Header Title & Metrics */}
          <div className="page-header">
            <div>
              <h2 className="page-title">
                {activeTab === 'KANBAN' && 'Monitoring Alur Tahapan Sample Room'}
                {activeTab === 'PLANNING' && 'Sistem Perencanaan & Target PCD (Planned Cut Date)'}
                {activeTab === 'SIMULATION' && 'Simulasi Perencanaan: Penyisipan Sample Urgent (What-If Analysis)'}
                {activeTab === 'PRE_PRODUCTION' && 'Pre-production Follow Up (Upload Excel & Tracking PO Garment)'}
                {activeTab === 'MATERIAL' && 'Pemeriksaan Gerbang Kesiapan Material'}
                {activeTab === 'QC' && 'Pusat Inspeksi Kualitas & Defect Garment'}
                {activeTab === 'OPERATORS' && 'Distribusi Beban Kerja & Kapasitas Operator'}
                {activeTab === 'LOGS' && 'Buku Log Audit Pemindaian Barcode / QR'}
              </h2>
              <p className="page-subtitle">
                Aplikasi terintegrasi untuk pelacakan alur kerja garmen real-time dengan barcode scanner dan kamera smartphone.
              </p>
            </div>
          </div>

          {/* KPI STATS ROW */}
          <div className="kpi-grid">
            <div className="kpi-card" style={{ '--kpi-color': 'var(--primary)' }}>
              <div>
                <div className="kpi-label">Sample Sedang Berjalan</div>
                <div className="kpi-value">{totalActive} <span style={{ fontSize: '0.9rem', color: 'var(--text-dim)', fontWeight: 500 }}>orders</span></div>
                <div className="kpi-meta">
                  <span>Dari total {sampleOrders.length} order terdaftar {onHoldCount > 0 ? `• (${onHoldCount} on hold)` : ''}</span>
                </div>
              </div>
              <div className="kpi-icon-wrap">
                <Layers size={22} />
              </div>
            </div>

            <div className="kpi-card" style={{ '--kpi-color': 'var(--accent-amber)', '--kpi-bg': 'rgba(245, 158, 11, 0.12)' }}>
              <div>
                <div className="kpi-label">Proses Jahit (Sewing)</div>
                <div className="kpi-value">{inSewingCount} <span style={{ fontSize: '0.9rem', color: 'var(--text-dim)', fontWeight: 500 }}>styles</span></div>
                <div className="kpi-meta">
                  <span>{operators.filter(o => !isOperatorAvailable(o)).length} operator aktif jahit</span>
                </div>
              </div>
              <div className="kpi-icon-wrap">
                <Clock size={22} />
              </div>
            </div>

            <div className="kpi-card" style={{ '--kpi-color': 'var(--accent-rose)', '--kpi-bg': 'rgba(239, 68, 68, 0.12)' }}>
              <div>
                <div className="kpi-label">Risiko Keterlambatan (PCD)</div>
                <div className="kpi-value" style={{ color: delayedRiskCount > 0 ? 'var(--status-danger)' : 'var(--status-safe)' }}>
                  {delayedRiskCount} <span style={{ fontSize: '0.9rem', color: 'var(--text-dim)', fontWeight: 500 }}>kritis</span>
                </div>
                <div className="kpi-meta">
                  <span>Target submit due date terancam</span>
                </div>
              </div>
              <div className="kpi-icon-wrap">
                <AlertTriangle size={22} />
              </div>
            </div>

            <div className="kpi-card" style={{ '--kpi-color': 'var(--accent-emerald)', '--kpi-bg': 'rgba(16, 185, 129, 0.12)' }}>
              <div>
                <div className="kpi-label">Lolos QC & Selesai</div>
                <div className="kpi-value">
                  {sampleOrders.filter(s => s.status === 'COMPLETED').length} <span style={{ fontSize: '0.9rem', color: 'var(--text-dim)', fontWeight: 500 }}>ready</span>
                </div>
                <div className="kpi-meta">
                  <CheckCircle2 size={13} color="var(--accent-emerald)" />
                  <span>Siap dikirim ke Buyer</span>
                </div>
              </div>
              <div className="kpi-icon-wrap">
                <ShieldCheck size={22} />
              </div>
            </div>
          </div>

          {/* ACTIVE TAB VIEW ROUTING */}
          {activeTab === 'KANBAN' && (
            <KanbanPipeline 
              sampleOrders={filteredSamples}
              onSelectSample={sample => setSelectedSampleForDetail(sample)}
              onOpenScannerForSample={sample => setScannerOpen(true)}
            />
          )}

          {activeTab === 'PLANNING' && (
            <AutoPlanningEngine 
              sampleOrders={filteredSamples}
              allSampleOrders={sampleOrders}
              operators={operators}
              holidays={holidays}
              onSelectSample={sample => setSelectedSampleForDetail(sample)}
              onUpdatePlanning={handleUpdatePlanning}
              onReplanSettingStart={handleReplanSettingStart}
              onSyncForecastPcd={handleSyncForecastPcd}
              onAddHoliday={handleSaveHoliday}
              onDeleteHoliday={handleDeleteHoliday}
              onSeedDefaultHolidays={handleSeedDefaultHolidays}
              onOpenSimulation={() => setActiveTab('SIMULATION')}
            />
          )}

          {activeTab === 'SIMULATION' && (
            <PlanningSimulationView 
              sampleOrders={sampleOrders}
              operators={operators}
              buyers={buyers}
              sampleTypes={sampleTypes}
              productItems={productItems}
              holidays={holidays}
              onApplySimulationToLive={handleApplySimulation}
              onNavigateToPlanning={() => setActiveTab('PLANNING')}
            />
          )}

          {activeTab === 'PRE_PRODUCTION' && (
            <PreProductionFollowUp 
              preProductionOrders={preProductionOrders}
              sampleOrders={sampleOrders}
              buyerFeedbacks={buyerFeedbacks}
              onSaveBulkOrders={handleSaveBulkPreProductionOrders}
              onSaveSingleOrder={handleSaveSinglePreProductionOrder}
              onDeleteOrder={handleDeletePreProductionOrder}
              onClearOrders={handleClearPreProductionOrders}
              onRefreshOrders={handleRefreshPreProductionOrders}
              onSaveBuyerFeedback={handleSaveBuyerFeedback}
            />
          )}

          {activeTab === 'BUYER_FEEDBACK' && (
            <BuyerFeedbackManager 
              buyerFeedbacks={buyerFeedbacks}
              sampleOrders={sampleOrders}
              onSaveFeedback={handleSaveBuyerFeedback}
              onDeleteFeedback={handleDeleteBuyerFeedback}
            />
          )}

          {activeTab === 'MATERIAL' && (
            <MaterialReadinessGate 
              sampleOrders={filteredSamples}
              onToggleMaterial={handleToggleMaterial}
            />
          )}

          {activeTab === 'QC' && (
            <QcInspectionSuite 
              sampleOrders={filteredSamples}
              operators={operators}
              inspections={inspections}
              defectAreas={defectAreas}
              defectTypes={defectTypes}
              onSaveInspection={handleSaveInspection}
              onOpenMasterData={(subTab) => setActiveTab('MASTER')}
            />
          )}

          {activeTab === 'OPERATORS' && (
            <OperatorWorkforce 
              operators={operators}
              sampleOrders={sampleOrders}
              onToggleAvailability={handleToggleAvailability}
              onSaveOperator={handleSaveOperator}
              onDeleteOperator={handleDeleteOperator}
              onSeedDefaultOperators={handleSeedDefaultOperators}
            />
          )}

          {activeTab === 'MASTER' && (
            <MasterDataManager 
              buyers={buyers}
              sampleTypes={sampleTypes}
              sizes={sizes}
              productItems={productItems}
              operators={operators}
              defectAreas={defectAreas}
              defectTypes={defectTypes}
              onSaveBuyer={handleSaveBuyer}
              onDeleteBuyer={handleDeleteBuyer}
              onSeedDefaultBuyers={handleSeedDefaultBuyers}
              onSaveSampleType={handleSaveSampleType}
              onDeleteSampleType={handleDeleteSampleType}
              onSeedDefaultSampleTypes={handleSeedDefaultSampleTypes}
              onSaveSize={handleSaveSize}
              onDeleteSize={handleDeleteSize}
              onSeedDefaultSizes={handleSeedDefaultSizes}
              onSaveProductItem={handleSaveProductItem}
              onDeleteProductItem={handleDeleteProductItem}
              onSeedDefaultProductItems={handleSeedDefaultProductItems}
              onSaveOperator={handleSaveOperator}
              onDeleteOperator={handleDeleteOperator}
              onSeedDefaultOperators={handleSeedDefaultOperators}
              onSaveDefectArea={handleSaveDefectArea}
              onDeleteDefectArea={handleDeleteDefectArea}
              onSeedDefaultDefectAreas={handleSeedDefaultDefectAreas}
              onSaveDefectType={handleSaveDefectType}
              onDeleteDefectType={handleDeleteDefectType}
              onSeedDefaultDefectTypes={handleSeedDefaultDefectTypes}
            />
          )}

          {activeTab === 'LOGS' && (
            <div className="timeline-table-card">
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Semua Aktivitas Pemindaian Barcode (Scan Logs)</h3>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Tersinkronisasi otomatis dengan tabel database PostgreSQL <code>scan_logs</code>
                  </p>
                </div>
                <span className="sample-id-tag">{scanLogs.length} Total Scan</span>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="timeline-table">
                  <thead>
                    <tr>
                      <th>Scan ID</th>
                      <th>Sample ID & Info</th>
                      <th>Pos / Stage</th>
                      <th>Operator Terkait</th>
                      <th>Waktu Pemindaian (Timestamp)</th>
                      <th>Keterangan / Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scanLogs.map(log => {
                      const sample = sampleOrders.find(s => s.sample_id === log.sample_id);
                      return (
                        <tr key={log.scan_id}>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)' }}>
                            {log.scan_id}
                          </td>
                          <td>
                            <strong style={{ cursor: 'pointer' }} onClick={() => sample && setSelectedSampleForDetail(sample)}>
                              {log.sample_id}
                            </strong>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                              {sample?.style || 'Garment Item'} ({sample?.buyer_name || '-'})
                            </div>
                          </td>
                          <td>
                            <span 
                              style={{ 
                                padding: '3px 8px', 
                                borderRadius: 'var(--radius-sm)', 
                                background: log.stage === 'ON_HOLD' 
                                  ? 'rgba(245, 158, 11, 0.2)' 
                                  : (log.stage === 'CANCELLED' 
                                  ? 'rgba(239, 68, 68, 0.2)' 
                                  : 'rgba(56, 189, 248, 0.15)'),
                                color: log.stage === 'ON_HOLD' 
                                  ? '#f59e0b' 
                                  : (log.stage === 'CANCELLED' 
                                  ? '#ef4444' 
                                  : 'var(--primary)'),
                                border: log.stage === 'ON_HOLD' 
                                  ? '1px solid #f59e0b' 
                                  : (log.stage === 'CANCELLED' 
                                  ? '1px solid #ef4444' 
                                  : 'none'),
                                fontWeight: 700,
                                fontSize: '0.72rem'
                              }}
                            >
                              {log.stage}
                            </span>
                          </td>
                          <td>
                            {log.operator_ids && log.operator_ids.length > 0 
                              ? log.operator_ids.join(', ') 
                              : '-'}
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                            {new Date(log.scanned_at).toLocaleString('id-ID')}
                          </td>
                          <td style={{ color: 'var(--text-muted)' }}>
                            {log.notes || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* SCANNER MODAL (Hardware Scanner Wedge & Smartphone Camera) */}
      <ScannerModal 
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        sampleOrders={sampleOrders}
        operators={operators}
        onScanAdvanceStage={handleScanAdvanceStage}
        onAssignOperator={handleAssignOperator}
      />

      {/* SAMPLE DETAIL & PRINT THERMAL TAG MODAL */}
      <SampleDetailModal 
        sample={selectedSampleForDetail}
        scanLogs={scanLogs}
        buyers={buyers}
        onClose={() => setSelectedSampleForDetail(null)}
        onOpenScanner={(sample) => {
          setSelectedSampleForDetail(null);
          setScannerOpen(true);
        }}
        onDeleteSampleOrder={handleDeleteSampleOrder}
        onUpdateActuals={handleUpdateActuals}
        onHoldSampleOrder={handleHoldSampleOrder}
        onResumeSampleOrder={handleResumeSampleOrder}
        onCancelSampleOrder={handleCancelSampleOrder}
      />

      {/* NEW SAMPLE ORDER MODAL */}
      <NewSampleModal 
        isOpen={newSampleModalOpen}
        initialTab={newSampleModalInitialTab}
        onClose={() => setNewSampleModalOpen(false)}
        buyers={buyers}
        sampleTypes={sampleTypes}
        sizes={sizes}
        productItems={productItems}
        sampleOrders={sampleOrders}
        operators={operators}
        holidays={holidays}
        onAddSample={handleAddSample}
        onAddBulkSamples={handleAddBulkSamples}
        dbStatus={dbStatus}
        onOpenMasterData={(tab) => {
          setActiveTab('MASTER');
        }}
      />
    </div>
  );
}
