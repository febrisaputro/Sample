import React, { useState } from 'react';
import { 
  Users, 
  CheckCircle, 
  Clock, 
  Activity, 
  Scissors, 
  Award, 
  Zap,
  Plus,
  Edit2,
  Trash2,
  Sparkles,
  X,
  Check,
  AlertCircle
} from 'lucide-react';
import { OPERATOR_SPECIALTIES } from '../data/mockData';
import { isOperatorAvailable } from '../utils/workingDays';

export default function OperatorWorkforce({ 
  operators = [], 
  sampleOrders = [], 
  onToggleAvailability,
  onSaveOperator,
  onDeleteOperator,
  onSeedDefaultOperators
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOperator, setEditingOperator] = useState(null);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    operator_id: '',
    name: '',
    skill_level: 'INTERMEDIATE',
    specialties: 'PROTO, FIT/QR',
    daily_capacity_minutes: 480,
    is_available: true
  });

  const handleOpenModal = (op = null) => {
    setFormError('');
    if (op) {
      setEditingOperator(op);
      setFormData({
        operator_id: op.operator_id || '',
        name: op.name || '',
        skill_level: op.skill_level || 'INTERMEDIATE',
        specialties: Array.isArray(op.specialties) ? op.specialties.join(', ') : (op.specialties || ''),
        daily_capacity_minutes: op.daily_capacity_minutes || 480,
        is_available: isOperatorAvailable(op)
      });
    } else {
      setEditingOperator(null);
      setFormData({
        operator_id: `OP-${String(operators.length + 1).padStart(3, '0')}`,
        name: '',
        skill_level: 'INTERMEDIATE',
        specialties: 'PROTO, FIT/QR',
        daily_capacity_minutes: 480,
        is_available: true
      });
    }
    setModalOpen(true);
  };

  const handleToggleSpecialty = (spec) => {
    const current = (formData.specialties || '')
      .split(/[,;\n]+/)
      .map(s => s.trim())
      .filter(Boolean);
    let updated;
    if (current.includes(spec)) {
      updated = current.filter(s => s !== spec);
    } else {
      updated = [...current, spec];
    }
    setFormData({ ...formData, specialties: updated.join(', ') });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Nama Operator wajib diisi');
      return;
    }

    const specialtiesArr = formData.specialties
      ? formData.specialties.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
      : [];

    const payload = {
      operator_id: formData.operator_id.trim() || `OP-${Date.now().toString().slice(-4)}`,
      name: formData.name.trim(),
      skill_level: formData.skill_level,
      specialties: specialtiesArr,
      daily_capacity_minutes: Number(formData.daily_capacity_minutes) || 480,
      is_available: Boolean(formData.is_available)
    };

    if (onSaveOperator) {
      const res = await onSaveOperator(payload, editingOperator ? (editingOperator.operator_id || editingOperator.id) : null);
      if (res && res.success === false) {
        setFormError(res.error || 'Gagal menyimpan operator');
        return;
      }
    }
    setModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header Card */}
      <div className="pipeline-funnel-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Users size={22} color="var(--primary)" /> Manajemen Tenaga Ahli Sample Room (Workforce)
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Kelola detail tenaga operator jahit, spesialisasi garmen, kapasitas shift (480 menit), serta alokasi tugas aktif.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {onSeedDefaultOperators && operators.length === 0 && (
              <button 
                className="btn-secondary" 
                onClick={onSeedDefaultOperators}
                style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}
              >
                <Sparkles size={16} color="var(--primary)" /> Muat Standar Operator
              </button>
            )}

            <button 
              className="btn-primary" 
              onClick={() => handleOpenModal()}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={16} /> Tambah Operator Baru
            </button>

            <div style={{ display: 'flex', gap: 14, marginLeft: 8, paddingLeft: 12, borderLeft: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>
                ● Siap: {operators.filter(isOperatorAvailable).length}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--accent-amber)', fontWeight: 700 }}>
                ● Jahit/Cuti: {operators.filter(o => !isOperatorAvailable(o)).length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Operator Cards Grid */}
      <div className="operators-grid">
        {operators.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-dim)', gridColumn: '1 / -1', background: 'var(--bg-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-subtle)' }}>
            Belum ada data tenaga operator sample room terdaftar. Klik <strong>+ Tambah Operator Baru</strong> untuk memasukkan data.
          </div>
        ) : operators.map(op => {
            const activeSample = sampleOrders.find(s => s.sample_id === op.current_active_task);
            const isAvail = isOperatorAvailable(op);
            const capacityUsed = isAvail ? 0 : 380; // minutes used
            const capacityPercent = Math.round((capacityUsed / (op.daily_capacity_minutes || 480)) * 100);
            const specs = Array.isArray(op.specialties) ? op.specialties : [];

            return (
              <div key={op.operator_id || op.id} className="operator-card">
                <div className="operator-card-header">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="operator-name">{op.name}</span>
                      <span className={`skill-tag ${op.skill_level || 'INTERMEDIATE'}`}>{op.skill_level || 'INTERMEDIATE'}</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                      ID: {op.operator_id}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button 
                      onClick={() => onToggleAvailability && onToggleAvailability(op.operator_id)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        border: 'none',
                        cursor: 'pointer',
                        background: isAvail ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                        color: isAvail ? 'var(--status-safe)' : 'var(--status-warning)'
                      }}
                      title="Ubah ketersediaan operator"
                    >
                      {isAvail ? 'Tersedia' : 'Sedang Jahit'}
                    </button>

                    <button 
                      className="btn-icon" 
                      onClick={() => handleOpenModal(op)}
                      title="Edit Operator"
                      style={{ width: 26, height: 26 }}
                    >
                      <Edit2 size={13} color="var(--primary)" />
                    </button>

                    {onDeleteOperator && (
                      <button 
                        className="btn-icon" 
                        onClick={() => {
                          if (window.confirm(`Hapus operator "${op.name}" (${op.operator_id})?`)) {
                            onDeleteOperator(op.operator_id || op.id);
                          }
                        }}
                        title="Hapus Operator"
                        style={{ width: 26, height: 26 }}
                      >
                        <Trash2 size={13} color="#f87171" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Specialties Tags */}
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: 6 }}>
                    Spesialisasi Pengerjaan:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {specs.length === 0 ? (
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>-</span>
                    ) : specs.map((spec, idx) => (
                      <span key={idx} className="attr-pill" style={{ fontSize: '0.68rem' }}>
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Active Sample Task */}
                <div style={{ padding: '8px 12px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', fontSize: '0.75rem' }}>
                  <div style={{ color: 'var(--text-dim)', fontSize: '0.68rem', textTransform: 'uppercase' }}>Tugas Jahit Aktif:</div>
                  {activeSample ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
                      <span style={{ fontWeight: 700, color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                        {activeSample.sample_id}
                      </span>
                      <span style={{ color: 'var(--text-main)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {activeSample.style}
                      </span>
                    </div>
                  ) : (
                    <span style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>Tidak ada tugas (Idle / Standby)</span>
                  )}
                </div>

                {/* Capacity Minutes Meter */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-dim)', marginBottom: 4 }}>
                    <span>Kapasitas Shift:</span>
                    <span>{capacityUsed} / {op.daily_capacity_minutes || 480} mnt ({capacityPercent}%)</span>
                  </div>
                  <div className="capacity-progress-bar">
                    <div 
                      className={`capacity-progress-fill ${capacityPercent > 70 ? 'busy' : ''}`}
                      style={{ width: `${capacityPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
        })}
      </div>

      {/* MODAL: FORM OPERATOR */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="scanner-modal-content" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <Users size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                    {editingOperator ? 'Edit Detail Operator' : 'Tambah Operator Baru'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    Tenaga ahli jahit sample room
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formError && (
                <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {formError}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">ID Operator: *</label>
                  <input 
                    className="form-control" 
                    value={formData.operator_id} 
                    onChange={e => setFormData({ ...formData, operator_id: e.target.value.toUpperCase() })}
                    placeholder="OP-001"
                    required
                    disabled={Boolean(editingOperator)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Nama Lengkap Operator: *</label>
                  <input 
                    className="form-control" 
                    value={formData.name} 
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Nama Operator..."
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Tingkat Keahlian (Skill):</label>
                  <select 
                    className="form-select"
                    value={formData.skill_level}
                    onChange={e => setFormData({ ...formData, skill_level: e.target.value })}
                  >
                    <option value="JUNIOR">JUNIOR (Pemula / Jahit Dasar)</option>
                    <option value="INTERMEDIATE">INTERMEDIATE (Standar Produksi)</option>
                    <option value="SENIOR">SENIOR (Mahir / Presisi)</option>
                    <option value="MASTER_SAMPLE">MASTER_SAMPLE (Spesialis Sample Maker)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Kapasitas Kerja / Shift:</label>
                  <input 
                    type="number"
                    min="60"
                    max="720"
                    className="form-control" 
                    value={formData.daily_capacity_minutes} 
                    onChange={e => setFormData({ ...formData, daily_capacity_minutes: parseInt(e.target.value, 10) || 480 })}
                  />
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-dim)' }}>
                    Menit kerja shift (standar 480 mnt)
                  </span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Spesialisasi Pengerjaan Sample: *</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Pilih kategori sample yang dikuasai</span>
                </label>

                {/* Quick Toggle Pills for PROTO, LR, FIT/QR, MA, PPS, GMT, PHS, SMS */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4, marginBottom: 8 }}>
                  {OPERATOR_SPECIALTIES.map(spec => {
                    const activeList = (formData.specialties || '')
                      .split(/[,;\n]+/)
                      .map(s => s.trim());
                    const isSelected = activeList.includes(spec);
                    return (
                      <button
                        type="button"
                        key={spec}
                        onClick={() => handleToggleSpecialty(spec)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                          background: isSelected ? 'rgba(56, 189, 248, 0.2)' : 'var(--bg-input)',
                          color: isSelected ? 'var(--primary)' : 'var(--text-muted)'
                        }}
                      >
                        {isSelected ? '✓ ' : '+ '}{spec}
                      </button>
                    );
                  })}
                </div>

                <input 
                  className="form-control" 
                  value={formData.specialties} 
                  onChange={e => setFormData({ ...formData, specialties: e.target.value })}
                  placeholder="cth: PROTO, LR, FIT/QR, MA, PPS, GMT, PHS, SMS"
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  Pilihan standar: PROTO, LR, FIT/QR, MA, PPS, GMT, PHS, SMS
                </span>
              </div>

              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.85rem' }}>
                  <input 
                    type="checkbox"
                    checked={formData.is_available}
                    onChange={e => setFormData({ ...formData, is_available: e.target.checked })}
                  />
                  <span>Status Aktif & Siap Ditugaskan (Available)</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  <Check size={16} /> {editingOperator ? 'Simpan Perubahan' : 'Tambahkan Operator'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
