import React, { useState, useEffect } from 'react';
import { 
  X, 
  Printer, 
  QrCode, 
  Barcode, 
  Calendar, 
  Clock, 
  User, 
  Layers, 
  Scissors, 
  CheckCircle2, 
  Tag, 
  History,
  FileCheck,
  Building,
  Building2,
  ArrowRight,
  Trash2,
  CalendarCheck,
  Save,
  RotateCcw,
  Check,
  AlertTriangle,
  PauseCircle,
  Play,
  Ban,
  AlertOctagon,
  Info
} from 'lucide-react';
import { STAGES_CONFIG } from '../data/mockData';
import { calculateSampleSchedule, formatShortDateWithDay } from '../utils/workingDays';

const formatDisplayDate = (d) => {
  if (!d) return '';
  const dateStr = typeof d === 'string' ? d.slice(0, 10) : new Date(d).toISOString().slice(0, 10);
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};

export default function SampleDetailModal({ 
  sample, 
  scanLogs = [], 
  buyers = [],
  onClose, 
  onOpenScanner,
  onDeleteSampleOrder,
  onUpdateActuals,
  onHoldSampleOrder,
  onResumeSampleOrder,
  onCancelSampleOrder
}) {
  const [activeTab, setActiveTab] = useState('DETAILS'); // 'DETAILS' | 'ACTUALS' | 'PRINT_TAG' | 'SCAN_LOGS'

  const todayStr = new Date().toISOString().slice(0, 10);

  // Dialog States for Hold, Resume, and Cancel
  const [showHoldDialog, setShowHoldDialog] = useState(false);
  const [holdReason, setHoldReason] = useState('');
  const [holdDate, setHoldDate] = useState(todayStr);

  const [showResumeDialog, setShowResumeDialog] = useState(false);
  const [resumeNotes, setResumeNotes] = useState('');
  const [resumeDate, setResumeDate] = useState(todayStr);

  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelDate, setCancelDate] = useState(todayStr);

  const [actionLoading, setActionLoading] = useState(false);

  const getCleanDateStr = (val) => {
    if (!val) return '';
    if (typeof val === 'string') return val.slice(0, 10);
    return new Date(val).toISOString().slice(0, 10);
  };

  const [actualsForm, setActualsForm] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync actualsForm whenever sample changes
  useEffect(() => {
    if (sample) {
      setActualsForm({
        date_fabric_received: getCleanDateStr(sample.date_fabric_received || sample.received_fabric),
        date_trims_received: getCleanDateStr(sample.date_trims_received || sample.received_trim),
        date_actual_pattern_ready: getCleanDateStr(sample.date_actual_pattern_ready || sample.actual_pattern_ready || sample.actual_pattern_received),
        date_actual_cutting: getCleanDateStr(sample.date_actual_cutting || sample.actual_cutting),
        date_embro_print_send: getCleanDateStr(sample.date_embro_print_send || sample.actual_send_print_embro || sample.actual_send_embro),
        date_embro_print_received: getCleanDateStr(sample.date_embro_print_received || sample.actual_receive_print_embro || sample.actual_receive_embro),
        actual_sewing_start: getCleanDateStr(sample.actual_sewing_start),
        actual_sewing_finish: getCleanDateStr(sample.actual_sewing_finish),
        date_washing_send: getCleanDateStr(sample.date_washing_send || sample.actual_send_washing),
        date_washing_received: getCleanDateStr(sample.date_washing_received || sample.actual_receive_washing),
        date_bounding_send: getCleanDateStr(sample.date_bounding_send),
        date_bounding_received: getCleanDateStr(sample.date_bounding_received),
        actual_qc_completed: getCleanDateStr(sample.actual_qc_completed || sample.actual_qc_date),
        actual_submit: getCleanDateStr(sample.actual_submit || sample.actual_complete || sample.actual_sample_submit)
      });
      setSaveSuccess(false);
    }
  }, [sample]);

  if (!sample) return null;

  const isSampleOnHold = (sample.status || sample.status_sample) === 'ON_HOLD' || Boolean(sample.is_on_hold);
  const isSampleCancelled = (sample.status || sample.status_sample) === 'CANCELLED' || Boolean(sample.is_cancelled);

  const currentStageConfig = isSampleOnHold
    ? { label: 'ON HOLD (DITUNDA BUYER)', color: '#f59e0b' }
    : isSampleCancelled
    ? { label: 'CANCELLED (DIBATALKAN BUYER)', color: '#ef4444' }
    : STAGES_CONFIG.find(s => s.id === (sample.status || sample.status_sample)) || {
        label: (sample.status_sample || sample.status || 'DRAFT').replace(/_/g, ' '),
        color: 'var(--primary)'
      };

  const sampleScanLogs = scanLogs.filter(log => log.sample_id === sample.sample_id);

  const selectedBuyerInfo = buyers.find(b => 
    (b.buyer_name && b.buyer_name.toLowerCase() === (sample.buyer_name || '').toLowerCase()) ||
    (b.name && b.name.toLowerCase() === (sample.buyer_name || '').toLowerCase())
  );

  const handlePrint = () => {
    window.print();
  };

  const handleActualFieldChange = (field, val) => {
    setActualsForm(prev => ({ ...prev, [field]: val || null }));
    setSaveSuccess(false);
  };

  const handleSaveActuals = async () => {
    if (!onUpdateActuals || !sample) return;
    setIsSaving(true);
    await onUpdateActuals(sample.sample_id, actualsForm);
    setIsSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3500);
  };

  const handleConfirmHold = async () => {
    if (!holdReason.trim()) {
      alert('Alasan Hold Buyer wajib diisi.');
      return;
    }
    if (!onHoldSampleOrder) return;
    setActionLoading(true);
    const ok = await onHoldSampleOrder(sample.sample_id, holdReason.trim(), holdDate || null);
    setActionLoading(false);
    if (ok) {
      setShowHoldDialog(false);
      setHoldReason('');
    }
  };

  const handleConfirmResume = async () => {
    if (!onResumeSampleOrder) return;
    setActionLoading(true);
    const ok = await onResumeSampleOrder(sample.sample_id, resumeNotes.trim(), resumeDate || null);
    setActionLoading(false);
    if (ok) {
      setShowResumeDialog(false);
      setResumeNotes('');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelReason.trim()) {
      alert('Alasan pembatalan (cancel) wajib diisi.');
      return;
    }
    if (!onCancelSampleOrder) return;
    setActionLoading(true);
    const ok = await onCancelSampleOrder(sample.sample_id, cancelReason.trim(), cancelDate || null);
    setActionLoading(false);
    if (ok) {
      setShowCancelDialog(false);
      setCancelReason('');
    }
  };

  const calculateVariance = (planDateStr, actualDateStr) => {
    if (!planDateStr || !actualDateStr) return null;
    const plan = new Date(planDateStr.slice(0, 10));
    const act = new Date(actualDateStr.slice(0, 10));
    const diffDays = Math.round((act - plan) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return { label: '✓ Tepat Waktu', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' };
    if (diffDays > 0) return { label: `⚠️ +${diffDays} Hari Terlambat`, color: '#f87171', bg: 'rgba(239, 68, 68, 0.12)' };
    return { label: `✓ ${Math.abs(diffDays)} Hari Lebih Awal`, color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.12)' };
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="scanner-modal-content" 
        style={{ maxWidth: 800, maxHeight: '90vh' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="sample-id-tag" style={{ fontSize: '0.9rem', padding: '4px 10px' }}>
              {sample.sample_id}
            </span>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>{sample.style}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {sample.buyer_name} • Item: {sample.product_item || 'PANT'} • Model: {sample.model}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* Hold / Resume Action Buttons */}
            {isSampleOnHold ? (
              <button 
                type="button"
                className="btn-primary" 
                style={{ 
                  padding: '6px 12px', 
                  fontSize: '0.8rem', 
                  backgroundColor: '#10b981', 
                  borderColor: '#10b981',
                  color: '#fff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
                onClick={() => setShowResumeDialog(true)}
                title="Lanjutkan / Aktifkan Kembali Sample Order (Resume from Hold)"
              >
                <Play size={14} /> Resume Order
              </button>
            ) : !isSampleCancelled && sample.status !== 'COMPLETED' ? (
              <button 
                type="button"
                className="btn-secondary" 
                style={{ 
                  padding: '6px 12px', 
                  fontSize: '0.8rem', 
                  color: '#f59e0b', 
                  borderColor: 'rgba(245, 158, 11, 0.4)', 
                  backgroundColor: 'rgba(245, 158, 11, 0.08)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
                onClick={() => setShowHoldDialog(true)}
                title="Tunda Sample Order (Hold Buyer)"
              >
                <PauseCircle size={14} /> Hold Buyer
              </button>
            ) : null}

            {/* Cancel Action Button */}
            {!isSampleCancelled && sample.status !== 'COMPLETED' && (
              <button 
                type="button"
                className="btn-secondary" 
                style={{ 
                  padding: '6px 12px', 
                  fontSize: '0.8rem', 
                  color: '#ef4444', 
                  borderColor: 'rgba(239, 68, 68, 0.35)', 
                  backgroundColor: 'rgba(239, 68, 68, 0.08)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
                onClick={() => setShowCancelDialog(true)}
                title="Batalkan Sample Order (Cancel Buyer)"
              >
                <Ban size={14} /> Cancel Buyer
              </button>
            )}

            {onDeleteSampleOrder && (
              <button 
                type="button"
                className="btn-secondary" 
                style={{ 
                  padding: '6px 12px', 
                  fontSize: '0.8rem', 
                  color: '#ef4444', 
                  borderColor: 'rgba(239, 68, 68, 0.35)', 
                  backgroundColor: 'rgba(239, 68, 68, 0.08)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
                onClick={() => {
                  if (window.confirm(`Apakah Anda yakin ingin menghapus sample order ${sample.sample_id} (${sample.style}) dari database?`)) {
                    onDeleteSampleOrder(sample.sample_id || sample.id);
                  }
                }}
                title="Hapus Sample Order dari Database"
              >
                <Trash2 size={15} /> Hapus Order
              </button>
            )}
            {!isSampleCancelled && (
              <button 
                className="btn-primary" 
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                onClick={() => {
                  onClose();
                  onOpenScanner(sample);
                }}
              >
                <QrCode size={15} /> Scan Hand-off
              </button>
            )}
            <button className="close-btn" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', padding: '0 24px', background: 'rgba(255,255,255,0.01)', overflowX: 'auto' }}>
          <button 
            className={`mode-tab-btn ${activeTab === 'DETAILS' ? 'active' : ''}`}
            style={{ borderRadius: 0, borderBottom: activeTab === 'DETAILS' ? '2px solid var(--primary)' : '2px solid transparent' }}
            onClick={() => setActiveTab('DETAILS')}
          >
            Spesifikasi & Status
          </button>
          <button 
            className={`mode-tab-btn ${activeTab === 'ACTUALS' ? 'active' : ''}`}
            style={{ 
              borderRadius: 0, 
              borderBottom: activeTab === 'ACTUALS' ? '2px solid var(--accent-amber)' : '2px solid transparent',
              color: activeTab === 'ACTUALS' ? 'var(--accent-amber)' : undefined,
              fontWeight: activeTab === 'ACTUALS' ? 700 : 500
            }}
            onClick={() => setActiveTab('ACTUALS')}
          >
            <CalendarCheck size={15} /> Tracking Aktual (Plan vs Actual)
          </button>
          <button 
            className={`mode-tab-btn ${activeTab === 'PRINT_TAG' ? 'active' : ''}`}
            style={{ borderRadius: 0, borderBottom: activeTab === 'PRINT_TAG' ? '2px solid var(--primary)' : '2px solid transparent' }}
            onClick={() => setActiveTab('PRINT_TAG')}
          >
            <Barcode size={15} /> Cetak Label Barcode / QR Tag
          </button>
          <button 
            className={`mode-tab-btn ${activeTab === 'SCAN_LOGS' ? 'active' : ''}`}
            style={{ borderRadius: 0, borderBottom: activeTab === 'SCAN_LOGS' ? '2px solid var(--primary)' : '2px solid transparent' }}
            onClick={() => setActiveTab('SCAN_LOGS')}
          >
            <History size={15} /> Audit Jejak Scan ({sampleScanLogs.length})
          </button>
        </div>

        {/* Tab Body */}
        <div style={{ padding: 24, overflowY: 'auto' }}>
          {/* TAB 1: DETAILS */}
          {activeTab === 'DETAILS' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* ON HOLD ALERT BANNER */}
              {isSampleOnHold && (
                <div 
                  style={{
                    padding: '16px 20px',
                    borderRadius: 'var(--radius-lg)',
                    background: 'rgba(245, 158, 11, 0.12)',
                    border: '1.5px solid #f59e0b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                    <div style={{ background: '#f59e0b', color: '#000', borderRadius: '50%', padding: 8, display: 'flex' }}>
                      <PauseCircle size={24} />
                    </div>
                    <div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 6 }}>
                        SAMPLE ORDER SEDANG DI-HOLD BUYER
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-main)', marginTop: 4 }}>
                        <strong>Alasan Hold:</strong> {sample.hold_reason || 'Instruksi Penundaan Buyer'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 3 }}>
                        Ditahan sejak: {sample.hold_date ? new Date(sample.hold_date).toLocaleString('id-ID') : '-'} • Tahapan pengerjaan terakhir: <strong style={{ color: 'var(--primary)' }}>{(sample.previous_stage || 'DRAFT').replace(/_/g, ' ')}</strong>
                      </div>
                    </div>
                  </div>
                  <button 
                    type="button"
                    className="btn-primary" 
                    style={{ background: '#10b981', borderColor: '#10b981', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: '0.85rem' }}
                    onClick={() => setShowResumeDialog(true)}
                  >
                    <Play size={16} /> Lanjutkan Sample (Resume)
                  </button>
                </div>
              )}

              {/* CANCELLED ALERT BANNER */}
              {isSampleCancelled && (
                <div 
                  style={{
                    padding: '16px 20px',
                    borderRadius: 'var(--radius-lg)',
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1.5px solid #ef4444',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 14
                  }}
                >
                  <div style={{ background: '#ef4444', color: '#fff', borderRadius: '50%', padding: 8, display: 'flex' }}>
                    <Ban size={24} />
                  </div>
                  <div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: '#ef4444' }}>
                      SAMPLE ORDER TELAH DIBATALKAN BUYER (CANCELLED)
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-main)', marginTop: 4 }}>
                      <strong>Alasan Pembatalan:</strong> {sample.cancel_reason || 'Instruksi Pembatalan Buyer'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 3 }}>
                      Dibatalkan pada: {sample.cancel_date ? new Date(sample.cancel_date).toLocaleString('id-ID') : '-'} • Tahapan saat dibatalkan: <strong style={{ color: 'var(--text-main)' }}>{(sample.previous_stage || 'DRAFT').replace(/_/g, ' ')}</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Status Header Banner */}
              <div 
                style={{
                  padding: 16,
                  borderRadius: 'var(--radius-lg)',
                  background: 'var(--bg-surface)',
                  border: `1px solid ${currentStageConfig.color}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                    Stage Produksi Saat Ini:
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: currentStageConfig.color }}>
                    {currentStageConfig.label}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>Target Submit MD:</div>
                    <div style={{ fontWeight: 800, color: 'var(--text-main)' }}>{sample.target_submit_due_date}</div>
                  </div>
                  <span className={`pcd-risk-tag ${sample.pcd_risk_status}`} style={{ padding: '6px 12px', background: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-md)' }}>
                    {sample.pcd_risk_status.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              {/* Buyer Information Card */}
              <div 
                style={{
                  background: 'rgba(30, 41, 59, 0.45)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '14px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.85rem', color: 'var(--primary)' }}>
                    <Building2 size={16} /> Informasi Buyer & Brand
                  </div>
                  <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '4px', background: 'rgba(14, 165, 233, 0.15)', color: 'var(--primary)', fontWeight: 600 }}>
                    {selectedBuyerInfo?.brand_code || sample.buyer_name}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, fontSize: '0.82rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem', display: 'block' }}>Nama Buyer / Brand:</span>
                    <strong style={{ color: 'var(--text-main)' }}>{sample.buyer_name}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem', display: 'block' }}>Brand Code:</span>
                    <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>{selectedBuyerInfo?.brand_code || '-'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem', display: 'block' }}>Negara / Region:</span>
                    <strong>{selectedBuyerInfo?.country || '-'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem', display: 'block' }}>Contact Person / Merchandiser:</span>
                    <strong>{selectedBuyerInfo?.contact_person || '-'}</strong>
                  </div>
                </div>
              </div>

              {/* Garment Attributes Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Item / Product:</div>
                  <div style={{ fontWeight: 800, color: 'var(--primary)' }}>{sample.product_item || 'PANT'}</div>
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Warna:</div>
                  <div style={{ fontWeight: 700 }}>{sample.color}</div>
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Size / Ukuran:</div>
                  <div style={{ fontWeight: 700 }}>{sample.size}</div>
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Jumlah Order:</div>
                  <div style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{sample.qty} Pcs</div>
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Status / Jenis Sample:</div>
                  <div style={{ fontWeight: 700 }}>
                    {(sample.sample_type || sample.status_sample || sample.status || 'DRAFT').replace(/_/g, ' ')}
                  </div>
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>X-FTY Date:</div>
                  <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{sample.x_fty_date || '-'}</div>
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>PCD Date:</div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{sample.pcd_date || '-'}</div>
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Season:</div>
                  <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{sample.season || '-'}</div>
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Program Khusus:</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                    <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: 4, background: sample.has_print_embro || sample.print_embro ? 'rgba(192, 132, 252, 0.2)' : 'rgba(255,255,255,0.05)', color: sample.has_print_embro || sample.print_embro ? '#c084fc' : 'var(--text-dim)' }}>
                      Print/Embro: {sample.has_print_embro || sample.print_embro ? 'YES' : 'NO'}
                    </span>
                    <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: 4, background: sample.has_washing || sample.washing ? 'rgba(34, 211, 238, 0.2)' : 'rgba(255,255,255,0.05)', color: sample.has_washing || sample.washing ? '#22d3ee' : 'var(--text-dim)' }}>
                      Wash: {sample.has_washing || sample.washing ? 'YES' : 'NO'}
                    </span>
                    <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: 4, background: sample.has_bounding || sample.bounding ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255,255,255,0.05)', color: sample.has_bounding || sample.bounding ? '#f59e0b' : 'var(--text-dim)' }}>
                      Bounding: {sample.has_bounding || sample.bounding ? 'YES' : 'NO'}
                    </span>
                  </div>
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Received SR Date:</div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{sample.received_sr_date || sample.received_sr || '-'}</div>
                </div>

                <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Created By:</div>
                  <div style={{ fontWeight: 700, color: sample.created_by === 'upload' ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                    {sample.created_by || 'system'}
                  </div>
                </div>
              </div>

              {/* Material Readiness Detailed Card */}
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileCheck size={16} color="var(--primary)" /> Kesiapan Material (Material Gate)
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, fontSize: '0.8rem' }}>
                  <div>Pola: <strong>{sample.date_actual_pattern_ready ? `✓ ${formatDisplayDate(sample.date_actual_pattern_ready)}` : (sample.is_pattern_received ? '✓ Diterima' : '✗ Belum')}</strong></div>
                  <div>Marker CAD: <strong>{sample.date_actual_cutting ? `✓ ${formatDisplayDate(sample.date_actual_cutting)}` : (sample.is_marker_received ? '✓ Diterima' : '✗ Belum')}</strong></div>
                  <div>Kain (Fabric): <strong>{sample.date_fabric_received ? `✓ ${formatDisplayDate(sample.date_fabric_received)}` : (sample.is_fabric_received ? '✓ Diterima' : '✗ Belum')}</strong></div>
                  <div>Trims: <strong>{sample.date_trims_received ? `✓ ${formatDisplayDate(sample.date_trims_received)}` : (sample.trim_status === 'RECEIVED' ? '✓ Diterima' : '✗ Belum')}</strong></div>
                </div>
                {sample.trim_notes && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 8 }}>
                    Catatan: {sample.trim_notes}
                  </div>
                )}
              </div>

              {/* Production Timestamps Timeline */}
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={16} color="var(--accent-emerald)" /> Timestamp Produksi Nyata (Sample Order Details)
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10, fontSize: '0.78rem' }}>
                  <div>Pola Ready: <strong style={{ color: sample.date_actual_pattern_ready ? '#10b981' : 'inherit' }}>{sample.date_actual_pattern_ready ? `✓ ${formatDisplayDate(sample.date_actual_pattern_ready)}` : (sample.plan_pattern_ready ? `Plan: ${formatDisplayDate(sample.plan_pattern_ready)}` : '-')}</strong></div>
                  <div>Cutting: <strong style={{ color: (sample.date_actual_cutting || sample.actual_cutting) ? '#10b981' : 'inherit' }}>{sample.date_actual_cutting || sample.actual_cutting ? `✓ ${formatDisplayDate(sample.date_actual_cutting || sample.actual_cutting)}` : (sample.plan_cutting ? `Plan: ${formatDisplayDate(sample.plan_cutting)}` : '-')}</strong></div>
                  {(sample.print_embro || sample.has_print_embro || sample.date_embro_print_send) && (
                    <>
                      <div>Kirim Print/Embro: <strong style={{ color: (sample.date_embro_print_send || sample.actual_send_print_embro) ? '#10b981' : 'inherit' }}>{sample.date_embro_print_send || sample.actual_send_print_embro ? `✓ ${formatDisplayDate(sample.date_embro_print_send || sample.actual_send_print_embro)}` : '-'}</strong></div>
                      <div>Terima Print/Embro: <strong style={{ color: (sample.date_embro_print_received || sample.actual_receive_print_embro) ? '#10b981' : 'inherit' }}>{sample.date_embro_print_received || sample.actual_receive_print_embro ? `✓ ${formatDisplayDate(sample.date_embro_print_received || sample.actual_receive_print_embro)}` : '-'}</strong></div>
                    </>
                  )}
                  <div>Mulai Jahit: <strong style={{ color: sample.actual_sewing_start ? '#10b981' : 'inherit' }}>{sample.actual_sewing_start ? `✓ ${formatDisplayDate(sample.actual_sewing_start)}` : (sample.plan_sewing_start ? `Plan: ${formatDisplayDate(sample.plan_sewing_start)}` : '-')}</strong></div>
                  <div>Selesai Jahit: <strong style={{ color: sample.actual_sewing_finish ? '#10b981' : 'inherit' }}>{sample.actual_sewing_finish ? `✓ ${formatDisplayDate(sample.actual_sewing_finish)}` : (sample.plan_sewing_finish ? `Plan: ${formatDisplayDate(sample.plan_sewing_finish)}` : '-')}</strong></div>
                  {(sample.washing || sample.has_washing || sample.date_washing_send) && (
                    <>
                      <div>Kirim Washing: <strong style={{ color: (sample.date_washing_send || sample.actual_send_washing) ? '#10b981' : 'inherit' }}>{sample.date_washing_send || sample.actual_send_washing ? `✓ ${formatDisplayDate(sample.date_washing_send || sample.actual_send_washing)}` : (sample.plan_washing_send ? `Plan: ${formatDisplayDate(sample.plan_washing_send)}` : '-')}</strong></div>
                      <div>Terima Washing: <strong style={{ color: (sample.date_washing_received || sample.actual_receive_washing) ? '#10b981' : 'inherit' }}>{sample.date_washing_received || sample.actual_receive_washing ? `✓ ${formatDisplayDate(sample.date_washing_received || sample.actual_receive_washing)}` : (sample.plan_washing_receive ? `Plan: ${formatDisplayDate(sample.plan_washing_receive)}` : '-')}</strong></div>
                    </>
                  )}
                  {(sample.bounding || sample.has_bounding || sample.date_bounding_send) && (
                    <>
                      <div>Kirim Bounding: <strong style={{ color: sample.date_bounding_send ? '#10b981' : 'inherit' }}>{sample.date_bounding_send ? `✓ ${formatDisplayDate(sample.date_bounding_send)}` : '-'}</strong></div>
                      <div>Terima Bounding: <strong style={{ color: sample.date_bounding_received ? '#10b981' : 'inherit' }}>{sample.date_bounding_received ? `✓ ${formatDisplayDate(sample.date_bounding_received)}` : '-'}</strong></div>
                    </>
                  )}
                  <div>QC Selesai: <strong style={{ color: (sample.actual_qc_completed || sample.actual_qc_date) ? '#10b981' : 'inherit' }}>{sample.actual_qc_completed || sample.actual_qc_date ? `✓ ${formatDisplayDate(sample.actual_qc_completed || sample.actual_qc_date)}` : '-'}</strong></div>
                  <div>Actual Submit: <strong style={{ color: (sample.actual_submit || sample.actual_sample_submit) ? '#10b981' : 'inherit' }}>{sample.actual_submit || sample.actual_sample_submit ? `✓ ${formatDisplayDate(sample.actual_submit || sample.actual_sample_submit)}` : '-'}</strong></div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: TRACKING AKTUAL (PLAN VS ACTUAL & BACKDATE/REVISION) */}
          {activeTab === 'ACTUALS' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Header Info & Action Banner */}
              <div 
                style={{
                  padding: 16,
                  borderRadius: 'var(--radius-lg)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CalendarCheck size={18} color="var(--accent-amber)" />
                    <span style={{ fontWeight: 800, fontSize: '1rem' }}>Pusat Entri & Revisi Tanggal Aktual</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    Catat tanggal aktual setiap proses. Bebas memilih tanggal mundur (backdate), revisi kapan saja, atau sinkron dari scan barcode.
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                    onClick={() => {
                      onClose();
                      onOpenScanner(sample);
                    }}
                    title="Buka Stasiun Scan Barcode untuk sample ini"
                  >
                    <QrCode size={14} /> Scan Barcode
                  </button>

                  <button
                    type="button"
                    className="btn-primary"
                    style={{ 
                      padding: '7px 16px', 
                      fontSize: '0.82rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: saveSuccess ? 'var(--accent-emerald)' : undefined,
                      borderColor: saveSuccess ? 'var(--accent-emerald)' : undefined
                    }}
                    onClick={handleSaveActuals}
                    disabled={isSaving}
                  >
                    {isSaving ? (
                      'Menyimpan...'
                    ) : saveSuccess ? (
                      <>
                        <Check size={15} /> Tersimpan ke Database!
                      </>
                    ) : (
                      <>
                        <Save size={15} /> Simpan Perubahan Aktual
                      </>
                    )}
                  </button>
                </div>
              </div>

              {saveSuccess && (
                <div style={{
                  padding: '10px 16px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid rgba(16, 185, 129, 0.4)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--accent-emerald)',
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}>
                  <CheckCircle2 size={16} />
                  <span>Seluruh tanggal aktual berhasil disimpan dan disinkronkan ke database (tabel <code>sample_order_details</code>).</span>
                </div>
              )}

              {/* Milestones Group List */}
              {(() => {
                const computedSchedule = sample ? calculateSampleSchedule(sample) : null;
                const milestonesList = [
                  {
                    group: '1. Kesiapan Bahan & Pola (Material Gate)',
                    items: [
                      { key: 'date_fabric_received', label: 'Kain (Fabric) Diterima', planDate: sample.plan_pattern_ready || computedSchedule?.patternDate || sample.received_sr_date, tip: 'Tanggal fisik kain masuk Sample Room' },
                      { key: 'date_trims_received', label: 'Trims / Aksesoris Diterima', planDate: sample.plan_pattern_ready || computedSchedule?.patternDate || sample.received_sr_date, tip: 'Kancing, zipper, label, benang dll' },
                      { key: 'date_actual_pattern_ready', label: 'Pola (Pattern CAD) Ready', planDate: sample.plan_pattern_ready || computedSchedule?.patternDate, tip: 'Pola selesai dibuat dan siap potong' }
                    ]
                  },
                  {
                    group: '2. Pemotongan (Cutting)',
                    items: [
                      { key: 'date_actual_cutting', label: 'Cutting Selesai', planDate: sample.plan_cutting || computedSchedule?.cuttingDate, tip: 'Kain selesai dipotong dan dibundle' }
                    ]
                  },
                  {
                    group: '3. Proses Luar (Outsource / Print & Embro)',
                    items: [
                      { key: 'date_embro_print_send', label: 'Kirim Print / Embro', planDate: null, tip: 'Komponen dikirim ke vendor print/bordir' },
                      { key: 'date_embro_print_received', label: 'Terima Print / Embro', planDate: null, tip: 'Komponen kembali dari vendor print/bordir' }
                    ]
                  },
                  {
                    group: '4. Penjahitan (Sewing Room)',
                    items: [
                      { key: 'actual_sewing_start', label: 'Mulai Jahit (Sewing Start)', planDate: sample.plan_sewing_start || computedSchedule?.sewingStartDate, tip: 'Operator mulai merakit garmen' },
                      { key: 'actual_sewing_finish', label: 'Selesai Jahit (Sewing Finish)', planDate: sample.plan_sewing_finish || computedSchedule?.sewingFinishDate, tip: 'Pakaian selesai dirakit' }
                    ]
                  },
                  {
                    group: '5. Pencucian & Bounding (Washing / Bounding)',
                    items: [
                      { key: 'date_washing_send', label: 'Kirim Washing', planDate: sample.plan_washing_send || computedSchedule?.washingSendDate, tip: 'Sample dikirim ke laundry/washing' },
                      { key: 'date_washing_received', label: 'Terima Washing', planDate: sample.plan_washing_receive || computedSchedule?.washingReceiveDate, tip: 'Sample kembali dari laundry' },
                      { key: 'date_bounding_send', label: 'Kirim Bounding', planDate: null, tip: 'Sample dikirim ke proses bounding' },
                      { key: 'date_bounding_received', label: 'Terima Bounding', planDate: null, tip: 'Sample kembali dari bounding' }
                    ]
                  },
                  {
                    group: '6. Quality Control & Pengiriman ke Buyer',
                    items: [
                      { key: 'actual_qc_completed', label: 'Inspeksi QC Selesai', planDate: sample.plan_delivery_date || computedSchedule?.deliveryDate || sample.target_submit_due_date, tip: 'Pemeriksaan kualitas & pengukuran selesai' },
                      { key: 'actual_submit', label: 'Actual Kirim / Submit ke Buyer', planDate: sample.target_submit_due_date || sample.pcd_date || computedSchedule?.deliveryDate, tip: 'Sample resmi dikirim ke Buyer (Submit Date)' }
                    ]
                  }
                ];

                return milestonesList.map((category, catIdx) => (
                  <div 
                    key={catIdx}
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-lg)',
                      overflow: 'hidden'
                    }}
                  >
                    <div style={{
                      padding: '10px 16px',
                      background: 'rgba(255,255,255,0.02)',
                      borderBottom: '1px solid var(--border-subtle)',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: 'var(--primary)'
                    }}>
                      {category.group}
                    </div>

                    <div style={{ padding: '8px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {category.items.map(item => {
                        const curVal = actualsForm[item.key] || '';
                        const variance = calculateVariance(item.planDate, curVal);

                        return (
                          <div 
                            key={item.key}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'minmax(180px, 1.3fr) minmax(110px, 0.9fr) minmax(190px, 1.4fr) minmax(130px, 1fr)',
                              alignItems: 'center',
                              gap: 12,
                              padding: '8px 0',
                              borderBottom: '1px solid rgba(255,255,255,0.03)'
                            }}
                          >
                            {/* Milestone Label */}
                            <div>
                              <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{item.label}</div>
                              <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)' }}>{item.tip}</div>
                            </div>

                            {/* Target Plan Date */}
                            <div style={{ fontSize: '0.78rem' }}>
                              <span style={{ color: 'var(--text-dim)', fontSize: '0.7rem', display: 'block' }}>Target (Plan):</span>
                              <strong style={{ color: item.planDate ? 'var(--text-main)' : 'var(--text-dim)' }}>
                                {item.planDate || '-'}
                              </strong>
                            </div>

                            {/* Actual Date Input & Quick Actions */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <input 
                                type="date"
                                className="form-input"
                                value={curVal}
                                onChange={e => handleActualFieldChange(item.key, e.target.value)}
                                style={{
                                  fontSize: '0.78rem',
                                  padding: '4px 8px',
                                  fontFamily: 'var(--font-mono)',
                                  width: '100%',
                                  borderColor: curVal ? 'rgba(56, 189, 248, 0.4)' : undefined,
                                  background: curVal ? 'rgba(56, 189, 248, 0.05)' : undefined
                                }}
                                title="Pilih tanggal aktual (bisa tanggal hari ini atau backdate tanggal lalu)"
                              />

                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ fontSize: '0.68rem', padding: '4px 8px', whiteSpace: 'nowrap' }}
                                onClick={() => handleActualFieldChange(item.key, todayStr)}
                                title="Set ke tanggal hari ini"
                              >
                                Hari Ini
                              </button>

                              {curVal && (
                                <button
                                  type="button"
                                  className="btn-icon"
                                  style={{ width: 24, height: 24, flexShrink: 0, color: '#f87171' }}
                                  onClick={() => handleActualFieldChange(item.key, '')}
                                  title="Kosongkan tanggal aktual"
                                >
                                  <X size={12} />
                                </button>
                              )}
                            </div>

                            {/* Status Deviasi (Variance) */}
                            <div>
                              {variance ? (
                                <span 
                                  style={{ 
                                    padding: '3px 8px', 
                                    borderRadius: 'var(--radius-sm)', 
                                    fontSize: '0.72rem', 
                                    fontWeight: 700, 
                                    color: variance.color, 
                                    background: variance.bg,
                                    display: 'inline-block'
                                  }}
                                >
                                  {variance.label}
                                </span>
                              ) : curVal ? (
                                <span 
                                  style={{ 
                                    padding: '3px 8px', 
                                    borderRadius: 'var(--radius-sm)', 
                                    fontSize: '0.72rem', 
                                    fontWeight: 700, 
                                    color: 'var(--accent-emerald)', 
                                    background: 'rgba(16, 185, 129, 0.12)',
                                    display: 'inline-block'
                                  }}
                                >
                                  ✓ Selesai
                                </span>
                              ) : (
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                                  Belum Diisi
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ));
              })()}

              {/* Bottom Sticky Action Footer */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 12,
                borderTop: '1px solid var(--border-subtle)',
                marginTop: 8
              }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                  Perubahan akan disimpan langsung ke database.
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ 
                    padding: '8px 20px', 
                    fontSize: '0.85rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    background: saveSuccess ? 'var(--accent-emerald)' : undefined
                  }}
                  onClick={handleSaveActuals}
                  disabled={isSaving}
                >
                  {isSaving ? 'Menyimpan...' : saveSuccess ? '✓ Perubahan Berhasil Disimpan!' : (
                    <>
                      <Save size={16} /> Simpan Semua Perubahan Aktual
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: PRINT THERMAL TAG PREVIEW */}
          {activeTab === 'PRINT_TAG' && (
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                Label ini dapat dicetak dengan printer barcode thermal atau ditembak langsung dari layar menggunakan kamera HP atau Barcode Scanner Gun.
              </p>

              {/* Realistic Industrial Thermal Garment Tag */}
              <div className="thermal-tag-preview">
                <div className="thermal-tag-header">
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.1em' }}>SAMPLE ROOM BUNDLE TAG</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 900 }}>{sample.buyer_name}</div>
                </div>

                <div style={{ textAlign: 'left', fontSize: '0.8rem', lineHeight: 1.5, borderBottom: '1px solid #000', paddingBottom: 8 }}>
                  <div><strong>Style:</strong> {sample.style}</div>
                  <div><strong>Item / Model:</strong> {sample.product_item || 'PANT'} • {sample.model}</div>
                  <div><strong>Color / Size:</strong> {sample.color} / <strong>{sample.size}</strong></div>
                  <div><strong>Type / Qty:</strong> {sample.sample_type} (<strong>{sample.qty} Pcs</strong>)</div>
                  <div><strong>PCD Cut Date:</strong> {sample.pcd_date}</div>
                  <div><strong>Submit Due:</strong> {sample.target_submit_due_date}</div>
                </div>

                {/* 1D Barcode Graphic */}
                <div className="thermal-barcode-art">
                  <div className="barcode-stripes">
                    ||| | |||| | || ||| || |||| | |||
                  </div>
                  <div className="barcode-text-code">{sample.sample_id}</div>
                </div>

                {/* 2D QR Code Representation */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 8 }}>
                  <div style={{ width: 80, height: 80, border: '2px solid #000', padding: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <QrCode size={64} color="#000" />
                  </div>
                  <div style={{ textAlign: 'left', fontSize: '0.7rem', lineHeight: 1.3 }}>
                    <div><strong>SCAN VIA KAMERA HP</strong></div>
                    <div>Stage: {sample.status}</div>
                    <div>Priority: P{sample.md_priority_level}</div>
                    <div style={{ marginTop: 4, color: '#555' }}>SRMS Realtime Sync</div>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 20 }}>
                <button className="btn-primary" onClick={handlePrint}>
                  <Printer size={16} /> Cetak Label Thermal Tag
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: AUDIT SCAN LOGS */}
          {activeTab === 'SCAN_LOGS' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Riwayat pemindaian barcode / QR, serta catatan penundaan (hold) dan pembatalan (cancel) buyer:
              </div>

              {sampleScanLogs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 30, color: 'var(--text-dim)', fontSize: '0.85rem' }}>
                  Belum ada log scan tercatat untuk sample ini. Silakan lakukan pemindaian di Stasiun Scan.
                </div>
              ) : (
                sampleScanLogs.map(log => {
                  const isHoldLog = log.stage === 'ON_HOLD' || (log.notes && log.notes.includes('[HOLD'));
                  const isCancelLog = log.stage === 'CANCELLED' || (log.notes && log.notes.includes('[CANCEL'));
                  const isResumeLog = log.notes && log.notes.includes('[RESUME');

                  return (
                    <div 
                      key={log.scan_id} 
                      className="scan-log-row"
                      style={{
                        borderLeft: isHoldLog 
                          ? '3px solid #f59e0b' 
                          : isCancelLog 
                          ? '3px solid #ef4444' 
                          : isResumeLog 
                          ? '3px solid #10b981' 
                          : undefined,
                        background: isHoldLog 
                          ? 'rgba(245, 158, 11, 0.06)' 
                          : isCancelLog 
                          ? 'rgba(239, 68, 68, 0.06)' 
                          : isResumeLog 
                          ? 'rgba(16, 185, 129, 0.06)' 
                          : undefined
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="sample-id-tag" style={{ fontSize: '0.7rem' }}>{log.scan_id}</span>
                          {isHoldLog ? (
                            <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 4, background: '#f59e0b', color: '#000', fontWeight: 800 }}>
                              ⏸️ HOLD BUYER
                            </span>
                          ) : isCancelLog ? (
                            <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 4, background: '#ef4444', color: '#fff', fontWeight: 800 }}>
                              🛑 CANCEL BUYER
                            </span>
                          ) : isResumeLog ? (
                            <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 4, background: '#10b981', color: '#fff', fontWeight: 800 }}>
                              ▶️ RESUME / UNHOLD
                            </span>
                          ) : (
                            <strong style={{ color: 'var(--primary)' }}>Stage: {log.stage}</strong>
                          )}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-main)', marginTop: 4, fontWeight: (isHoldLog || isCancelLog || isResumeLog) ? 600 : 400 }}>
                          {log.notes || 'Scan hand-off terverifikasi'}
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                        <div>{new Date(log.scanned_at).toLocaleDateString('id-ID')}</div>
                        <div>{new Date(log.scanned_at).toLocaleTimeString('id-ID')}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* POPUP MODAL: HOLD BUYER */}
      {showHoldDialog && (
        <div className="modal-overlay" style={{ zIndex: 10000 }} onClick={() => setShowHoldDialog(false)}>
          <div 
            className="scanner-modal-content" 
            style={{ maxWidth: 480, padding: 24, borderRadius: 'var(--radius-lg)', background: 'var(--bg-surface)', border: '1px solid #f59e0b' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#f59e0b', marginBottom: 12 }}>
              <PauseCircle size={24} />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Hold Sample Order (Buyer)</h3>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16 }}>
              Sample order <strong>{sample.sample_id} ({sample.style})</strong> akan ditunda sementara dari alur produksi. Riwayat pengerjaan terakhir di tahapan <strong>{(sample.status || sample.status_sample || 'DRAFT').replace(/_/g, ' ')}</strong> akan disimpan.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  Alasan Hold dari Buyer: *
                </label>
                <textarea 
                  className="form-control"
                  rows={3}
                  placeholder="Contoh: Buyer meminta revisi pola lingkar pinggang / menunggu approval lab dip warna..."
                  value={holdReason}
                  onChange={e => setHoldReason(e.target.value)}
                  autoFocus
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  Tanggal Efektif Hold:
                </label>
                <input 
                  type="date"
                  className="form-control"
                  value={holdDate}
                  onChange={e => setHoldDate(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button 
                type="button" 
                className="btn-secondary" 
                onClick={() => setShowHoldDialog(false)}
                disabled={actionLoading}
              >
                Batal
              </button>
              <button 
                type="button" 
                className="btn-primary" 
                style={{ background: '#f59e0b', borderColor: '#f59e0b', color: '#000', fontWeight: 800 }}
                onClick={handleConfirmHold}
                disabled={actionLoading}
              >
                {actionLoading ? 'Menyimpan...' : 'Konfirmasi Hold Buyer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPUP MODAL: RESUME / UNHOLD BUYER */}
      {showResumeDialog && (
        <div className="modal-overlay" style={{ zIndex: 10000 }} onClick={() => setShowResumeDialog(false)}>
          <div 
            className="scanner-modal-content" 
            style={{ maxWidth: 480, padding: 24, borderRadius: 'var(--radius-lg)', background: 'var(--bg-surface)', border: '1px solid #10b981' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#10b981', marginBottom: 12 }}>
              <Play size={24} />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Lanjutkan Sample Order (Resume)</h3>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16 }}>
              Sample order <strong>{sample.sample_id} ({sample.style})</strong> akan diaktifkan kembali ke tahapan sebelum di-hold: <strong style={{ color: 'var(--primary)' }}>{(sample.previous_stage || 'DRAFT').replace(/_/g, ' ')}</strong>.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  Catatan Tambahan (Opsional):
                </label>
                <textarea 
                  className="form-control"
                  rows={2}
                  placeholder="Contoh: Approval revisi dari buyer telah diterima, sample siap dilanjutkan..."
                  value={resumeNotes}
                  onChange={e => setResumeNotes(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  Tanggal Efektif Lanjut (Resume):
                </label>
                <input 
                  type="date"
                  className="form-control"
                  value={resumeDate}
                  onChange={e => setResumeDate(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button 
                type="button" 
                className="btn-secondary" 
                onClick={() => setShowResumeDialog(false)}
                disabled={actionLoading}
              >
                Batal
              </button>
              <button 
                type="button" 
                className="btn-primary" 
                style={{ background: '#10b981', borderColor: '#10b981', color: '#fff', fontWeight: 800 }}
                onClick={handleConfirmResume}
                disabled={actionLoading}
              >
                {actionLoading ? 'Menyimpan...' : 'Konfirmasi Aktifkan Kembali'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPUP MODAL: CANCEL BUYER */}
      {showCancelDialog && (
        <div className="modal-overlay" style={{ zIndex: 10000 }} onClick={() => setShowCancelDialog(false)}>
          <div 
            className="scanner-modal-content" 
            style={{ maxWidth: 480, padding: 24, borderRadius: 'var(--radius-lg)', background: 'var(--bg-surface)', border: '1px solid #ef4444' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#ef4444', marginBottom: 12 }}>
              <Ban size={24} />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Batalkan Sample Order (Cancel Buyer)</h3>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16 }}>
              Sample order <strong>{sample.sample_id} ({sample.style})</strong> akan ditandai <strong style={{ color: '#ef4444' }}>CANCELLED</strong> dan dibebaskan dari perencanaan operator. Riwayat pembatalan akan disimpan di buku audit.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  Alasan Pembatalan (Cancel) dari Buyer: *
                </label>
                <textarea 
                  className="form-control"
                  rows={3}
                  placeholder="Contoh: Buyer membatalkan program / style didrop dari season ini..."
                  value={cancelReason}
                  onChange={e => setCancelReason(e.target.value)}
                  autoFocus
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  Tanggal Efektif Pembatalan:
                </label>
                <input 
                  type="date"
                  className="form-control"
                  value={cancelDate}
                  onChange={e => setCancelDate(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button 
                type="button" 
                className="btn-secondary" 
                onClick={() => setShowCancelDialog(false)}
                disabled={actionLoading}
              >
                Tutup
              </button>
              <button 
                type="button" 
                className="btn-primary" 
                style={{ background: '#ef4444', borderColor: '#ef4444', color: '#fff', fontWeight: 800 }}
                onClick={handleConfirmCancel}
                disabled={actionLoading}
              >
                {actionLoading ? 'Menyimpan...' : 'Konfirmasi Batalkan Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
