import React, { useState } from 'react';
import { 
  Calendar, 
  Plus, 
  Trash2, 
  Sparkles, 
  X, 
  AlertCircle, 
  Check, 
  Info,
  CalendarCheck2
} from 'lucide-react';

export default function HolidayManagerModal({
  isOpen,
  onClose,
  holidays = [],
  onAddHoliday,
  onDeleteHoliday,
  onSeedDefaultHolidays
}) {
  const [holidayDate, setHolidayDate] = useState('');
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!holidayDate) {
      setErrorMsg('Pilih tanggal libur terlebih dahulu');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Keterangan hari libur wajib diisi');
      return;
    }

    // Check duplicate in client state
    const cleanDate = holidayDate.trim();
    if (holidays.some(h => (h.holiday_date || '').split('T')[0] === cleanDate)) {
      setErrorMsg(`Tanggal libur ${cleanDate} sudah terdaftar dalam daftar kalender.`);
      return;
    }

    const payload = {
      holiday_date: cleanDate,
      description: description.trim()
    };

    const res = await onAddHoliday(payload);
    if (res && res.success === false) {
      setErrorMsg(res.error || 'Gagal menyimpan tanggal libur');
    } else {
      setHolidayDate('');
      setDescription('');
      setErrorMsg('');
    }
  };

  const filteredHolidays = holidays.filter(h => {
    const q = searchQuery.toLowerCase();
    const dateStr = (h.holiday_date || '').split('T')[0];
    return dateStr.includes(q) || (h.description || '').toLowerCase().includes(q);
  }).sort((a, b) => (a.holiday_date > b.holiday_date ? 1 : -1));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="scanner-modal-content" 
        style={{ maxWidth: 640, width: '100%', maxHeight: '90vh' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div className="modal-title">
            <div className="brand-icon-box" style={{ width: 34, height: 34 }}>
              <CalendarCheck2 size={20} />
            </div>
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                Kelola Hari Libur & Kalender Pabrik
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                Tanggal merah yang diinput otomatis dikecualikan dari perhitungan Project Leadtime & Gantt Chart
              </div>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 18, overflowY: 'auto' }}>
          
          {/* Add Holiday Form Card */}
          <div style={{ background: 'var(--bg-input)', padding: 16, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Plus size={15} color="var(--primary)" /> Tambah Tanggal Libur Baru
              </span>
              {onSeedDefaultHolidays && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onSeedDefaultHolidays}
                  style={{ fontSize: '0.72rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 6 }}
                  title="Muat tanggal libur nasional Indonesia otomatis"
                >
                  <Sparkles size={13} color="var(--primary)" /> Muat Libur Nasional Standar
                </button>
              )}
            </div>

            {errorMsg && (
              <div style={{ marginBottom: 12, padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={15} /> {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 2fr) auto', gap: 10, alignItems: 'flex-end' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontSize: '0.72rem' }}>Pilih Tanggal: *</label>
                <input 
                  type="date" 
                  className="form-control"
                  value={holidayDate}
                  onChange={e => setHolidayDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontSize: '0.72rem' }}>Keterangan / Nama Libur: *</label>
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="cth: Cuti Bersama, Hari Raya..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn-primary" style={{ height: 38, padding: '0 16px', display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                <Check size={15} /> Simpan
              </button>
            </form>
          </div>

          {/* Holiday List Card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>Daftar Hari Libur Terdaftar</span>
                <span className="kanban-badge">{holidays.length} Hari</span>
              </div>
              <input 
                type="text"
                className="form-control"
                placeholder="Cari tanggal / nama libur..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ maxWidth: 220, fontSize: '0.75rem', height: 32 }}
              />
            </div>

            <div style={{ maxHeight: 260, overflowY: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
              {filteredHolidays.length === 0 ? (
                <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                  Belum ada data hari libur. Silakan tambah tanggal libur di atas atau klik tombol <strong>Muat Libur Nasional Standar</strong>.
                </div>
              ) : (
                <table className="timeline-table" style={{ margin: 0 }}>
                  <thead>
                    <tr>
                      <th style={{ width: 140 }}>Tanggal Libur</th>
                      <th>Keterangan</th>
                      <th style={{ width: 80, textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHolidays.map(h => {
                      const dateStr = (h.holiday_date || '').split('T')[0];
                      const dObj = new Date(dateStr);
                      const formattedDate = !isNaN(dObj.getTime())
                        ? dObj.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
                        : dateStr;

                      return (
                        <tr key={h.id || dateStr}>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#f87171' }}>
                            {formattedDate}
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {h.description}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button 
                              className="btn-icon" 
                              title="Hapus Tanggal Libur"
                              onClick={() => {
                                if (window.confirm(`Hapus libur ${dateStr} (${h.description})?`)) {
                                  onDeleteHoliday(h.id || dateStr);
                                }
                              }}
                            >
                              <Trash2 size={14} color="#f87171" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: 4 }}>
              <Info size={14} color="var(--primary)" />
              <span>Sabtu dan Minggu sudah otomatis dikecualikan sebagai akhir pekan tanpa perlu didaftarkan di sini.</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
