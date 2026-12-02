import React, { useState } from 'react';
import { 
  CheckCircle2, 
  AlertOctagon, 
  Plus, 
  Trash2, 
  UserCheck, 
  Award, 
  FileText,
  AlertTriangle,
  UploadCloud,
  FileCheck,
  Eye,
  File,
  Image as ImageIcon,
  ExternalLink,
  X,
  Layers,
  Sparkles
} from 'lucide-react';

export default function QcInspectionSuite({ 
  sampleOrders = [], 
  operators = [], 
  inspections = [],
  defectAreas = [],
  defectTypes = [],
  onSaveInspection,
  onOpenMasterData
}) {
  const [selectedSampleId, setSelectedSampleId] = useState(
    sampleOrders.find(s => s.status === 'QC')?.sample_id || sampleOrders[0]?.sample_id || ''
  );

  const [inspectorName, setInspectorName] = useState('Hendra Gunawan (Lead QC)');
  const [result, setResult] = useState('PASS');
  const [notes, setNotes] = useState('');

  // Actual Measurement Upload State (Replaces POM Deviation)
  const [measurementFile, setMeasurementFile] = useState(null); // { url, name, type: 'IMAGE' | 'PDF', sizeStr, notes }
  const [measurementNotes, setMeasurementNotes] = useState('');
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  // Defects state
  const defaultArea = defectAreas[0]?.area_name || 'Collar (Kerah)';
  const defaultType = defectTypes[0]?.defect_name || 'Skipped Stitch (Jahitan Loncat)';
  const defaultSev = defectTypes[0]?.default_severity || 'MINOR';

  const [defects, setDefects] = useState([]);
  const [newDefectArea, setNewDefectArea] = useState(defaultArea);
  const [newDefectType, setNewDefectType] = useState(defaultType);
  const [newDefectSeverity, setNewDefectSeverity] = useState(defaultSev);
  const [newDefectOperator, setNewDefectOperator] = useState(operators[0]?.operator_id || '');

  const selectedSample = sampleOrders.find(s => s.sample_id === selectedSampleId);

  // Handle Defect Type selection change to auto-suggest severity
  const handleDefectTypeChange = (typeName) => {
    setNewDefectType(typeName);
    const matched = defectTypes.find(dt => dt.defect_name === typeName);
    if (matched && matched.default_severity) {
      setNewDefectSeverity(matched.default_severity);
    }
  };

  // Handle File Upload for Actual Measurement (Photo or PDF)
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');

    if (!isPdf && !isImage) {
      alert('Format file tidak didukung! Harap unggah foto (JPG, PNG, WEBP) atau dokumen PDF.');
      return;
    }

    if (file.size > 3.2 * 1024 * 1024) {
      alert('Ukuran file maksimal 3 MB agar aman saat sinkronisasi ke cloud server (Vercel). Silakan kompres foto/PDF terlebih dahulu.');
      return;
    }

    const sizeInKb = (file.size / 1024).toFixed(1);
    const sizeStr = file.size > 1024 * 1024 
      ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` 
      : `${sizeInKb} KB`;

    const reader = new FileReader();
    reader.onload = (event) => {
      setMeasurementFile({
        url: event.target.result,
        name: file.name,
        type: isPdf ? 'PDF' : 'IMAGE',
        sizeStr,
        uploadedAt: new Date().toISOString()
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveFile = () => {
    setMeasurementFile(null);
  };

  const handleAddDefect = () => {
    if (!newDefectArea || !newDefectType) return;
    const op = operators.find(o => o.operator_id === newDefectOperator);
    setDefects(prev => [
      ...prev,
      {
        id: Date.now(),
        area: newDefectArea,
        defect_type: newDefectType,
        severity: newDefectSeverity,
        responsible_operator_id: op?.operator_id,
        responsible_operator_name: op?.name,
        remarks: 'Recorded at Sample Room QC table'
      }
    ]);
  };

  const handleRemoveDefect = (id) => {
    setDefects(prev => prev.filter(d => d.id !== id));
  };

  const handleSave = () => {
    if (!selectedSample) return;
    const inspectionData = {
      inspection_id: `QC-INSP-${Date.now().toString().slice(-4)}`,
      sample_id: selectedSample.sample_id,
      inspector_name: inspectorName,
      inspected_at: new Date().toISOString(),
      result,
      notes,
      actual_measurement_file_url: measurementFile ? measurementFile.url : null,
      actual_measurement_file_name: measurementFile ? measurementFile.name : null,
      actual_measurement_file_type: measurementFile ? measurementFile.type : null,
      actual_measurement_notes: measurementNotes.trim() || null,
      defects,
      measurements: [] // POM deviation legacy is cleared as requested
    };

    onSaveInspection(inspectionData);
    alert(`Laporan QC Inspeksi untuk ${selectedSample.sample_id} berhasil disimpan!`);
  };

  return (
    <div className="qc-grid">
      {/* Left Column: Form, Actual Measurement Upload & Defect Recording */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Inspection Header */}
        <div className="qc-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Award size={20} color="var(--primary)" /> Lembar Inspeksi QC Sample Room
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Verifikasi mutu pengerjaan, lampiran berkas actual measurement, dan pencatatan temuan defect.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <select 
                className="form-select"
                value={selectedSampleId}
                disabled={sampleOrders.length === 0}
                onChange={e => setSelectedSampleId(e.target.value)}
                style={{ fontWeight: 700 }}
              >
                {sampleOrders.length === 0 ? (
                  <option value="">(Belum ada sample order)</option>
                ) : (
                  sampleOrders.map(s => (
                    <option key={s.sample_id} value={s.sample_id}>
                      {s.sample_id} - {s.style} [{s.status}]
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {selectedSample && (
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', padding: '12px 14px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', fontSize: '0.8rem', marginTop: 12 }}>
              <div><strong>Buyer:</strong> {selectedSample.buyer_name}</div>
              <div><strong>Size:</strong> {selectedSample.size}</div>
              <div><strong>Color:</strong> {selectedSample.color}</div>
              <div><strong>Qty:</strong> {selectedSample.qty} pcs</div>
              <div><strong>Tipe:</strong> {selectedSample.sample_type}</div>
              <div><strong>Item:</strong> {selectedSample.product_item || 'PANT'}</div>
            </div>
          )}
        </div>

        {/* REPLACEMENT: ACTUAL MEASUREMENT UPLOAD (PHOTO OR PDF) */}
        <div className="qc-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileCheck size={18} color="var(--accent-emerald)" /> Lampiran Actual Measurement (Foto / PDF)
              </h4>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                Unggah lembar hasil ukur aktual fisik garmen berupa dokumen PDF resmi atau foto lembar pengukuran.
              </p>
            </div>

            {measurementFile && (
              <span style={{ fontSize: '0.72rem', padding: '3px 8px', borderRadius: 4, background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)', fontWeight: 700 }}>
                ✓ Berkas Terlampir
              </span>
            )}
          </div>

          {/* Upload Drop Zone / Active File Card */}
          {!measurementFile ? (
            <div 
              style={{
                marginTop: 14,
                border: '2px dashed var(--border-medium)',
                borderRadius: 'var(--radius-lg)',
                padding: '24px 20px',
                textAlign: 'center',
                background: 'var(--bg-input)',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onClick={() => document.getElementById('qc-measurement-input')?.click()}
            >
              <input 
                id="qc-measurement-input"
                type="file" 
                accept="image/*,application/pdf"
                style={{ display: 'none' }}
                onChange={handleFileUpload}
              />
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(56, 189, 248, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
                <UploadCloud size={24} color="var(--primary)" />
              </div>
              <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                Klik untuk unggah berkas Actual Measurement
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 4 }}>
                Mendukung format gambar (JPG, PNG, WEBP) atau dokumen PDF (maksimal 3 MB)
              </div>
            </div>
          ) : (
            <div 
              style={{
                marginTop: 14,
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                padding: '14px 18px',
                background: 'var(--bg-surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 14
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {measurementFile.type === 'IMAGE' ? (
                  <div 
                    style={{ 
                      width: 58, 
                      height: 58, 
                      borderRadius: 'var(--radius-md)', 
                      overflow: 'hidden', 
                      border: '1px solid var(--border-medium)',
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                    onClick={() => setPreviewModalOpen(true)}
                    title="Klik untuk pratinjau gambar penuh"
                  >
                    <img 
                      src={measurementFile.url} 
                      alt="Actual Measurement" 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                ) : (
                  <div 
                    style={{ 
                      width: 58, 
                      height: 58, 
                      borderRadius: 'var(--radius-md)', 
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <File size={24} color="#ef4444" />
                    <span style={{ fontSize: '0.62rem', fontWeight: 900, color: '#ef4444', marginTop: 2 }}>PDF</span>
                  </div>
                )}

                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-main)', wordBreak: 'break-all' }}>
                    {measurementFile.name}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: 2 }}>
                    Tipe: <strong>{measurementFile.type}</strong> • Ukuran: <strong>{measurementFile.sizeStr}</strong>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {measurementFile.type === 'IMAGE' ? (
                  <button 
                    type="button"
                    className="btn-secondary" 
                    onClick={() => setPreviewModalOpen(true)}
                    style={{ fontSize: '0.75rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Eye size={14} /> Lihat Foto
                  </button>
                ) : (
                  <a 
                    href={measurementFile.url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="btn-secondary"
                    style={{ fontSize: '0.75rem', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}
                  >
                    <ExternalLink size={14} /> Buka PDF
                  </a>
                )}

                <button 
                  type="button"
                  className="btn-secondary" 
                  onClick={() => document.getElementById('qc-measurement-input-replace')?.click()}
                  style={{ fontSize: '0.75rem', padding: '6px 12px' }}
                >
                  Ganti File
                </button>
                <input 
                  id="qc-measurement-input-replace"
                  type="file" 
                  accept="image/*,application/pdf"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                />

                <button 
                  type="button"
                  className="icon-btn" 
                  onClick={handleRemoveFile}
                  title="Hapus berkas"
                  style={{ width: 32, height: 32, color: 'var(--accent-rose)' }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Catatan / Keterangan Actual Measurement */}
          <div style={{ marginTop: 12 }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dim)', display: 'block', marginBottom: 4 }}>
              Catatan Toleransi / Pengukuran Aktual:
            </label>
            <input 
              type="text"
              className="form-control"
              placeholder="Contoh: Chest +0.2 cm (dalam batas toleransi buyer), Panjang badan pas sesuai spec."
              value={measurementNotes}
              onChange={e => setMeasurementNotes(e.target.value)}
              style={{ fontSize: '0.8rem' }}
            />
          </div>
        </div>

        {/* DEFECT RECORDING SECTION WITH MASTER DATA DROPDOWNS */}
        <div className="qc-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertOctagon size={18} color="var(--accent-rose)" /> Pencatatan Temuan Defect / Rework
              </h4>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                Pilihan Area Garment dan Jenis Cacat terintegrasi penuh dari Master Data database.
              </p>
            </div>

            {onOpenMasterData && (
              <button 
                type="button" 
                className="btn-secondary"
                onClick={() => onOpenMasterData('DEFECT_AREAS')}
                style={{ fontSize: '0.72rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Layers size={13} color="var(--primary)" /> Kelola Master Defect
              </button>
            )}
          </div>

          {/* Add Defect Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, alignItems: 'end', marginTop: 14 }}>
            {/* Master Area Garment Dropdown */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.74rem' }}>Area Garment *</label>
              <select 
                className="form-select" 
                value={newDefectArea} 
                onChange={e => setNewDefectArea(e.target.value)}
                style={{ fontSize: '0.8rem' }}
              >
                {defectAreas.length > 0 ? (
                  defectAreas.map(da => (
                    <option key={da.id} value={da.area_name}>
                      {da.area_name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="Collar (Kerah)">Collar (Kerah)</option>
                    <option value="Cuff (Manset Lengan)">Cuff (Manset Lengan)</option>
                    <option value="Sleeve (Lengan)">Sleeve (Lengan)</option>
                    <option value="Placket (Belahan Kancing)">Placket (Belahan Kancing)</option>
                    <option value="Pocket (Saku / Kantong)">Pocket (Saku / Kantong)</option>
                    <option value="Bottom Hem (Kelim Bawah)">Bottom Hem (Kelim Bawah)</option>
                    <option value="Side Seam (Jahitan Samping)">Side Seam (Jahitan Samping)</option>
                    <option value="Waistband (Ban Pinggang)">Waistband (Ban Pinggang)</option>
                    <option value="Armhole (Kerung Lengan)">Armhole (Kerung Lengan)</option>
                    <option value="Front Body (Badan Depan)">Front Body (Badan Depan)</option>
                    <option value="Back Body (Badan Belakang)">Back Body (Badan Belakang)</option>
                  </>
                )}
              </select>
            </div>

            {/* Master Jenis Defect Dropdown */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.74rem' }}>Jenis Cacat / Defect *</label>
              <select 
                className="form-select" 
                value={newDefectType} 
                onChange={e => handleDefectTypeChange(e.target.value)}
                style={{ fontSize: '0.8rem' }}
              >
                {defectTypes.length > 0 ? (
                  defectTypes.map(dt => (
                    <option key={dt.id} value={dt.defect_name}>
                      {dt.defect_name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="Skipped Stitch (Jahitan Loncat)">Skipped Stitch (Jahitan Loncat)</option>
                    <option value="Broken Stitch (Benang Putus)">Broken Stitch (Benang Putus)</option>
                    <option value="Puckering (Jahitan Mengkerut)">Puckering (Jahitan Mengkerut)</option>
                    <option value="Open Seam (Jahitan Terbuka)">Open Seam (Jahitan Terbuka)</option>
                    <option value="Oil Stain (Noda Minyak Mesin)">Oil Stain (Noda Minyak Mesin)</option>
                    <option value="Dirty Mark (Kotoran / Noda Debu)">Dirty Mark (Kotoran / Noda Debu)</option>
                    <option value="Shading / Belang Warna">Shading / Belang Warna</option>
                    <option value="Uneven Width (Lebar Tidak Rata)">Uneven Width (Lebar Tidak Rata)</option>
                    <option value="Raw Edge (Tiras Keluar)">Raw Edge (Tiras Keluar)</option>
                    <option value="Needle Hole (Lubang Jarum)">Needle Hole (Lubang Jarum)</option>
                    <option value="Twisted Seam (Jahitan Melintir)">Twisted Seam (Jahitan Melintir)</option>
                    <option value="Misaligned Pocket (Saku Miring)">Misaligned Pocket (Saku Miring)</option>
                  </>
                )}
              </select>
            </div>

            {/* Severity Level */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.74rem' }}>Tingkat Keparahan</label>
              <select 
                className="form-select" 
                value={newDefectSeverity} 
                onChange={e => setNewDefectSeverity(e.target.value)}
                style={{ fontSize: '0.8rem' }}
              >
                <option value="MINOR">MINOR (Kecil / Mudah Diperbaiki)</option>
                <option value="MAJOR">MAJOR (Signifikan / Butuh Rework)</option>
                <option value="CRITICAL">CRITICAL (Fatal / Reject)</option>
              </select>
            </div>

            {/* Responsible Operator */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.74rem' }}>Operator Terkait</label>
              <select 
                className="form-select" 
                value={newDefectOperator} 
                disabled={operators.length === 0}
                onChange={e => setNewDefectOperator(e.target.value)}
                style={{ fontSize: '0.8rem' }}
              >
                {operators.length === 0 ? (
                  <option value="">(Belum ada operator)</option>
                ) : (
                  operators.map(op => (
                    <option key={op.operator_id} value={op.operator_id}>{op.name}</option>
                  ))
                )}
              </select>
            </div>

            <button 
              type="button"
              className="btn-secondary" 
              onClick={handleAddDefect} 
              style={{ height: 38, fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
            >
              <Plus size={16} /> Tambah
            </button>
          </div>

          {/* List of Defects */}
          {defects.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              {defects.map(d => (
                <div 
                  key={d.id} 
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.25)',
                    fontSize: '0.8rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span 
                      style={{ 
                        fontSize: '0.65rem', 
                        padding: '2px 6px', 
                        borderRadius: 'var(--radius-sm)', 
                        background: d.severity === 'CRITICAL' ? '#ef4444' : d.severity === 'MAJOR' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(239, 68, 68, 0.2)', 
                        color: d.severity === 'CRITICAL' ? '#fff' : d.severity === 'MAJOR' ? 'var(--accent-amber)' : '#f87171',
                        fontWeight: 800 
                      }}
                    >
                      {d.severity}
                    </span>
                    <strong>{d.area}</strong> - {d.defect_type} 
                    {d.responsible_operator_name && (
                      <span style={{ color: 'var(--text-dim)', fontSize: '0.74rem' }}>(Op: {d.responsible_operator_name})</span>
                    )}
                  </div>

                  <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => handleRemoveDefect(d.id)}>
                    <Trash2 size={13} color="#f87171" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Final Decision & Submission */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="qc-card" style={{ position: 'sticky', top: 80 }}>
          <h4 style={{ fontSize: '1rem', fontWeight: 800 }}>Keputusan QC (Final Verdict)</h4>

          <div className="form-group">
            <label className="form-label">Nama Inspector QC:</label>
            <input 
              className="form-control" 
              value={inspectorName} 
              onChange={e => setInspectorName(e.target.value)} 
            />
          </div>

          <div className="form-group">
            <label className="form-label">Hasil Evaluasi Akhir:</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { val: 'PASS', label: '✓ PASS (Lolos Sempurna)', color: 'var(--status-safe)' },
                { val: 'PASS_WITH_MINOR_TOUCHUP', label: '⚠ PASS WITH MINOR TOUCHUP', color: 'var(--status-warning)' },
                { val: 'REWORK', label: '↻ REWORK (Jahit Ulang)', color: '#f97316' },
                { val: 'REJECT', label: '✕ REJECT (Gagal Total)', color: 'var(--status-danger)' }
              ].map(opt => (
                <label 
                  key={opt.val}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: result === opt.val ? 'var(--bg-surface)' : 'transparent',
                    border: `1px solid ${result === opt.val ? opt.color : 'var(--border-subtle)'}`,
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: result === opt.val ? 700 : 500
                  }}
                >
                  <input 
                    type="radio" 
                    name="qcResult" 
                    value={opt.val}
                    checked={result === opt.val}
                    onChange={() => setResult(opt.val)}
                    style={{ accentColor: opt.color }}
                  />
                  <span style={{ color: result === opt.val ? opt.color : 'inherit' }}>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Catatan QC / Komentar Khusus:</label>
            <textarea 
              className="form-control" 
              rows={4}
              value={notes} 
              onChange={e => setNotes(e.target.value)}
              placeholder="Catatan pengerjaan, pressing, atau instruksi perbaikan..."
            />
          </div>

          <button className="btn-primary" onClick={handleSave} style={{ justifyContent: 'center' }}>
            <FileText size={16} /> Simpan Laporan QC
          </button>
        </div>
      </div>

      {/* MODAL FULL PREVIEW FOR ACTUAL MEASUREMENT PHOTO */}
      {previewModalOpen && measurementFile?.type === 'IMAGE' && (
        <div className="modal-backdrop" onClick={() => setPreviewModalOpen(false)}>
          <div 
            className="modal-card" 
            style={{ maxWidth: 840, maxHeight: '90vh', overflow: 'hidden', padding: 0 }} 
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-header" style={{ padding: '12px 18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                <ImageIcon size={18} color="var(--primary)" /> Pratinjau Foto Actual Measurement: {measurementFile.name}
              </div>
              <button className="btn-icon" onClick={() => setPreviewModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: 16, textAlign: 'center', background: '#000', maxHeight: '75vh', overflow: 'auto' }}>
              <img 
                src={measurementFile.url} 
                alt="Full Preview Actual Measurement" 
                style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
              />
            </div>
            <div style={{ padding: '10px 18px', background: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
              <span>Ukuran File: <strong>{measurementFile.sizeStr}</strong></span>
              <button className="btn-secondary" onClick={() => setPreviewModalOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
