import React, { useState, useMemo } from 'react';
import { 
  Zap, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Users, 
  Calendar, 
  RotateCcw, 
  Save, 
  ArrowRight, 
  SlidersHorizontal, 
  Flame, 
  ChevronRight, 
  ChevronLeft,
  Info,
  CalendarDays,
  ShieldAlert,
  Shirt,
  Package,
  Layers,
  Building2,
  Tag,
  Hash,
  Droplets
} from 'lucide-react';

import { 
  getWorkingDaysInMonth, 
  formatDateKey, 
  formatShortDateWithDay,
  getEffectiveOperatorCapacity
} from '../utils/workingDays';

import { 
  runUrgentOrderSimulation, 
  getNormalLeadTimeDueDate,
  calculateRequiredSewingOperatorsForDueDate 
} from '../utils/simulationEngine';

export default function PlanningSimulationView({
  sampleOrders = [],
  operators = [],
  buyers = [],
  sampleTypes = [],
  productItems = [],
  holidays = [],
  onApplySimulationToLive,
  onNavigateToPlanning
}) {
  const todayKey = formatDateKey(new Date());
  const now = new Date();

  // Calendar month & year navigation for Gantt view
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(now.getMonth());

  // Form State for Urgent Order Insertion
  const [urgentForm, setUrgentForm] = useState({
    sample_id: `URG-${Math.floor(1000 + Math.random() * 9000)}`,
    style: 'URGENT-SUMMER-POLO',
    buyer_id: buyers[0]?.id || '',
    buyer_name: buyers[0]?.buyer_name || buyers[0]?.name || 'Buyer Priority',
    sample_type: sampleTypes[0]?.type_code || 'PROTO',
    product_item: productItems[0]?.item_code || 'POLO',
    qty: 6,
    target_productivity: 0.8,
    working_hours: 8, // Ketentuan: Default 8 jam kerja, tapi user bisa entry sesuai kebutuhan
    allocated_operators: 1,
    has_washing: false,
    received_sr: todayKey,
    target_submit_due_date: ''
  });

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [applySuccessMsg, setApplySuccessMsg] = useState('');

  // Active operators count
  const totalActiveOps = getEffectiveOperatorCapacity(operators);

  // Selected buyer object for rich info display
  const selectedBuyerObj = buyers.find(b => b.id === urgentForm.buyer_id) || buyers[0] || null;

  // Real-time calculation of required sewing operators based on target due date, qty, and received date
  const requiredOpsAnalysis = useMemo(() => {
    return calculateRequiredSewingOperatorsForDueDate({
      received_sr: urgentForm.received_sr,
      target_submit_due_date: urgentForm.target_submit_due_date,
      qty: urgentForm.qty,
      target_productivity: urgentForm.target_productivity,
      working_hours: urgentForm.working_hours,
      has_washing: urgentForm.has_washing,
      holidays,
      maxActiveOperators: totalActiveOps
    });
  }, [urgentForm, holidays, totalActiveOps]);

  // Sync buyer name when buyer_id changes
  const handleBuyerChange = (e) => {
    const bId = e.target.value;
    const found = buyers.find(b => b.id === bId);
    setUrgentForm(prev => ({
      ...prev,
      buyer_id: bId,
      buyer_name: found ? found.buyer_name : 'Priority Buyer'
    }));
  };

  // Run Simulation automatically when form or dependencies change
  const simulationResult = useMemo(() => {
    return runUrgentOrderSimulation({
      currentSampleOrders: sampleOrders,
      urgentInput: urgentForm,
      operators,
      holidays
    });
  }, [sampleOrders, urgentForm, operators, holidays]);

  const {
    urgentSample,
    urgentSchedule,
    fullSimulationList,
    impactedSamplesList,
    totalImpacted,
    totalCriticalRed,
    workingHours,
    effectiveProd,
    maxCapacity
  } = simulationResult;

  // Working day columns for the current selected month Gantt view
  const workingDays = getWorkingDaysInMonth(currentYear, currentMonth, holidays);

  const monthLabel = new Date(currentYear, currentMonth, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric'
  });

  // Calculate daily operator allocation across all simulated samples
  const dailySimulationLoadData = useMemo(() => {
    const dailyLoads = {};
    const maxOps = Math.max(1, totalActiveOps);
    let hasOverAllocation = false;
    let totalOverAllocatedDays = 0;

    for (const day of workingDays) {
      dailyLoads[day.dateKey] = {
        dateKey: day.dateKey,
        allocatedOps: 0,
        maxOps,
        isOverAllocated: false,
        samples: []
      };
    }

    for (const item of fullSimulationList) {
      const { sample, schedule, isUrgent } = item;
      const ops = isUrgent 
        ? Math.max(1, Number(urgentForm.allocated_operators || 1))
        : Math.max(1, Number(schedule.sewingOps || sample.sewing_operators || sample.allocated_operators || 1));
      
      const startKey = schedule.sewingStartDate;
      const finishKey = schedule.sewingFinishDate;

      if (!startKey || !finishKey) continue;

      for (const day of workingDays) {
        const dateKey = day.dateKey;
        if (dateKey >= startKey && dateKey <= finishKey) {
          if (!dailyLoads[dateKey]) {
            dailyLoads[dateKey] = {
              dateKey,
              allocatedOps: 0,
              maxOps,
              isOverAllocated: false,
              samples: []
            };
          }
          dailyLoads[dateKey].allocatedOps += ops;
          dailyLoads[dateKey].samples.push({
            sample_id: sample.sample_id,
            style: sample.style,
            isUrgent,
            ops
          });
        }
      }
    }

    // Check over-allocation
    for (const day of workingDays) {
      const load = dailyLoads[day.dateKey];
      if (load && load.allocatedOps > maxOps) {
        load.isOverAllocated = true;
        hasOverAllocation = true;
        totalOverAllocatedDays++;
      }
    }

    return {
      dailyLoads,
      hasOverAllocation,
      totalOverAllocatedDays
    };
  }, [fullSimulationList, workingDays, totalActiveOps, urgentForm.allocated_operators]);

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

  const handleResetForm = () => {
    setUrgentForm({
      sample_id: `URG-${Math.floor(1000 + Math.random() * 9000)}`,
      style: '',
      buyer_id: buyers[0]?.id || '',
      buyer_name: buyers[0]?.buyer_name || 'Buyer Priority',
      sample_type: sampleTypes[0]?.type_code || 'PROTO',
      product_item: productItems[0]?.item_code || 'POLO',
      qty: 4,
      target_productivity: 0.8,
      working_hours: 8,
      allocated_operators: 1,
      has_washing: false,
      received_sr: todayKey,
      target_submit_due_date: ''
    });
    setApplySuccessMsg('');
  };

  // Execute applying the simulated schedule into actual live planning
  const handleExecuteApply = async () => {
    if (!onApplySimulationToLive) return;

    // Prepare payload
    const payload = {
      urgentSample: {
        ...urgentSample,
        status: 'DRAFT',
        created_at: new Date().toISOString(),
        plan_pattern_date: urgentSchedule.patternDate,
        plan_cutting_date: urgentSchedule.cuttingDate,
        plan_sewing_start: urgentSchedule.sewingStartDate,
        plan_sewing_finish: urgentSchedule.sewingFinishDate,
        plan_washing_send: urgentSchedule.washingSendDate,
        plan_washing_receive: urgentSchedule.washingReceiveDate,
        plan_delivery_date: urgentSchedule.deliveryDate,
        estimated_finish_date: urgentSchedule.deliveryDate,
        pcd_risk_status: urgentSchedule.riskStatus
      },
      impactedUpdates: fullSimulationList
        .filter(item => !item.isUrgent && item.schedule.isShifted)
        .map(item => ({
          sample_id: item.sample.sample_id,
          updates: {
            plan_sewing_start: item.schedule.sewingStartDate,
            plan_sewing_finish: item.schedule.sewingFinishDate,
            plan_washing_send: item.schedule.washingSendDate,
            plan_washing_receive: item.schedule.washingReceiveDate,
            plan_delivery_date: item.schedule.deliveryDate,
            estimated_finish_date: item.schedule.deliveryDate,
            pcd_risk_status: item.schedule.riskStatus
          }
        }))
    };

    setConfirmModalOpen(false);
    await onApplySimulationToLive(payload);
    setApplySuccessMsg('Perubahan simulasi berhasil diterapkan ke planning live!');
    setTimeout(() => {
      if (onNavigateToPlanning) onNavigateToPlanning();
    }, 1200);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      
      {/* HEADER HERO BANNER */}
      <div className="pipeline-funnel-card" style={{ background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(239, 68, 68, 0.05) 100%)', borderColor: 'rgba(245, 158, 11, 0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 10px', background: 'rgba(245, 158, 11, 0.18)', color: 'var(--accent-amber)', borderRadius: 20, fontSize: '0.72rem', fontWeight: 800, marginBottom: 6 }}>
              <Flame size={14} /> SIMULASI SANDBOX • TIDAK MENGUBAH DATA LIVE
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
              <SlidersHorizontal size={22} color="var(--accent-amber)" /> Simulasi Planning: Penyisipan Sample Urgent
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Uji skenario penyisipan sample mendadak dengan batasan ketat <strong>kapasitas operator pabrik ({totalActiveOps} op)</strong> dan <strong>jam kerja harian (default 8 jam)</strong>. Sistem otomatis mendeteksi sample yang tergeser dan menandai merah bila melewati batas lead time.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button 
              type="button" 
              className="btn-secondary"
              onClick={handleResetForm}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}
            >
              <RotateCcw size={15} /> Reset Form
            </button>
            <button 
              type="button" 
              className="btn-primary"
              onClick={() => setConfirmModalOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', background: 'var(--accent-amber)', borderColor: 'var(--accent-amber)', color: '#000', fontWeight: 800 }}
            >
              <Save size={16} /> Terapkan ke Planning Nyata
            </button>
          </div>
        </div>

        {/* STATS HIGHLIGHT ROW */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ background: 'var(--bg-input)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontWeight: 600 }}>Jam Kerja Yang Diterapkan</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary)', marginTop: 2 }}>
              {workingHours} Jam / Hari <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({(workingHours * 60)} mnt)</span>
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: 2 }}>
              {workingHours === 8 ? 'Normal 8 Jam' : `Custom (${workingHours > 8 ? '+' : ''}${workingHours - 8} jam dari normal)`}
            </div>
          </div>

          <div style={{ background: 'var(--bg-input)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontWeight: 600 }}>Durasi Jahit Urgent</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent-amber)', marginTop: 2 }}>
              {urgentSchedule.sewingDurationDays} Hari Kerja
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: 2 }}>
              {urgentForm.allocated_operators} Op • Prod {effectiveProd.toFixed(2)} pcs/d
            </div>
          </div>

          <div style={{ background: 'var(--bg-input)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontWeight: 600 }}>Total Sample Tergeser (Mundur)</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: totalImpacted > 0 ? 'var(--accent-amber)' : 'var(--accent-emerald)', marginTop: 2 }}>
              {totalImpacted} Sample
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: 2 }}>
              {totalImpacted === 0 ? 'Semua slot mencukupi' : 'Mengalami pergeseran jadwal'}
            </div>
          </div>

          <div style={{ background: 'var(--bg-input)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: totalCriticalRed > 0 ? '1px solid #ef4444' : '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.72rem', color: totalCriticalRed > 0 ? '#ef4444' : 'var(--text-dim)', fontWeight: 700 }}>
              Kritis / Terlambat (Merah)
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: totalCriticalRed > 0 ? '#ef4444' : 'var(--accent-emerald)', marginTop: 2 }}>
              {totalCriticalRed} Sample
            </div>
            <div style={{ fontSize: '0.68rem', color: totalCriticalRed > 0 ? '#fca5a5' : 'var(--text-dim)', marginTop: 2 }}>
              {totalCriticalRed > 0 ? 'Melebihi leadtime (7/10 d) / due date' : 'Semua aman dalam lead time'}
            </div>
          </div>
        </div>
      </div>

      {applySuccessMsg && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10b981', color: '#10b981', padding: '12px 16px', borderRadius: 'var(--radius-md)', fontWeight: 700, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 10 }}>
          <CheckCircle2 size={18} /> {applySuccessMsg}
        </div>
      )}

      {/* FORM INPUT URGENT ORDER DETAIL & CONSTRAINT PARAMETERS */}
      <div className="pipeline-funnel-card">
        {/* Section Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, paddingBottom: 14, borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ width: 34, height: 34, background: 'linear-gradient(135deg, rgba(245,158,11,0.2), rgba(245,158,11,0.08))', border: '1px solid rgba(245,158,11,0.35)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Zap size={16} color="var(--accent-amber)" />
          </div>
          <div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)' }}>Entry Parameter Sample Urgent & Jam Kerja</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: 1 }}>Isi semua parameter urgent untuk simulasi dampak antrian</div>
          </div>
        </div>

        {/* Row 1: Sample ID, Style, Buyer, Jenis Sample */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
          {/* Sample ID */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Hash size={13} color="var(--text-dim)" /> Sample ID Urgent
            </label>
            <input 
              type="text" 
              className="form-input"
              value={urgentForm.sample_id} 
              onChange={e => setUrgentForm(prev => ({ ...prev, sample_id: e.target.value }))}
              placeholder="Contoh: URG-001"
            />
          </div>

          {/* Style */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Shirt size={13} color="var(--primary)" /> Nama Style Urgent *
            </label>
            <input 
              type="text" 
              className="form-input"
              value={urgentForm.style} 
              onChange={e => setUrgentForm(prev => ({ ...prev, style: e.target.value }))}
              placeholder="Nama Style Sample"
            />
          </div>

          {/* Buyer */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={13} color="var(--primary)" /> Buyer * (Master Data)
            </label>
            {buyers.length > 0 ? (
              <select 
                className="form-select"
                value={urgentForm.buyer_id} 
                onChange={handleBuyerChange}
              >
                {buyers.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name || b.buyer_name} {b.brand_code ? `(${b.brand_code})` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <input 
                type="text" 
                className="form-input"
                value={urgentForm.buyer_name} 
                onChange={e => setUrgentForm(prev => ({ ...prev, buyer_name: e.target.value }))}
                placeholder="Nama Buyer"
              />
            )}
            {selectedBuyerObj && (
              <div style={{ marginTop: 6, padding: '7px 10px', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', fontSize: '0.72rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', color: 'var(--text-muted)' }}>
                  <span><strong>Brand:</strong> <span style={{ color: 'var(--primary)', fontWeight: 800 }}>{selectedBuyerObj.brand_code || '-'}</span></span>
                  <span><strong>Negara:</strong> {selectedBuyerObj.country || '-'}</span>
                  <span><strong>Kontak:</strong> {selectedBuyerObj.contact_person || '-'}</span>
                </div>
              </div>
            )}
          </div>

          {/* Status / Jenis Sample */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Tag size={13} color="var(--accent-purple)" /> Status / Jenis Sample
            </label>
            <select 
              className="form-select"
              value={urgentForm.sample_type} 
              onChange={e => setUrgentForm(prev => ({ ...prev, sample_type: e.target.value }))}
            >
              {sampleTypes.length > 0 ? (
                sampleTypes.map(st => (
                  <option key={st.type_code} value={st.type_code}>{st.type_name} ({st.type_code})</option>
                ))
              ) : (
                <>
                  <option value="PROTO">Proto Sample</option>
                  <option value="FIT">Fit Sample</option>
                  <option value="PPS">PP Sample</option>
                  <option value="SMS">Salesman Sample</option>
                  <option value="TOP">TOP Sample</option>
                </>
              )}
            </select>
          </div>
        </div>

        {/* Row 2: Item Garmen, Qty, Jam Kerja, Target Prod */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 16 }}>
          {/* Product Item */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Package size={13} color="var(--accent-emerald)" /> Item Garmen
            </label>
            <select 
              className="form-select"
              value={urgentForm.product_item} 
              onChange={e => setUrgentForm(prev => ({ ...prev, product_item: e.target.value }))}
            >
              {productItems.length > 0 ? (
                productItems.map(p => (
                  <option key={p.item_code} value={p.item_code}>{p.item_name}</option>
                ))
              ) : (
                <>
                  <option value="POLO">Polo Shirt</option>
                  <option value="SHIRT">Shirt</option>
                  <option value="PANT">Pants</option>
                  <option value="JACKET">Jacket</option>
                </>
              )}
            </select>
          </div>

          {/* Total Qty */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Layers size={13} color="var(--text-muted)" /> Total Qty (Pcs) *
            </label>
            <input 
              type="number" 
              min="1" 
              max="500"
              className="form-input"
              value={urgentForm.qty} 
              onChange={e => setUrgentForm(prev => ({ ...prev, qty: Math.max(1, Number(e.target.value) || 1) }))}
              style={{ fontFamily: 'var(--font-mono)' }}
            />
          </div>

          {/* Jam Kerja Harian */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--primary)', fontWeight: 700 }}>
                <Clock size={13} color="var(--primary)" /> Jam Kerja / Hari
              </span>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-dim)', fontWeight: 500 }}>Default: 8 Jam</span>
            </label>
            <input 
              type="number" 
              step="0.5"
              min="4" 
              max="16"
              className="form-input"
              value={urgentForm.working_hours} 
              onChange={e => setUrgentForm(prev => ({ ...prev, working_hours: Math.max(1, Number(e.target.value) || 8) }))}
              style={{ fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-mono)', fontSize: '1rem', border: '1px solid rgba(56,189,248,0.35)', background: 'rgba(56,189,248,0.06)' }}
            />
            <div style={{ fontSize: '0.67rem', color: 'var(--text-dim)', marginTop: 2 }}>Dapat diedit jika shift bertambah/lembur.</div>
          </div>

          {/* Target Produktivitas */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <SlidersHorizontal size={13} color="var(--accent-amber)" /> Target Prod (Pcs/Op/Day)
            </label>
            <input 
              type="number" 
              step="0.1" 
              min="0.1" 
              max="20"
              className="form-input"
              value={urgentForm.target_productivity} 
              onChange={e => setUrgentForm(prev => ({ ...prev, target_productivity: Math.max(0.1, Number(e.target.value) || 0.8) }))}
            />
          </div>
        </div>

        {/* Row 3: Operator, Tgl Masuk SR, Due Date, Washing */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          {/* Alokasi Operator Urgent */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Users size={13} color="var(--accent-cyan)" /> Alokasi Op Urgent (Maks {totalActiveOps})
            </label>
            <input 
              type="number" 
              min="1" 
              max={totalActiveOps}
              className="form-input"
              value={urgentForm.allocated_operators} 
              onChange={e => setUrgentForm(prev => ({ ...prev, allocated_operators: Math.min(totalActiveOps, Math.max(1, Number(e.target.value) || 1)) }))}
            />
          </div>

          {/* Tanggal Masuk Sample Room */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={13} color="var(--text-muted)" /> Tgl Masuk SR (Hari H)
            </label>
            <input 
              type="date" 
              className="form-input"
              value={urgentForm.received_sr} 
              onChange={e => setUrgentForm(prev => ({ ...prev, received_sr: e.target.value }))}
            />
          </div>

          {/* Target Due Date Buyer */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <CalendarDays size={13} color="var(--status-warning)" /> Target Due Date Buyer <span style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>(Opsional)</span>
            </label>
            <input 
              type="date" 
              className="form-input"
              value={urgentForm.target_submit_due_date} 
              onChange={e => setUrgentForm(prev => ({ ...prev, target_submit_due_date: e.target.value }))}
            />
          </div>

          {/* Toggle Washing */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Droplets size={13} color="var(--accent-purple)" /> Kebutuhan Washing
            </label>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              cursor: 'pointer',
              padding: '9px 13px',
              background: urgentForm.has_washing ? 'rgba(168,85,247,0.08)' : 'var(--bg-input)',
              border: urgentForm.has_washing ? '1px solid rgba(168,85,247,0.35)' : '1px solid var(--border-medium)',
              borderRadius: 'var(--radius-md)',
              transition: 'all 150ms ease',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: urgentForm.has_washing ? '#c084fc' : 'var(--text-muted)'
            }}>
              <input 
                type="checkbox" 
                checked={urgentForm.has_washing}
                onChange={e => setUrgentForm(prev => ({ ...prev, has_washing: e.target.checked }))}
                style={{ width: 15, height: 15, accentColor: 'var(--accent-purple)' }}
              />
              <span>{urgentForm.has_washing ? 'WASHING (Leadtime 10 Hari)' : 'NON-WASH (Leadtime 7 Hari)'}</span>
            </label>
          </div>
        </div>

        {/* REKOMENDASI KEBUTUHAN OPERATOR SEWING SESUAI TARGET DUE DATE */}
        <div style={{
          marginTop: 18,
          padding: '14px 18px',
          background: !requiredOpsAnalysis.hasTarget 
            ? 'var(--bg-input)'
            : !requiredOpsAnalysis.isFeasible || requiredOpsAnalysis.exceedsCapacity 
              ? 'rgba(239, 68, 68, 0.08)' 
              : 'rgba(16, 185, 129, 0.08)',
          border: !requiredOpsAnalysis.hasTarget 
            ? '1px dashed var(--border-subtle)'
            : !requiredOpsAnalysis.isFeasible || requiredOpsAnalysis.exceedsCapacity 
              ? '1px solid rgba(239, 68, 68, 0.35)' 
              : '1px solid rgba(16, 185, 129, 0.35)',
          borderRadius: 'var(--radius-md)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Users size={22} color={!requiredOpsAnalysis.hasTarget ? 'var(--text-dim)' : requiredOpsAnalysis.exceedsCapacity || !requiredOpsAnalysis.isFeasible ? '#ef4444' : 'var(--accent-emerald)'} />
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: !requiredOpsAnalysis.hasTarget ? 'var(--text-main)' : requiredOpsAnalysis.exceedsCapacity || !requiredOpsAnalysis.isFeasible ? '#ef4444' : 'var(--accent-emerald)' }}>
                  Analisis Kebutuhan Operator Sewing untuk Target Due Date
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                  {requiredOpsAnalysis.message}
                </div>
              </div>
            </div>

            {requiredOpsAnalysis.hasTarget && requiredOpsAnalysis.isFeasible && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Kebutuhan Operator:</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 900, color: requiredOpsAnalysis.exceedsCapacity ? '#ef4444' : 'var(--accent-emerald)' }}>
                    {requiredOpsAnalysis.requiredOps} <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Operator</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setUrgentForm(prev => ({ ...prev, allocated_operators: Math.min(totalActiveOps, requiredOpsAnalysis.requiredOps) }))}
                  style={{
                    fontSize: '0.75rem',
                    padding: '6px 12px',
                    background: requiredOpsAnalysis.exceedsCapacity ? '#ef4444' : 'var(--primary)',
                    borderColor: requiredOpsAnalysis.exceedsCapacity ? '#ef4444' : 'var(--primary)'
                  }}
                  title="Terapkan jumlah operator ini ke input alokasi operator form"
                >
                  Gunakan {requiredOpsAnalysis.requiredOps} Operator Ini
                </button>
              </div>
            )}
          </div>

          {requiredOpsAnalysis.hasTarget && requiredOpsAnalysis.isFeasible && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', fontSize: '0.73rem', color: 'var(--text-dim)', flexWrap: 'wrap' }}>
              <span>• Tanggal Masuk SR: <strong>{formatShortDateWithDay(urgentForm.received_sr)}</strong></span>
              <span>• Sewing Mulai (H+2): <strong>{formatShortDateWithDay(requiredOpsAnalysis.sewingStartDate)}</strong></span>
              <span>• Max Sewing Selesai: <strong>{formatShortDateWithDay(requiredOpsAnalysis.maxSewingFinishDate)}</strong></span>
              <span>• Sisa Hari Jahit Tersedia: <strong>{requiredOpsAnalysis.availableSewingDays} Hari Kerja</strong></span>
              <span>• Target Kirim Buyer: <strong>{formatShortDateWithDay(urgentForm.target_submit_due_date)}</strong></span>
            </div>
          )}
        </div>
      </div>

      {/* IMPACTED SAMPLES LIST & DELAY WARNING CARD */}
      <div className="pipeline-funnel-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} color={totalCriticalRed > 0 ? '#ef4444' : 'var(--accent-amber)'} /> 
              Daftar Sample Yang Terdampak Masuknya Style Urgent
            </h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
              Sample otomatis ditandai <strong>MERAH</strong> jika tanggal kirim melebihi target submit due date atau melebihi normal lead time (non-wash 7 hari kerja, washing 10 hari kerja).
            </p>
          </div>

          <span className="kanban-badge" style={{ background: totalCriticalRed > 0 ? '#ef4444' : 'var(--bg-input)', fontSize: '0.75rem' }}>
            {totalCriticalRed} Kritis / Terlambat
          </span>
        </div>

        {impactedSamplesList.length === 0 ? (
          <div style={{ padding: '24px 16px', textAlign: 'center', background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: 'var(--radius-sm)', color: 'var(--accent-emerald)', fontSize: '0.82rem' }}>
            <CheckCircle2 size={24} style={{ margin: '0 auto 6px' }} />
            <strong>Kapasitas Operator Mencukupi!</strong> Tidak ada sample yang tergeser mundur akibat penambahan urgent style ini.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="timeline-table" style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th style={{ width: 175 }}>Sample ID, Style & Color</th>
                  <th>Buyer & Qty</th>
                  <th style={{ width: 130 }}>Jadwal Semula</th>
                  <th style={{ width: 140 }}>Jadwal Baru Simulasi</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Mundur</th>
                  <th style={{ width: 150 }}>Normal Leadtime (Max)</th>
                  <th style={{ width: 200 }}>Status & Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {impactedSamplesList.map(item => {
                  return (
                    <tr 
                      key={item.sample_id}
                      style={{ 
                        background: item.is_critical_red ? 'rgba(239, 68, 68, 0.08)' : 'inherit',
                        borderLeft: item.is_critical_red ? '3px solid #ef4444' : 'inherit'
                      }}
                    >
                      <td style={{ fontWeight: 800 }}>
                        <div style={{ color: item.is_critical_red ? '#ef4444' : 'var(--text-main)' }}>
                          {item.sample_id}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                          <span 
                            style={{ 
                              fontSize: '0.72rem', 
                              color: 'var(--text-dim)', 
                              fontWeight: 500,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              maxWidth: item.color ? 85 : 160
                            }} 
                            title={`Style: ${item.style}`}
                          >
                            {item.style}
                          </span>
                          {item.color && (
                            <span 
                              style={{ 
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                fontSize: '0.64rem', 
                                padding: '1px 5px', 
                                borderRadius: 3, 
                                background: 'rgba(255, 255, 255, 0.08)', 
                                color: '#cbd5e1', 
                                fontWeight: 600,
                                border: '1px solid rgba(255, 255, 255, 0.12)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: 80
                              }}
                              title={`Color: ${item.color}`}
                            >
                              <span style={{ color: 'var(--primary)', fontSize: '0.55rem' }}>●</span>
                              {item.color}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{item.buyer_name}</div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)' }}>
                          {item.qty} Pcs • {item.has_washing ? 'Washing' : 'Non-Wash'}
                        </div>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                        {formatShortDateWithDay(item.original_delivery)}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 800, color: item.is_critical_red ? '#ef4444' : 'var(--accent-amber)' }}>
                        {formatShortDateWithDay(item.simulated_delivery)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ 
                          padding: '2px 8px', 
                          borderRadius: 'var(--radius-sm)', 
                          fontSize: '0.72rem', 
                          fontWeight: 800,
                          background: item.is_critical_red ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.18)',
                          color: item.is_critical_red ? '#ef4444' : 'var(--accent-amber)'
                        }}>
                          +{item.shifted_days} Hari Kerja
                        </span>
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                        <div>{formatShortDateWithDay(item.normal_lead_time_date)}</div>
                        <div style={{ fontSize: '0.66rem' }}>
                          ({item.has_washing ? '10 hari' : '7 hari'} dari tgl terima)
                        </div>
                      </td>
                      <td>
                        {item.is_critical_red ? (
                          <div>
                            <span style={{ 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              gap: 4, 
                              padding: '2px 7px', 
                              background: '#ef4444', 
                              color: '#fff', 
                              borderRadius: 3, 
                              fontSize: '0.68rem', 
                              fontWeight: 800 
                            }}>
                              <ShieldAlert size={11} /> TERLAMBAT / KRITIS
                            </span>
                            <div style={{ fontSize: '0.68rem', color: '#f87171', marginTop: 3 }}>
                              {item.reason}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <span style={{ 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              gap: 4, 
                              padding: '2px 7px', 
                              background: 'rgba(245, 158, 11, 0.2)', 
                              color: 'var(--accent-amber)', 
                              borderRadius: 3, 
                              fontSize: '0.68rem', 
                              fontWeight: 700 
                            }}>
                              Mundur (Dalam Toleransi)
                            </span>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: 3 }}>
                              Masih dalam batas normal lead time.
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* OVER-ALLOCATION CAPACITY ALERT BANNER */}
      {dailySimulationLoadData.hasOverAllocation && (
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
                Terdeteksi <strong>{dailySimulationLoadData.totalOverAllocatedDays} hari kerja</strong> di mana total alokasi operator pada style sample melebihi jumlah operator pabrik ({totalActiveOps} operator aktif).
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
            Batas Maks: {totalActiveOps} Operator
          </div>
        </div>
      )}

      {/* GANTT CHART VIEW OF SIMULATION SCENARIO */}
      <div className="gantt-card">
        {/* Month Switcher Toolbar */}
        <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-input)', padding: '4px 8px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <button className="btn-icon" onClick={handlePrevMonth} title="Bulan Sebelumnya">
              <ChevronLeft size={16} />
            </button>
            <span style={{ fontWeight: 800, fontSize: '0.88rem', minWidth: 140, textAlign: 'center', color: 'var(--primary)' }}>
              {monthLabel}
            </span>
            <button className="btn-icon" onClick={handleNextMonth} title="Bulan Berikutnya">
              <ChevronRight size={16} />
            </button>
            <button 
              type="button" 
              onClick={() => { const now = new Date(); setCurrentYear(now.getFullYear()); setCurrentMonth(now.getMonth()); }} 
              className="btn-secondary"
              style={{ fontSize: '0.72rem', padding: '3px 8px', marginLeft: 4 }}
            >
              Bulan Ini
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: '0.74rem', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 12, height: 12, background: 'var(--accent-amber)', borderRadius: 2 }}></span>
              <strong>Urgent Style Baru</strong>
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 12, height: 12, background: '#ef4444', borderRadius: 2 }}></span>
              <strong>Sample Terlambat (Kritis)</strong>
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 12, height: 12, background: 'rgba(56, 189, 248, 0.4)', borderRadius: 2 }}></span>
              <strong>Hari Ini</strong>
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, background: 'rgba(239, 68, 68, 0.25)', border: '1px solid #ef4444', borderRadius: 2 }}></span>
              <strong>Hari Libur Pabrik</strong>
            </span>
          </div>
        </div>

        {/* Legenda Tahapan Lengkap Seperti Auto Planning */}
        <div style={{ padding: '10px 16px', background: 'rgba(0, 0, 0, 0.15)', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: '0.73rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 800, color: 'var(--text-dim)' }}>LEGENDA TAHAPAN:</span>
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
              <span>5. Washing Cycle (W-1 Kirim → W-2 Cuci → W-3 Terima)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="gantt-milestone-pill delivery-finish" style={{ width: 38, height: 18, fontSize: '0.6rem' }}>KIRIM</span>
              <span>6. Kirim Sample ke Buyer (Finish)</span>
            </div>
          </div>
        </div>

        {/* Gantt Table */}
        <div className="gantt-scroll-wrapper">
          <table className="gantt-table">
            <thead>
              <tr>
                <th className="gantt-frozen-header" style={{ width: 190, minWidth: 190, background: 'var(--bg-card)', zIndex: 3 }}>
                  Sample ID, Style & Color
                </th>
                <th style={{ width: 140, minWidth: 140 }}>
                  Buyer & Item
                </th>
                <th style={{ width: 90, minWidth: 90, textAlign: 'center' }}>
                  Qty & Wash
                </th>
                <th style={{ width: 120, minWidth: 120 }}>
                  Target Due Date
                </th>
                <th style={{ width: 130, minWidth: 130 }}>
                  Est. Kirim Baru
                </th>

                {/* Working Day Columns */}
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
              {fullSimulationList.map(({ sample, schedule, isUrgent }) => {
                const isCritical = schedule.isCriticalRed;
                const isShifted = schedule.isShifted;

                return (
                  <tr 
                    key={sample.sample_id}
                    style={{ 
                      background: isUrgent 
                        ? 'rgba(245, 158, 11, 0.08)' 
                        : isCritical 
                          ? 'rgba(239, 68, 68, 0.06)' 
                          : 'inherit' 
                    }}
                  >
                    {/* Frozen Sample Column */}
                    <td 
                      className="gantt-frozen-cell"
                      style={{
                        background: isUrgent 
                          ? '#231b0e' 
                          : isCritical 
                            ? '#241417' 
                            : 'var(--bg-card)',
                        boxShadow: '2px 0 6px rgba(0,0,0,0.25)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isUrgent && (
                          <span style={{ padding: '1px 5px', background: 'var(--accent-amber)', color: '#000', borderRadius: 3, fontSize: '0.62rem', fontWeight: 900 }}>
                            URGENT
                          </span>
                        )}
                        {!isUrgent && isShifted && (
                          <span style={{ padding: '1px 5px', background: isCritical ? '#ef4444' : 'rgba(245, 158, 11, 0.25)', color: isCritical ? '#fff' : 'var(--accent-amber)', borderRadius: 3, fontSize: '0.62rem', fontWeight: 800 }}>
                            +{schedule.shiftedDaysCount}d
                          </span>
                        )}
                        <span style={{ fontWeight: 800, fontSize: '0.82rem', color: isCritical ? '#ef4444' : 'inherit' }}>
                          {sample.sample_id}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                        <span 
                          style={{ 
                            fontSize: '0.72rem', 
                            color: 'var(--text-muted)', 
                            overflow: 'hidden', 
                            textOverflow: 'ellipsis', 
                            whiteSpace: 'nowrap', 
                            maxWidth: sample.color ? 85 : 175 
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
                              fontSize: '0.64rem', 
                              padding: '1px 5px', 
                              borderRadius: 3, 
                              background: 'rgba(255, 255, 255, 0.08)', 
                              color: '#cbd5e1', 
                              fontWeight: 600, 
                              border: '1px solid rgba(255, 255, 255, 0.12)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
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

                    {/* Buyer & Item */}
                    <td>
                      <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{sample.buyer_name}</div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)' }}>{sample.sample_type} • {sample.product_item}</div>
                    </td>

                    {/* Qty & Wash */}
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 800, fontFamily: 'var(--font-mono)' }}>{sample.qty} Pcs</div>
                      <span style={{ fontSize: '0.62rem', fontWeight: 700, color: sample.has_washing ? '#c084fc' : 'var(--text-dim)' }}>
                        {sample.has_washing ? 'WASHING' : 'NON-WASH'}
                      </span>
                    </td>

                    {/* Target Due Date */}
                    <td>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                        {formatShortDateWithDay(sample.target_submit_due_date)}
                      </div>
                    </td>

                    {/* Est Kirim Baru */}
                    <td>
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: isCritical ? '#ef4444' : isShifted ? 'var(--accent-amber)' : 'var(--accent-emerald)' }}>
                        {formatShortDateWithDay(schedule.deliveryDate)}
                      </div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>
                        Total: {schedule.totalWorkingDays} Hari Kerja
                      </div>
                    </td>

                    {/* Timeline Cells with explicit activity mention */}
                    {workingDays.map(day => {
                      const dateKey = day.dateKey;
                      const isHoliday = day.isHoliday;
                      const isToday = day.isToday;

                      const isMaterial = dateKey === schedule.materialDate;
                      const isPatternCutting = dateKey === schedule.patternDate;
                      const isSewing = dateKey >= schedule.sewingStartDate && dateKey <= schedule.sewingFinishDate;
                      const isWashSend = schedule.hasWashing && dateKey === schedule.washingSendDate;
                      const isWashCycle = schedule.hasWashing && dateKey > schedule.washingSendDate && dateKey < schedule.washingReceiveDate;
                      const isWashReceive = schedule.hasWashing && dateKey === schedule.washingReceiveDate;
                      const isDelivery = dateKey === schedule.deliveryDate;
                      const isTargetDue = Boolean(sample.target_submit_due_date) && dateKey === sample.target_submit_due_date;

                      const sewingOpsCount = isUrgent 
                        ? Math.max(1, Number(urgentForm.allocated_operators || 1)) 
                        : (schedule.sewingOps || 1);

                      return (
                        <td 
                          key={dateKey} 
                          className={`gantt-cell ${isHoliday ? 'holiday-col' : ''} ${isToday ? 'today-col' : ''}`}
                        >
                          {/* Target Deadline Buyer Pin Indicator */}
                          {isTargetDue && (
                            <div className="due-date-target-marker" title={`Target Deadline Buyer: ${dateKey}`} />
                          )}

                          {isMaterial && (
                            <span 
                              className="gantt-milestone-pill mat-prep"
                              title={`1. Material Ready (Hari H): ${dateKey}`}
                            >
                              MAT
                            </span>
                          )}

                          {isPatternCutting && (
                            <span 
                              className="gantt-milestone-pill pat-cut"
                              title={`2 & 3. Pattern Preparation & Cutting (Hari yang sama): ${dateKey}`}
                            >
                              P+C
                            </span>
                          )}

                          {isSewing && (
                            <span 
                              className="gantt-milestone-pill sewing-flow"
                              style={{ 
                                background: isUrgent ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' : undefined,
                                borderColor: isUrgent ? '#f59e0b' : undefined 
                              }}
                              title={`4. Proses Sewing Line (${sewingOpsCount} Operator): ${dateKey}`}
                            >
                              SEW
                            </span>
                          )}

                          {isWashSend && (
                            <span 
                              className="gantt-milestone-pill wash-flow"
                              title={`5. Washing Hari 1 (Kirim ke Laundry): ${dateKey}`}
                            >
                              W-1
                            </span>
                          )}

                          {isWashCycle && (
                            <span 
                              className="gantt-milestone-pill wash-flow"
                              style={{ opacity: 0.85 }}
                              title={`5. Washing Hari 2 (Proses Cuci di Laundry): ${dateKey}`}
                            >
                              W-2
                            </span>
                          )}

                          {isWashReceive && (
                            <span 
                              className="gantt-milestone-pill wash-flow"
                              title={`5. Washing Hari 3 (Terima dari Laundry): ${dateKey}`}
                            >
                              W-3
                            </span>
                          )}

                          {isDelivery && (
                            <span 
                              className="gantt-milestone-pill delivery-finish"
                              style={{ 
                                background: isCritical ? '#ef4444' : undefined,
                                minWidth: 38,
                                padding: '2px 4px',
                                fontSize: '0.62rem'
                              }}
                              title={`6. Kirim Sample ke Buyer (Finish): ${dateKey}`}
                            >
                              KIRIM
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>

            {/* TFOOT: REKAPITULASI JUMLAH OPERATOR YANG DIPAKAI SETIAP HARI */}
            <tfoot style={{ position: 'sticky', bottom: 0, zIndex: 12, background: 'var(--bg-surface)' }}>
              <tr style={{ borderTop: '2px solid var(--border-medium)', background: 'var(--bg-card)' }}>
                <td colSpan={5} className="gantt-frozen-cell" style={{ padding: '8px 12px', background: 'var(--bg-card)', boxShadow: '2px 0 6px rgba(0,0,0,0.25)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Users size={16} color="var(--primary)" />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.8rem', color: 'var(--text-main)' }}>
                          Total Beban Alokasi Operator Harian
                        </div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)' }}>
                          Batas Maksimal: <strong>{totalActiveOps} Operator</strong> Pabrik Tersedia
                        </div>
                      </div>
                    </div>
                    {dailySimulationLoadData.hasOverAllocation && (
                      <span className="kanban-badge danger" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                        ⚠️ Over Capacity
                      </span>
                    )}
                  </div>
                </td>

                {workingDays.map(day => {
                  const load = dailySimulationLoadData.dailyLoads[day.dateKey] || { allocatedOps: 0, maxOps: totalActiveOps, isOverAllocated: false, samples: [] };
                  const isOver = load.isOverAllocated;
                  const isUsed = load.allocatedOps > 0;
                  const sampleDetail = load.samples && load.samples.length > 0
                    ? load.samples.map(s => `${s.style} (${s.ops} Op${s.isUrgent ? ' - Urgent' : ''})`).join(', ')
                    : 'Tidak ada jadwal jahit';

                  return (
                    <td 
                      key={day.dateKey}
                      className={`gantt-cell ${day.isHoliday ? 'holiday-col' : ''} ${day.isToday ? 'today-col' : ''}`}
                      style={{
                        textAlign: 'center',
                        padding: '6px 2px',
                        background: isOver ? 'rgba(239, 68, 68, 0.18)' : (isUsed ? 'rgba(16, 185, 129, 0.08)' : 'transparent'),
                        borderTop: isOver ? '2px solid #ef4444' : '1px solid var(--border-subtle)'
                      }}
                      title={isOver 
                        ? `Over Capacity: ${load.allocatedOps}/${totalActiveOps} Op! Melebihi kapasitas pabrik! Detail: ${sampleDetail}` 
                        : `Alokasi: ${load.allocatedOps}/${totalActiveOps} Op pada ${day.dayName}, ${day.dayNum} ${day.monthName}. Detail: ${sampleDetail}`}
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
                        <span>{load.allocatedOps > 0 ? `${load.allocatedOps} Op` : '-'}</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* CONFIRMATION MODAL BEFORE APPLYING SIMULATION TO LIVE */}
      {confirmModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Save size={18} color="var(--primary)" /> Konfirmasi Terapkan Perencanaan
              </h3>
              <button className="btn-icon" onClick={() => setConfirmModalOpen(false)}>×</button>
            </div>

            <div style={{ padding: '16px 20px', fontSize: '0.84rem' }}>
              <p>
                Anda akan menerapkan hasil simulasi skenario urgent ke <strong>database live perencanaan pabrik</strong>:
              </p>

              <div style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 'var(--radius-sm)', margin: '14px 0', border: '1px solid var(--border-subtle)' }}>
                <div>• Menambahkan 1 urgent sample: <strong>{urgentForm.style} ({urgentForm.qty} pcs)</strong></div>
                <div>• Menggeser mundur jadwal <strong>{totalImpacted} sample eksisting</strong></div>
                {totalCriticalRed > 0 && (
                  <div style={{ color: '#ef4444', fontWeight: 700, marginTop: 4 }}>
                    • ⚠️ <strong>{totalCriticalRed} sample akan melewati batas leadtime / target submit due date!</strong>
                  </div>
                )}
              </div>

              <p style={{ color: 'var(--text-dim)', fontSize: '0.78rem' }}>
                Apakah Anda yakin ingin memperbarui jadwal live? Tindakan ini akan menyimpan urgent order baru dan mengupdate tanggal sewing/delivery sample yang terdampak.
              </p>
            </div>

            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn-secondary" onClick={() => setConfirmModalOpen(false)}>
                Batal
              </button>
              <button 
                className="btn-primary" 
                onClick={handleExecuteApply}
                style={{ background: 'var(--accent-amber)', borderColor: 'var(--accent-amber)', color: '#000', fontWeight: 800 }}
              >
                Ya, Terapkan Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
