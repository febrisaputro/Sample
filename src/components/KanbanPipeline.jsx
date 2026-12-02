import React from 'react';
import { 
  STAGES_CONFIG 
} from '../data/mockData';
import { 
  Clock, 
  User, 
  AlertTriangle, 
  CheckCircle, 
  Layers, 
  ChevronRight, 
  QrCode,
  Tag,
  Scissors
} from 'lucide-react';

const formatCardDate = (d) => {
  if (!d) return '';
  const dateStr = typeof d === 'string' ? d.slice(0, 10) : new Date(d).toISOString().slice(0, 10);
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}`;
  }
  return dateStr;
};

export default function KanbanPipeline({ 
  sampleOrders, 
  onSelectSample, 
  onOpenScannerForSample 
}) {
  const [showCancelled, setShowCancelled] = React.useState(false);

  const onHoldCount = sampleOrders.filter(s => (s.status || s.status_sample) === 'ON_HOLD').length;
  const cancelledCount = sampleOrders.filter(s => (s.status || s.status_sample) === 'CANCELLED').length;

  return (
    <div>
      {/* Sub Header / Filter Bar for On Hold & Cancelled Orders */}
      {(onHoldCount > 0 || cancelledCount > 0) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', marginBottom: 12, background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.8rem' }}>
            {onHoldCount > 0 && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#f59e0b', fontWeight: 700 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b' }} />
                {onHoldCount} Sample sedang di-HOLD Buyer
              </span>
            )}
            {cancelledCount > 0 && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#ef4444', fontWeight: 600 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }} />
                {cancelledCount} Sample DIBATALKAN (Cancelled)
              </span>
            )}
          </div>

          {cancelledCount > 0 && (
            <button
              type="button"
              onClick={() => setShowCancelled(prev => !prev)}
              style={{
                background: showCancelled ? 'rgba(239, 68, 68, 0.15)' : 'var(--bg-input)',
                border: `1px solid ${showCancelled ? '#ef4444' : 'var(--border-subtle)'}`,
                color: showCancelled ? '#ef4444' : 'var(--text-muted)',
                borderRadius: 'var(--radius-sm)',
                padding: '4px 10px',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {showCancelled ? 'Sembunyikan Sample Dibatalkan' : `Tampilkan Sample Dibatalkan (${cancelledCount})`}
            </button>
          )}
        </div>
      )}

      <div className="kanban-board-container">
        {STAGES_CONFIG.map(stage => {
          const stageSamples = sampleOrders.filter(sample => {
            const s = (sample.status || sample.status_sample || 'DRAFT').toUpperCase();
            if (s === 'CANCELLED') {
              if (!showCancelled) return false;
              const prev = (sample.previous_stage || 'DRAFT').toUpperCase();
              return prev === stage.id;
            }
            if (s === 'ON_HOLD') {
              const prev = (sample.previous_stage || 'DRAFT').toUpperCase();
              return prev === stage.id;
            }
            if (s === stage.id) return true;
            // Custom statuses from Excel start at DRAFT
            if (stage.id === 'DRAFT') {
              const isStandardStage = ['CUTTING', 'PRINT_EMBRO', 'SEWING', 'WASHING', 'QC', 'COMPLETED', 'ON_HOLD', 'CANCELLED'].includes(s);
              return !isStandardStage;
            }
            return false;
          });

        return (
          <div key={stage.id} className="kanban-col">
            {/* Column Header */}
            <div className="kanban-col-header">
              <div className="kanban-col-title" style={{ color: stage.color }}>
                <span 
                  style={{ 
                    width: 8, 
                    height: 8, 
                    borderRadius: '50%', 
                    background: stage.color,
                    boxShadow: `0 0 8px ${stage.color}` 
                  }} 
                />
                {stage.label}
              </div>
              <span className="kanban-badge">{stageSamples.length}</span>
            </div>

            {/* Column Cards */}
            <div className="kanban-cards-list">
              {stageSamples.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                  Tidak ada sample di stage ini
                </div>
              ) : (
                stageSamples.map(sample => {
                  const isFabricOk = sample.is_fabric_received;
                  const isTrimsOk = sample.trim_status === 'RECEIVED';
                  const isPatternOk = sample.is_pattern_received;
                  const isMarkerOk = sample.is_marker_received;
                  const isHold = (sample.status || sample.status_sample) === 'ON_HOLD';
                  const isCancelled = (sample.status || sample.status_sample) === 'CANCELLED';

                  return (
                    <div 
                      key={sample.sample_id} 
                      className="sample-card"
                      style={{
                        border: isHold 
                          ? '1.5px dashed #f59e0b' 
                          : isCancelled 
                          ? '1.5px dashed #ef4444' 
                          : undefined,
                        background: isHold 
                          ? 'rgba(245, 158, 11, 0.04)' 
                          : isCancelled 
                          ? 'rgba(239, 68, 68, 0.04)' 
                          : undefined,
                        opacity: isCancelled ? 0.75 : 1
                      }}
                      onClick={() => onSelectSample(sample)}
                    >
                      {/* Card Header */}
                      <div className="sample-card-header">
                        <span className="sample-id-tag">{sample.sample_id}</span>
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                          {isHold && (
                            <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: 'var(--radius-sm)', background: 'rgba(245, 158, 11, 0.25)', color: '#f59e0b', fontWeight: 800 }}>
                              ⏸️ HOLD
                            </span>
                          )}
                          {isCancelled && (
                            <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: 'var(--radius-sm)', background: 'rgba(239, 68, 68, 0.25)', color: '#ef4444', fontWeight: 800 }}>
                              🛑 CANCEL
                            </span>
                          )}
                          <span className={`priority-chip p${sample.md_priority_level}`}>
                            P{sample.md_priority_level}
                          </span>
                          <span 
                            style={{ 
                              fontSize: '0.65rem', 
                              padding: '2px 6px', 
                              borderRadius: 'var(--radius-sm)', 
                              background: 'rgba(56, 189, 248, 0.12)', 
                              color: '#38bdf8',
                              fontWeight: 600
                            }}
                          >
                            {(sample.sample_type || sample.status_sample || sample.status || 'DRAFT').replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>

                      {/* Hold / Cancel Note Preview on Card */}
                      {isHold && (
                        <div style={{ fontSize: '0.68rem', color: '#f59e0b', padding: '2px 6px', background: 'rgba(245, 158, 11, 0.12)', borderRadius: 4, marginBottom: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          ⚠️ {sample.hold_reason || 'Di-hold Buyer'}
                        </div>
                      )}
                      {isCancelled && (
                        <div style={{ fontSize: '0.68rem', color: '#ef4444', padding: '2px 6px', background: 'rgba(239, 68, 68, 0.12)', borderRadius: 4, marginBottom: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          🛑 {sample.cancel_reason || 'Dibatalkan Buyer'}
                        </div>
                      )}

                      {/* Style & Buyer */}
                      <div>
                        <div className="sample-style-title">{sample.style}</div>
                        <div className="sample-buyer-sub">{sample.buyer_name}</div>
                      </div>

                      {/* Attributes */}
                      <div className="sample-attributes-row">
                        {sample.product_item && (
                          <span className="attr-pill" style={{ fontWeight: 800, color: 'var(--primary)' }}>
                            {sample.product_item}
                          </span>
                        )}
                        <span className="attr-pill">{sample.color}</span>
                        <span className="attr-pill">Sz: {sample.size}</span>
                        <span className="attr-pill">Qty: {sample.qty} pcs</span>
                      </div>

                      {/* Pre-Production Material Readiness Mini Bar with Actual Dates */}
                      <div className="material-readiness-bar">
                        <span className={`mat-item ${isPatternOk ? 'ready' : 'missing'}`} title={sample.date_actual_pattern_ready ? `Pola Siap: ${sample.date_actual_pattern_ready}` : 'Pola belum siap'}>
                          {isPatternOk ? '✓' : '✗'} Pola{sample.date_actual_pattern_ready ? ` (${formatCardDate(sample.date_actual_pattern_ready)})` : ''}
                        </span>
                        <span className={`mat-item ${isMarkerOk ? 'ready' : 'missing'}`} title={sample.date_actual_cutting ? `Marker/Cut: ${sample.date_actual_cutting}` : 'Marker belum siap'}>
                          {isMarkerOk ? '✓' : '✗'} Marker{sample.date_actual_cutting ? ` (${formatCardDate(sample.date_actual_cutting)})` : ''}
                        </span>
                        <span className={`mat-item ${isFabricOk ? 'ready' : 'missing'}`} title={sample.date_fabric_received ? `Kain Diterima: ${sample.date_fabric_received}` : 'Kain belum masuk'}>
                          {isFabricOk ? '✓' : '✗'} Kain{sample.date_fabric_received ? ` (${formatCardDate(sample.date_fabric_received)})` : ''}
                        </span>
                        <span className={`mat-item ${isTrimsOk ? 'ready' : 'missing'}`} title={sample.date_trims_received ? `Trims Diterima: ${sample.date_trims_received}` : 'Trims belum lengkap'}>
                          {isTrimsOk ? '✓' : '✗'} Trim{sample.date_trims_received ? ` (${formatCardDate(sample.date_trims_received)})` : ''}
                        </span>
                      </div>

                      {/* Production Actual Milestones Badges */}
                      {(sample.date_actual_cutting || sample.actual_sewing_start || sample.date_washing_received || sample.date_washing_send || sample.actual_qc_completed || sample.actual_submit) && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6, fontSize: '0.67rem' }}>
                          {sample.date_actual_cutting && (
                            <span style={{ padding: '1px 5px', borderRadius: 3, background: 'rgba(56, 189, 248, 0.12)', color: '#38bdf8', fontWeight: 600 }} title={`Cutting Selesai: ${sample.date_actual_cutting}`}>
                              ✂️ Cut {formatCardDate(sample.date_actual_cutting)}
                            </span>
                          )}
                          {sample.actual_sewing_start && (
                            <span style={{ padding: '1px 5px', borderRadius: 3, background: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b', fontWeight: 600 }} title={`Mulai Sewing: ${sample.actual_sewing_start}${sample.actual_sewing_finish ? ` • Selesai: ${sample.actual_sewing_finish}` : ''}`}>
                              🧵 Sew {formatCardDate(sample.actual_sewing_start)}{sample.actual_sewing_finish ? ` - ${formatCardDate(sample.actual_sewing_finish)}` : ''}
                            </span>
                          )}
                          {(sample.date_washing_received || sample.date_washing_send) && (
                            <span style={{ padding: '1px 5px', borderRadius: 3, background: 'rgba(168, 85, 247, 0.12)', color: '#c084fc', fontWeight: 600 }} title={`Washing: ${sample.date_washing_received || sample.date_washing_send}`}>
                              🧼 Wash {formatCardDate(sample.date_washing_received || sample.date_washing_send)}
                            </span>
                          )}
                          {sample.actual_qc_completed && (
                            <span style={{ padding: '1px 5px', borderRadius: 3, background: 'rgba(52, 211, 153, 0.12)', color: '#34d399', fontWeight: 600 }} title={`QC Selesai: ${sample.actual_qc_completed}`}>
                              🔍 QC {formatCardDate(sample.actual_qc_completed)}
                            </span>
                          )}
                          {sample.actual_submit && (
                            <span style={{ padding: '1px 5px', borderRadius: 3, background: 'rgba(16, 185, 129, 0.22)', color: '#10b981', fontWeight: 800, border: '1px solid rgba(16, 185, 129, 0.4)' }} title={`Actual Submit ke Buyer: ${sample.actual_submit}`}>
                              📦 Kirim {formatCardDate(sample.actual_submit)}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Operator Assignment if any */}
                      {sample.operator_assignments && sample.operator_assignments.length > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          <User size={13} color="var(--primary)" />
                          <span>{sample.operator_assignments.map(o => o.operator_name).join(', ')}</span>
                        </div>
                      )}

                      {/* Card Footer: PCD Date / Terkirim & Risk Indicator */}
                      <div className="sample-card-footer">
                        {sample.actual_submit ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.72rem', color: '#10b981', fontWeight: 800 }}>
                            <CheckCircle size={13} color="#10b981" />
                            <span>Terkirim: {formatCardDate(sample.actual_submit)}</span>
                          </div>
                        ) : (
                          <div className={`pcd-risk-tag ${sample.pcd_risk_status}`}>
                            {sample.pcd_risk_status === 'SAFE_ON_TIME' && <CheckCircle size={12} />}
                            {sample.pcd_risk_status === 'AT_RISK' && <Clock size={12} />}
                            {sample.pcd_risk_status === 'DELAYED' && <AlertTriangle size={12} />}
                            <span>Due: {sample.target_submit_due_date || sample.pcd_date}</span>
                          </div>
                        )}

                        <button 
                          className="icon-btn" 
                          style={{ width: 28, height: 28 }}
                          title="Scan atau Hand-off sample ini"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenScannerForSample(sample);
                          }}
                        >
                          <QrCode size={14} color="var(--primary)" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}
