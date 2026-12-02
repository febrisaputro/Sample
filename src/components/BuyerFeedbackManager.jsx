import React, { useState, useMemo, useEffect } from 'react';
import { 
  MessageSquareCheck, 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  User, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  Clock, 
  Edit3, 
  Trash2, 
  X, 
  Save, 
  RotateCcw, 
  Sparkles, 
  Layers, 
  HelpCircle,
  FileText,
  Tag,
  Building2
} from 'lucide-react';

export default function BuyerFeedbackManager({
  buyerFeedbacks = [],
  sampleOrders = [],
  onSaveFeedback,
  onDeleteFeedback
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDecision, setFilterDecision] = useState('ALL');
  const [filterStage, setFilterStage] = useState('ALL');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && modalOpen) {
        setModalOpen(false);
      }
    };
    if (modalOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen]);

  // Form State
  const [formSampleId, setFormSampleId] = useState('');
  const [formFeedbackDate, setFormFeedbackDate] = useState('');
  const [formReviewerName, setFormReviewerName] = useState('');
  const [formDecision, setFormDecision] = useState('APPROVED');
  const [formRejectionCategory, setFormRejectionCategory] = useState('');
  const [formBuyerComments, setFormBuyerComments] = useState('');
  const [formRequiresResample, setFormRequiresResample] = useState(false);
  const [formNextSuggestedType, setFormNextSuggestedType] = useState('');
  const [formRemarks, setFormRemarks] = useState('');

  // Auto-detect selected sample order details
  const selectedSample = useMemo(() => {
    if (!formSampleId) return null;
    return sampleOrders.find(s => s.sample_id === formSampleId || s.id === formSampleId) || null;
  }, [formSampleId, sampleOrders]);

  // Open New Form
  const handleOpenNew = () => {
    const firstSample = sampleOrders[0];
    setEditingItem(null);
    setFormSampleId(firstSample ? (firstSample.sample_id || firstSample.id) : '');
    setFormFeedbackDate(new Date().toISOString().split('T')[0]);
    setFormReviewerName(firstSample?.buyer_name || '');
    setFormDecision('APPROVED');
    setFormRejectionCategory('');
    setFormBuyerComments('');
    setFormRequiresResample(false);
    setFormNextSuggestedType('');
    setFormRemarks('');
    setModalOpen(true);
  };

  // Open Edit Form
  const handleOpenEdit = (fb) => {
    setEditingItem(fb);
    setFormSampleId(fb.sample_id || '');
    setFormFeedbackDate(fb.feedback_date || (fb.created_at ? fb.created_at.split('T')[0] : ''));
    setFormReviewerName(fb.reviewer_name || '');
    setFormDecision(fb.decision || 'APPROVED');
    setFormRejectionCategory(fb.rejection_category || '');
    setFormBuyerComments(fb.buyer_comments || '');
    setFormRequiresResample(Boolean(fb.requires_resample));
    setFormNextSuggestedType(fb.next_suggested_sample_type || '');
    setFormRemarks(fb.remarks || '');
    setModalOpen(true);
  };

  // Handle Save
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formSampleId) {
      alert('Mohon pilih Sample Order terlebih dahulu!');
      return;
    }
    if (!formBuyerComments.trim()) {
      alert('Mohon isi komentar / feedback dari Buyer!');
      return;
    }

    const payload = {
      feedback_id: editingItem ? (editingItem.feedback_id || editingItem.id) : `FB-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
      sample_id: formSampleId,
      feedback_date: formFeedbackDate || new Date().toISOString().split('T')[0],
      comment_released_date: formFeedbackDate || new Date().toISOString().split('T')[0],
      reviewer_name: formReviewerName.trim() || selectedSample?.buyer_name || 'Buyer Representative',
      decision: formDecision,
      rejection_category: formRejectionCategory || null,
      buyer_comments: formBuyerComments.trim(),
      requires_resample: formRequiresResample,
      next_suggested_sample_type: formNextSuggestedType || null,
      remarks: formRemarks.trim() || null
    };

    if (onSaveFeedback) {
      const res = await onSaveFeedback(payload, editingItem ? (editingItem.feedback_id || editingItem.id) : null);
      if (res && res.success) {
        setModalOpen(false);
      }
    } else {
      setModalOpen(false);
    }
  };

  // Handle Delete
  const handleDelete = async (id) => {
    if (confirm('Apakah Anda yakin ingin menghapus catatan feedback buyer ini?')) {
      if (onDeleteFeedback) {
        await onDeleteFeedback(id);
      }
    }
  };

  // Filtered feedbacks
  const filteredFeedbacks = useMemo(() => {
    return buyerFeedbacks.filter(fb => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q ||
        (fb.sample_id && fb.sample_id.toLowerCase().includes(q)) ||
        (fb.style && fb.style.toLowerCase().includes(q)) ||
        (fb.buyer_name && fb.buyer_name.toLowerCase().includes(q)) ||
        (fb.reviewer_name && fb.reviewer_name.toLowerCase().includes(q)) ||
        (fb.buyer_comments && fb.buyer_comments.toLowerCase().includes(q)) ||
        (fb.remarks && fb.remarks.toLowerCase().includes(q));

      const matchDecision = filterDecision === 'ALL' || fb.decision === filterDecision;
      
      const stage = fb.sample_type || fb.sample_stage || '';
      const matchStage = filterStage === 'ALL' || stage === filterStage;

      return matchSearch && matchDecision && matchStage;
    });
  }, [buyerFeedbacks, searchQuery, filterDecision, filterStage]);

  // Metrics
  const totalCount = buyerFeedbacks.length;
  const approvedCount = useMemo(() => buyerFeedbacks.filter(f => f.decision === 'APPROVED' || f.decision === 'APPROVED_WITH_COMMENT').length, [buyerFeedbacks]);
  const reviseCount = useMemo(() => buyerFeedbacks.filter(f => f.decision === 'REVISE' || f.decision === 'REVISE_AND_RESUBMIT').length, [buyerFeedbacks]);
  const resampleCount = useMemo(() => buyerFeedbacks.filter(f => f.requires_resample).length, [buyerFeedbacks]);

  return (
    <div className="tab-pane active" style={{ animation: 'fadeIn 0.25s ease' }}>
      {/* HEADER SECTION */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'flex-start', 
        flexWrap: 'wrap', 
        gap: '16px', 
        marginBottom: '20px' 
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ 
              background: 'rgba(56, 189, 248, 0.15)', 
              color: 'var(--primary)', 
              padding: '6px', 
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center'
            }}>
              <MessageSquareCheck size={20} />
            </span>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
              Feedback Buyer & Comment Released Tracking
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Mencatat tanggal rilis komentar fitting dari Buyer yang terhubung otomatis dengan Sample Order & Pre-Production Follow Up.
          </p>
        </div>

        <button 
          className="btn-primary"
          onClick={handleOpenNew}
          style={{ 
            fontSize: '0.84rem', 
            padding: '8px 16px', 
            background: 'linear-gradient(135deg, #0284c7, #38bdf8)', 
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Plus size={16} />
          <span>Catat Feedback Buyer Baru</span>
        </button>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="kpi-grid" style={{ marginBottom: '22px' }}>
        <div className="kpi-card" style={{ '--kpi-color': 'var(--primary)' }}>
          <div>
            <div className="kpi-label">Total Feedback Tercatat</div>
            <div className="kpi-value">{totalCount} <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>records</span></div>
            <div className="kpi-meta">Semua putusan komentar buyer</div>
          </div>
          <div className="kpi-icon-wrap"><MessageSquareCheck size={20} /></div>
        </div>

        <div className="kpi-card" style={{ '--kpi-color': 'var(--accent-emerald)', '--kpi-bg': 'rgba(16, 185, 129, 0.12)' }}>
          <div>
            <div className="kpi-label">Feedback Approved</div>
            <div className="kpi-value">{approvedCount} <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>styles</span></div>
            <div className="kpi-meta">Disetujui untuk lanjut produksi</div>
          </div>
          <div className="kpi-icon-wrap"><CheckCircle2 size={20} /></div>
        </div>

        <div className="kpi-card" style={{ '--kpi-color': 'var(--accent-amber)', '--kpi-bg': 'rgba(245, 158, 11, 0.12)' }}>
          <div>
            <div className="kpi-label">Perlu Revisi (Revise)</div>
            <div className="kpi-value">{reviseCount} <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>styles</span></div>
            <div className="kpi-meta">Memerlukan penyesuaian fitting / pola</div>
          </div>
          <div className="kpi-icon-wrap"><Clock size={20} /></div>
        </div>

        <div className="kpi-card" style={{ '--kpi-color': 'var(--accent-rose)', '--kpi-bg': 'rgba(239, 68, 68, 0.12)' }}>
          <div>
            <div className="kpi-label">Resample Required</div>
            <div className="kpi-value">{resampleCount} <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>rounds</span></div>
            <div className="kpi-meta">Butuh 2nd FIT / 3rd FIT resample</div>
          </div>
          <div className="kpi-icon-wrap"><Layers size={20} /></div>
        </div>
      </div>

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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '280px', flex: 1 }}>
            <Search size={16} color="var(--text-dim)" />
            <input 
              type="text"
              placeholder="Cari Sample ID, Style, Buyer, Komentar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
              style={{ width: '100%', background: 'var(--bg-input)' }}
            />
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Filter size={14} color="var(--text-dim)" />
              <select 
                value={filterDecision} 
                onChange={(e) => setFilterDecision(e.target.value)}
                style={{ padding: '6px 10px', fontSize: '0.78rem', background: 'var(--bg-surface)', color: 'var(--text-main)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-sm)' }}
              >
                <option value="ALL">Semua Keputusan</option>
                <option value="APPROVED">APPROVED (Disetujui)</option>
                <option value="APPROVED_WITH_COMMENT">APPROVED WITH COMMENT</option>
                <option value="REVISE">REVISE (Revisi)</option>
                <option value="REJECTED">REJECTED (Ditolak)</option>
              </select>
            </div>

            <select 
              value={filterStage} 
              onChange={(e) => setFilterStage(e.target.value)}
              style={{ padding: '6px 10px', fontSize: '0.78rem', background: 'var(--bg-surface)', color: 'var(--text-main)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-sm)' }}
            >
              <option value="ALL">Semua Tahapan Sample</option>
              <option value="1ST_FIT">1st FIT Sample</option>
              <option value="2ND_FIT">2nd FIT Sample</option>
              <option value="3RD_FIT">3rd FIT Sample</option>
              <option value="PP_SAMPLE">PP Sample (PPS)</option>
              <option value="TOP_SAMPLE">TOP Sample</option>
              <option value="PROTO">Proto Sample</option>
            </select>

            {(searchQuery || filterDecision !== 'ALL' || filterStage !== 'ALL') && (
              <button 
                onClick={() => {
                  setSearchQuery('');
                  setFilterDecision('ALL');
                  setFilterStage('ALL');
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

        {/* DATA TABLE */}
        <div style={{ overflowX: 'auto' }}>
          <table className="timeline-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255, 255, 255, 0.02)' }}>
                <th style={{ width: '40px', textAlign: 'center' }}>#</th>
                <th style={{ minWidth: '130px' }}>Sample ID</th>
                <th style={{ minWidth: '150px' }}>Style & Buyer</th>
                <th style={{ minWidth: '110px' }}>Tahap Sample</th>
                <th style={{ minWidth: '130px' }}>Comment Released</th>
                <th style={{ minWidth: '130px' }}>Keputusan</th>
                <th style={{ minWidth: '240px' }}>Komentar Buyer</th>
                <th style={{ minWidth: '100px', textAlign: 'center' }}>Resample?</th>
                <th style={{ minWidth: '140px' }}>Catatan / Remarks</th>
                <th style={{ width: '80px', textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredFeedbacks.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <AlertCircle size={28} color="var(--text-dim)" />
                      <span>Belum ada feedback buyer yang dicatat atau sesuai dengan filter pencarian.</span>
                      <button 
                        className="btn-secondary" 
                        onClick={handleOpenNew}
                        style={{ marginTop: '8px', fontSize: '0.8rem' }}
                      >
                        <Plus size={14} />
                        <span>Catat Feedback Buyer Sekarang</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredFeedbacks.map((item, index) => {
                  const decisionColors = {
                    APPROVED: { bg: 'rgba(16, 185, 129, 0.18)', color: 'var(--status-safe)', label: 'APPROVED' },
                    APPROVED_WITH_COMMENT: { bg: 'rgba(56, 189, 248, 0.18)', color: 'var(--primary)', label: 'APP W/ COMMENT' },
                    REVISE: { bg: 'rgba(245, 158, 11, 0.18)', color: 'var(--status-warning)', label: 'REVISE' },
                    REVISE_AND_RESUBMIT: { bg: 'rgba(245, 158, 11, 0.18)', color: 'var(--status-warning)', label: 'REVISE & RESUBMIT' },
                    REJECTED: { bg: 'rgba(239, 68, 68, 0.18)', color: 'var(--status-danger)', label: 'REJECTED' }
                  };
                  const dec = decisionColors[item.decision] || decisionColors.APPROVED;

                  return (
                    <tr key={item.feedback_id || item.id || index} style={{ transition: 'background 0.15s ease' }}>
                      <td style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.75rem' }}>
                        {index + 1}
                      </td>

                      {/* Sample ID */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span style={{ 
                            fontFamily: 'var(--font-mono)', 
                            fontWeight: 700, 
                            color: 'var(--primary)',
                            fontSize: '0.82rem'
                          }}>
                            {item.sample_id}
                          </span>
                          {item.model && (
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                              Model: {item.model}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Style & Buyer */}
                      <td>
                        <strong style={{ color: 'var(--text-main)', fontSize: '0.85rem', display: 'block' }}>
                          {item.style || '-'}
                        </strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {item.buyer_name || '-'}
                        </span>
                      </td>

                      {/* Tahap Sample */}
                      <td>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          fontWeight: 700,
                          padding: '2px 8px', 
                          borderRadius: 'var(--radius-sm)',
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--accent-cyan)'
                        }}>
                          {item.sample_type || item.sample_stage || '1ST_FIT'}
                        </span>
                      </td>

                      {/* Comment Released Date */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Calendar size={13} color="var(--primary)" />
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>
                            {item.feedback_date || item.comment_released_date || '-'}
                          </span>
                        </div>
                        {item.reviewer_name && (
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '2px' }}>
                            By: {item.reviewer_name}
                          </div>
                        )}
                      </td>

                      {/* Keputusan */}
                      <td>
                        <span style={{ 
                          fontSize: '0.72rem', 
                          padding: '3px 8px', 
                          borderRadius: 'var(--radius-sm)', 
                          background: dec.bg, 
                          color: dec.color,
                          fontWeight: 700,
                          display: 'inline-block'
                        }}>
                          {dec.label}
                        </span>
                        {item.rejection_category && (
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: '3px' }}>
                            Kat: {item.rejection_category}
                          </div>
                        )}
                      </td>

                      {/* Komentar Buyer */}
                      <td>
                        <div style={{ 
                          fontSize: '0.8rem', 
                          color: 'var(--text-main)', 
                          lineHeight: 1.35,
                          maxWidth: '320px'
                        }}>
                          {item.buyer_comments}
                        </div>
                      </td>

                      {/* Resample? */}
                      <td style={{ textAlign: 'center' }}>
                        {item.requires_resample ? (
                          <span style={{ 
                            fontSize: '0.7rem', 
                            padding: '2px 6px', 
                            borderRadius: 'var(--radius-sm)',
                            background: 'rgba(239, 68, 68, 0.2)',
                            color: 'var(--status-danger)',
                            fontWeight: 700
                          }}>
                            Ya ({item.next_suggested_sample_type || 'Resample'})
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                            Tidak
                          </span>
                        )}
                      </td>

                      {/* Catatan / Remarks */}
                      <td>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: item.remarks ? 'normal' : 'italic' }}>
                          {item.remarks || '-'}
                        </span>
                      </td>

                      {/* Aksi */}
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <button 
                            className="icon-btn" 
                            title="Edit Feedback"
                            onClick={() => handleOpenEdit(item)}
                            style={{ padding: '4px' }}
                          >
                            <Edit3 size={14} color="var(--primary)" />
                          </button>
                          <button 
                            className="icon-btn" 
                            title="Hapus Feedback"
                            onClick={() => handleDelete(item.feedback_id || item.id)}
                            style={{ padding: '4px' }}
                          >
                            <Trash2 size={14} color="var(--status-danger)" />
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

        {/* FOOTER */}
        <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border-subtle)', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
          Menampilkan <strong>{filteredFeedbacks.length}</strong> dari <strong>{totalCount}</strong> catatan feedback Buyer.
        </div>
      </div>

      {/* MODAL INPUT / EDIT BUYER FEEDBACK */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div 
            className="modal-card" 
            style={{ 
              maxWidth: '680px', 
              width: '95%', 
              maxHeight: '90vh', 
              display: 'flex', 
              flexDirection: 'column', 
              overflow: 'hidden' 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header" style={{ flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ background: 'rgba(56, 189, 248, 0.15)', color: 'var(--primary)', padding: '5px', borderRadius: 'var(--radius-sm)' }}>
                  <MessageSquareCheck size={18} />
                </span>
                <h3 className="modal-title" style={{ margin: 0 }}>
                  {editingItem ? 'Edit Feedback Buyer' : 'Catat Feedback Buyer Baru'}
                </h3>
              </div>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form 
              onSubmit={handleSubmit}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                minHeight: 0,
                overflow: 'hidden',
                margin: 0
              }}
            >
              <div 
                className="modal-body" 
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '14px',
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  flex: 1,
                  minHeight: 0,
                  padding: '20px 24px'
                }}
              >
                {/* 1. KONEKSI KE SAMPLE ORDER (WAJIB PILIH SAMPLE YANG ADA) */}
                <div>
                  <label className="form-label" style={{ fontWeight: 700 }}>
                    1. Pilih Sample Order Terkait *
                  </label>
                  <select 
                    className="form-input"
                    value={formSampleId}
                    onChange={(e) => setFormSampleId(e.target.value)}
                    required
                    style={{ fontSize: '0.84rem' }}
                  >
                    <option value="">-- Pilih Sample Order yang Terdaftar --</option>
                    {sampleOrders.map(s => (
                      <option key={s.sample_id || s.id} value={s.sample_id || s.id}>
                        [{s.sample_id || s.id}] {s.style} &bull; {s.buyer_name} ({s.sample_type || '1ST_FIT'})
                      </option>
                    ))}
                  </select>

                  {/* Summary Card of Connected Sample */}
                  {selectedSample && (
                    <div style={{ 
                      marginTop: '8px', 
                      background: 'rgba(15, 23, 42, 0.6)', 
                      border: '1px solid var(--border-subtle)', 
                      borderRadius: 'var(--radius-sm)', 
                      padding: '8px 12px',
                      fontSize: '0.76rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}>
                      <div>
                        <span style={{ color: 'var(--text-dim)' }}>Style: </span>
                        <strong style={{ color: 'var(--accent-cyan)' }}>{selectedSample.style}</strong>
                        <span style={{ margin: '0 6px', color: 'var(--border-subtle)' }}>|</span>
                        <span style={{ color: 'var(--text-dim)' }}>Buyer: </span>
                        <strong style={{ color: 'var(--text-main)' }}>{selectedSample.buyer_name}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-dim)' }}>Tahap: </span>
                        <strong style={{ color: 'var(--primary)' }}>{selectedSample.sample_type || '1ST_FIT'}</strong>
                        <span style={{ margin: '0 6px', color: 'var(--border-subtle)' }}>|</span>
                        <span style={{ color: 'var(--text-dim)' }}>Received SR: </span>
                        <strong style={{ color: 'var(--text-main)' }}>{selectedSample.received_sr || '-'}</strong>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. TANGGAL COMMENT RELEASED & REVIEWER */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="form-label">
                      2. Tanggal Comment Released *
                    </label>
                    <input 
                      type="date"
                      className="form-input"
                      value={formFeedbackDate}
                      onChange={(e) => setFormFeedbackDate(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      3. Nama PIC / Reviewer Buyer
                    </label>
                    <input 
                      type="text"
                      className="form-input"
                      value={formReviewerName}
                      onChange={(e) => setFormReviewerName(e.target.value)}
                      placeholder="Contoh: Sarah Jenkins / Mr. Kenji"
                    />
                  </div>
                </div>

                {/* 3. KEPUTUSAN & RESAMPLE TOGGLE */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="form-label">
                      4. Keputusan Fitting / Approval *
                    </label>
                    <select 
                      className="form-input"
                      value={formDecision}
                      onChange={(e) => setFormDecision(e.target.value)}
                    >
                      <option value="APPROVED">APPROVED (Disetujui Langsung)</option>
                      <option value="APPROVED_WITH_COMMENT">APPROVED WITH COMMENT (Disetujui dg Catatan)</option>
                      <option value="REVISE">REVISE (Perlu Revisi Sample)</option>
                      <option value="REJECTED">REJECTED (Ditolak Total)</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">
                      5. Kategori Masalah (Jika Revisi)
                    </label>
                    <select 
                      className="form-input"
                      value={formRejectionCategory}
                      onChange={(e) => setFormRejectionCategory(e.target.value)}
                    >
                      <option value="">-- Tidak Ada / Sesuai --</option>
                      <option value="PATTERN_FITTING">Pattern & Fitting Issue</option>
                      <option value="MEASUREMENT_ISSUE">Measurement / Ukuran POM Out of Spec</option>
                      <option value="WORKMANSHIP_ISSUE">Workmanship / Kualitas Jahitan</option>
                      <option value="BUYER_CHANGE_REQUEST">Buyer Change Request (Perubahan Desain)</option>
                      <option value="WASH_COLOR_ISSUE">Washing / Color Shading Issue</option>
                    </select>
                  </div>
                </div>

                {/* Resample Toggle */}
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '12px', 
                  background: 'rgba(255, 255, 255, 0.03)', 
                  padding: '10px 14px', 
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)'
                }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.84rem' }}>
                    <input 
                      type="checkbox"
                      checked={formRequiresResample}
                      onChange={(e) => setFormRequiresResample(e.target.checked)}
                    />
                    <span>Memerlukan Pembuatan Sample Ulang (Resample)?</span>
                  </label>

                  {formRequiresResample && (
                    <select 
                      className="form-input" 
                      style={{ flex: 1, padding: '4px 8px', fontSize: '0.78rem' }}
                      value={formNextSuggestedType}
                      onChange={(e) => setFormNextSuggestedType(e.target.value)}
                    >
                      <option value="">Pilih Tahap Resample Berikutnya</option>
                      <option value="2ND_FIT">2nd FIT Sample</option>
                      <option value="3RD_FIT">3rd FIT Sample</option>
                      <option value="PP_SAMPLE">Pre-Production (PPS)</option>
                    </select>
                  )}
                </div>

                {/* 6. ISI KOMENTAR BUYER */}
                <div>
                  <label className="form-label">
                    6. Komentar Resmi Buyer *
                  </label>
                  <textarea 
                    className="form-input"
                    rows={4}
                    value={formBuyerComments}
                    onChange={(e) => setFormBuyerComments(e.target.value)}
                    placeholder="Masukkan komentar resmi / fitting result dari Buyer..."
                    required
                  />
                </div>

                {/* 7. REMARKS / CATATAN INTERNAL */}
                <div>
                  <label className="form-label">
                    7. Remarks / Catatan Follow Up
                  </label>
                  <input 
                    type="text"
                    className="form-input"
                    value={formRemarks}
                    onChange={(e) => setFormRemarks(e.target.value)}
                    placeholder="Catatan tindak lanjut tim Sample Room / Merchandiser..."
                  />
                </div>
              </div>

              <div 
                className="modal-footer" 
                style={{ 
                  borderTop: '1px solid var(--border-medium)', 
                  padding: '14px 24px', 
                  display: 'flex', 
                  justifyContent: 'flex-end', 
                  gap: '12px',
                  flexShrink: 0,
                  background: 'rgba(255, 255, 255, 0.02)'
                }}
              >
                <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn-primary" style={{ background: 'linear-gradient(135deg, #0284c7, #38bdf8)', border: 'none' }}>
                  <Save size={16} />
                  <span>Simpan Feedback Buyer</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
