import React from 'react';
import { 
  Package, 
  FileCheck, 
  Layers, 
  Scissors, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Truck,
  Check
} from 'lucide-react';

export default function MaterialReadinessGate({ sampleOrders, onToggleMaterial }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Informative Header */}
      <div className="pipeline-funnel-card">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Package size={20} color="var(--primary)" /> Gerbang Kesiapan Material (Pre-Production Gate)
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Pastikan 4 pilar material (Pola, Marker CAD, Kain, & Trims/Aksesoris) lengkap sebelum sample dipotong (Cutting) untuk menghindari downtime operator.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-emerald)' }}>
              <CheckCircle2 size={16} /> Sudah Sewing (Semua OK): {sampleOrders.filter(s => s.actual_sewing_start || ['SEWING', 'WASHING', 'QC', 'COMPLETED'].includes(s.status || s.status_sample)).length}
            </span>
            <span style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 6, color: '#38bdf8' }}>
              <Scissors size={16} /> Sudah Potong (Trims Belum): {sampleOrders.filter(s => (s.date_actual_cutting || s.actual_cutting || ['CUTTING', 'PRINT_EMBRO'].includes(s.status || s.status_sample)) && !s.actual_sewing_start && !['SEWING', 'WASHING', 'QC', 'COMPLETED'].includes(s.status || s.status_sample)).length}
            </span>
          </div>
        </div>
      </div>

      {/* Material Checklist Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
        {sampleOrders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-dim)', gridColumn: '1 / -1', background: 'var(--bg-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-subtle)' }}>
            Belum ada sample order yang terdaftar di Material Gate. Buat sample baru untuk mulai memantau kesiapan material pola, marker, kain, dan trims.
          </div>
        ) : sampleOrders.map(sample => {
            const isSewingDoneOrActive = Boolean(sample.actual_sewing_start || ['SEWING', 'WASHING', 'QC', 'COMPLETED'].includes(sample.status || sample.status_sample));
            const isCuttingDone = Boolean(sample.date_actual_cutting || sample.actual_cutting || ['CUTTING', 'PRINT_EMBRO'].includes(sample.status || sample.status_sample) || isSewingDoneOrActive);

            const isAllReady = sample.is_fabric_received && 
                               sample.is_marker_received && 
                               sample.is_pattern_received && 
                               sample.trim_status === 'RECEIVED';

            const statusBadgeText = isSewingDoneOrActive
              ? 'SUDAH SEWING (SEMUA OK)'
              : isCuttingDone
                ? 'SUDAH POTONG (TRIMS BELUM)'
                : isAllReady
                  ? 'SIAP CUTTING'
                  : 'MATERIAL BELUM LENGKAP';

            const statusBadgeColor = isSewingDoneOrActive
              ? 'var(--status-safe)'
              : isCuttingDone
                ? '#38bdf8'
                : isAllReady
                  ? 'var(--status-safe)'
                  : 'var(--status-warning)';

            const statusBadgeBg = isSewingDoneOrActive
              ? 'rgba(16, 185, 129, 0.15)'
              : isCuttingDone
                ? 'rgba(56, 189, 248, 0.15)'
                : isAllReady
                  ? 'rgba(16, 185, 129, 0.15)'
                  : 'rgba(245, 158, 11, 0.15)';

          return (
            <div 
              key={sample.sample_id} 
              className="kpi-card" 
              style={{ 
                flexDirection: 'column', 
                alignItems: 'stretch',
                gap: 14,
                '--kpi-color': statusBadgeColor 
              }}
            >
              {/* Card Head */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="sample-id-tag">{sample.sample_id}</span>
                    <span className={`priority-chip p${sample.md_priority_level}`}>P{sample.md_priority_level}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginTop: 4 }}>{sample.style}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Buyer: {sample.buyer_name}</div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span 
                    style={{ 
                      fontSize: '0.7rem', 
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 'var(--radius-full)',
                      background: statusBadgeBg,
                      color: statusBadgeColor
                    }}
                  >
                    {statusBadgeText}
                  </span>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: 4 }}>
                    Stage Saat Ini: {sample.status}
                  </div>
                </div>
              </div>

              {/* 4 Pillars Checkboxes */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {/* 1. Pattern */}
                <div 
                  onClick={() => onToggleMaterial(sample.sample_id, 'is_pattern_received', !sample.is_pattern_received)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    background: sample.is_pattern_received ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                    border: `1px solid ${sample.is_pattern_received ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-subtle)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem' }}>
                    <FileCheck size={14} color={sample.is_pattern_received ? 'var(--accent-emerald)' : 'var(--text-dim)'} />
                    <span>Pola CAD</span>
                  </div>
                  {sample.is_pattern_received ? <CheckCircle2 size={16} color="var(--accent-emerald)" /> : <XCircle size={16} color="var(--text-dim)" />}
                </div>

                {/* 2. Marker */}
                <div 
                  onClick={() => onToggleMaterial(sample.sample_id, 'is_marker_received', !sample.is_marker_received)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    background: sample.is_marker_received ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                    border: `1px solid ${sample.is_marker_received ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-subtle)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem' }}>
                    <Scissors size={14} color={sample.is_marker_received ? 'var(--accent-emerald)' : 'var(--text-dim)'} />
                    <span>Marker Cut</span>
                  </div>
                  {sample.is_marker_received ? <CheckCircle2 size={16} color="var(--accent-emerald)" /> : <XCircle size={16} color="var(--text-dim)" />}
                </div>

                {/* 3. Fabric Roll */}
                <div 
                  onClick={() => onToggleMaterial(sample.sample_id, 'is_fabric_received', !sample.is_fabric_received)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    background: sample.is_fabric_received ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                    border: `1px solid ${sample.is_fabric_received ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-subtle)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem' }}>
                    <Layers size={14} color={sample.is_fabric_received ? 'var(--accent-emerald)' : 'var(--text-dim)'} />
                    <span>Kain Fabric</span>
                  </div>
                  {sample.is_fabric_received ? <CheckCircle2 size={16} color="var(--accent-emerald)" /> : <XCircle size={16} color="var(--text-dim)" />}
                </div>

                {/* 4. Trims */}
                <div 
                  onClick={() => {
                    const nextStatus = sample.trim_status === 'RECEIVED' ? 'NOT_RECEIVED' : sample.trim_status === 'NOT_RECEIVED' ? 'PARTIAL' : 'RECEIVED';
                    onToggleMaterial(sample.sample_id, 'trim_status', nextStatus);
                  }}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    background: sample.trim_status === 'RECEIVED' ? 'rgba(16, 185, 129, 0.1)' : sample.trim_status === 'PARTIAL' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                    border: `1px solid ${sample.trim_status === 'RECEIVED' ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-subtle)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem' }}>
                    <Truck size={14} color={sample.trim_status === 'RECEIVED' ? 'var(--accent-emerald)' : 'var(--text-dim)'} />
                    <span>Trim: {sample.trim_status}</span>
                  </div>
                  {sample.trim_status === 'RECEIVED' ? (
                    <CheckCircle2 size={16} color="var(--accent-emerald)" />
                  ) : sample.trim_status === 'PARTIAL' ? (
                    <AlertCircle size={16} color="var(--accent-amber)" />
                  ) : (
                    <XCircle size={16} color="var(--text-dim)" />
                  )}
                </div>
              </div>

              {/* Notes */}
              {sample.trim_notes && (
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.2)', padding: '6px 10px', borderRadius: 'var(--radius-sm)' }}>
                  Catatan: {sample.trim_notes}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
