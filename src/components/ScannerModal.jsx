import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  Barcode, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Volume2, 
  Sparkles,
  ArrowRight,
  UserCheck,
  Package,
  Layers,
  RefreshCw,
  Calendar
} from 'lucide-react';
import { STAGES_CONFIG } from '../data/mockData';
import { sounds } from '../utils/audio';

export default function ScannerModal({ 
  isOpen, 
  onClose, 
  sampleOrders = [], 
  operators = [], 
  onScanAdvanceStage, 
  onAssignOperator 
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [scanMode, setScanMode] = useState('CAMERA'); // 'CAMERA' | 'PHYSICAL_GUN'
  const [scannedCode, setScannedCode] = useState('');
  const [selectedStage, setSelectedStage] = useState('');
  const [selectedOperator, setSelectedOperator] = useState('');
  const [scanDate, setScanDate] = useState(todayStr); // Backdate or Realtime
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', message: string, sample?: any }
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState('environment'); // 'environment' (back) | 'user' (front)
  
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const manualInputRef = useRef(null);

  // Auto-focus physical scanner input
  useEffect(() => {
    if (isOpen) {
      setFeedback(null);
      setScannedCode('');
      if (scanMode === 'PHYSICAL_GUN' && manualInputRef.current) {
        setTimeout(() => manualInputRef.current?.focus(), 150);
      }
    }
  }, [isOpen, scanMode]);

  // Handle Camera initialization
  useEffect(() => {
    if (isOpen && scanMode === 'CAMERA') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, scanMode, cameraFacing]);

  const startCamera = async () => {
    try {
      stopCamera();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setFeedback({
          type: 'error',
          message: 'Kamera tidak didukung di browser ini. Gunakan mode Alat Scan Fisik / Input Manual.'
        });
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: cameraFacing,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setCameraActive(true);
      }
    } catch (err) {
      console.warn('Camera stream error:', err);
      setCameraActive(false);
      setFeedback({
        type: 'error',
        message: 'Izin kamera belum diberikan atau perangkat tidak memiliki kamera aktif. Anda tetap dapat scan dengan Alat Scan Fisik atau klik barcode di bawah.'
      });
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const handleProcessScan = (barcodeToProcess) => {
    const code = (barcodeToProcess || scannedCode).trim().toUpperCase();
    if (!code) return;

    // Check if code matches an operator badge (e.g. OP-01)
    const matchedOperator = operators.find(op => op.operator_id.toUpperCase() === code);
    if (matchedOperator) {
      setSelectedOperator(matchedOperator.operator_id);
      sounds.playSuccessBeep();
      setFeedback({
        type: 'success',
        message: `Badge Operator terdeteksi: ${matchedOperator.name} (${matchedOperator.skill_level})`
      });
      setScannedCode('');
      return;
    }

    // Check if matches a sample order
    const sample = sampleOrders.find(s => s.sample_id.toUpperCase() === code);
    if (!sample) {
      sounds.playErrorBeep();
      setFeedback({
        type: 'error',
        message: `Sample ID "${code}" tidak ditemukan dalam sistem!`
      });
      return;
    }

    // If operator is selected, perform operator assignment
    if (selectedOperator) {
      const op = operators.find(o => o.operator_id === selectedOperator);
      onAssignOperator(sample.sample_id, selectedOperator);
      sounds.playSuccessBeep();
      setFeedback({
        type: 'success',
        message: `Berhasil assign operator ${op?.name} ke Sample ${sample.sample_id}!`,
        sample
      });
      setScannedCode('');
      return;
    }

    // Determine target stage
    let nextStage = selectedStage;
    if (!nextStage) {
      const stageIdx = STAGES_CONFIG.findIndex(st => st.id === sample.status);
      if (stageIdx >= 0 && stageIdx < STAGES_CONFIG.length - 1) {
        nextStage = STAGES_CONFIG[stageIdx + 1].id;
      } else {
        nextStage = 'COMPLETED';
      }
    }

    // Material Readiness Gate Validation
    if (nextStage === 'CUTTING' && (!sample.is_fabric_received || !sample.is_marker_received)) {
      sounds.playErrorBeep();
      setFeedback({
        type: 'error',
        message: `Peringatan Kualitas: Kain (${sample.is_fabric_received ? 'OK' : 'BELUM'}) atau Marker (${sample.is_marker_received ? 'OK' : 'BELUM'}) belum lengkap untuk Sample ${sample.sample_id}!`,
        sample
      });
      return;
    }

    // Execute stage advance (supports backdating with scanDate)
    const effectiveScanDate = scanDate || todayStr;
    onScanAdvanceStage(
      sample.sample_id, 
      nextStage, 
      selectedOperator ? [selectedOperator] : [], 
      `Scan barcode stage ${nextStage}${effectiveScanDate !== todayStr ? ` (Tanggal Aktual: ${effectiveScanDate})` : ''}`, 
      effectiveScanDate
    );
    sounds.playSuccessBeep();

    const targetStageConfig = STAGES_CONFIG.find(st => st.id === nextStage);
    setFeedback({
      type: 'success',
      message: `Sample ${sample.sample_id} [${sample.style}] berpindah ke ${targetStageConfig?.label || nextStage}${effectiveScanDate !== todayStr ? ` (Backdate: ${effectiveScanDate})` : ''}!`,
      sample: { ...sample, status: nextStage }
    });
    setScannedCode('');

    // Re-focus input for physical scanner continuous flow
    if (scanMode === 'PHYSICAL_GUN' && manualInputRef.current) {
      manualInputRef.current.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleProcessScan();
    }
  };

  const toggleCameraFacing = () => {
    setCameraFacing(prev => prev === 'environment' ? 'user' : 'environment');
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="scanner-modal-content" onClick={e => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="modal-header">
          <div className="modal-title">
            <div className="brand-icon-box" style={{ width: 34, height: 34 }}>
              <Barcode size={20} />
            </div>
            <div>
              <div style={{ fontSize: '1rem', fontWeight: 800 }}>Stasiun Scan Barcode & QR Stage</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                Dukung Barcode Scanner Gun (USB/Bluetooth) & Kamera HP
              </div>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="scanner-body">
          {/* Mode Switcher */}
          <div className="scan-mode-tabs">
            <button 
              className={`mode-tab-btn ${scanMode === 'CAMERA' ? 'active' : ''}`}
              onClick={() => setScanMode('CAMERA')}
            >
              <Camera size={16} /> Kamera HP / Webcam
            </button>
            <button 
              className={`mode-tab-btn ${scanMode === 'PHYSICAL_GUN' ? 'active' : ''}`}
              onClick={() => setScanMode('PHYSICAL_GUN')}
            >
              <Barcode size={16} /> Alat Scan Fisik / Input Manual
            </button>
          </div>

          {/* Action Destination Config */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Layers size={14} color="var(--primary)" /> Target Stage Hand-off:
              </label>
              <select 
                className="form-select" 
                value={selectedStage}
                onChange={e => setSelectedStage(e.target.value)}
              >
                <option value="">-- Otomatis Maju Stage Berikutnya --</option>
                {STAGES_CONFIG.map(st => (
                  <option key={st.id} value={st.id}>{st.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <UserCheck size={14} color="var(--accent-emerald)" /> Assign Operator (Opsional):
              </label>
              <select 
                className="form-select" 
                value={selectedOperator}
                onChange={e => setSelectedOperator(e.target.value)}
              >
                <option value="">-- Tanpa Ubah Operator --</option>
                {operators.map(op => (
                  <option key={op.operator_id} value={op.operator_id}>
                    {op.name} ({op.skill_level}) - {op.is_available ? 'Siap' : 'Sibuk'}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={14} color="var(--accent-amber)" /> Tanggal Pengerjaan:
                </span>
                {scanDate !== todayStr && (
                  <button
                    type="button"
                    onClick={() => setScanDate(todayStr)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontSize: '0.68rem',
                      cursor: 'pointer',
                      textDecoration: 'underline'
                    }}
                  >
                    Reset ke Hari Ini
                  </button>
                )}
              </label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="date"
                  className="form-input"
                  value={scanDate}
                  onChange={e => setScanDate(e.target.value)}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem',
                    borderColor: scanDate !== todayStr ? 'var(--accent-amber)' : undefined,
                    background: scanDate !== todayStr ? 'rgba(245, 158, 11, 0.08)' : undefined
                  }}
                  title="Ubah tanggal jika ingin memasukkan tanggal mundur (backdate)"
                />
              </div>
              {scanDate !== todayStr ? (
                <div style={{ fontSize: '0.68rem', color: 'var(--accent-amber)', marginTop: 2, fontWeight: 600 }}>
                  ⚠️ Mode Backdate Aktif ({scanDate})
                </div>
              ) : (
                <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: 2 }}>
                  ✓ Waktu realtime hari ini
                </div>
              )}
            </div>
          </div>

          {/* VIEW: CAMERA LIVE SCANNER */}
          {scanMode === 'CAMERA' && (
            <div className="camera-viewport">
              {cameraActive ? (
                <video ref={videoRef} className="camera-video" playsInline muted autoPlay />
              ) : (
                <div style={{ textAlign: 'center', padding: 20 }}>
                  <Camera size={44} color="var(--primary)" style={{ opacity: 0.6, marginBottom: 8 }} />
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Kamera HP siap mendeteksi Barcode/QR Code sample.
                  </p>
                  <button 
                    className="btn-secondary" 
                    onClick={startCamera} 
                    style={{ marginTop: 10, fontSize: '0.8rem', padding: '6px 14px' }}
                  >
                    Aktifkan Kamera
                  </button>
                </div>
              )}

              {/* Crosshair Target UI */}
              <div className="scanner-overlay-crosshair">
                <div className="laser-beam"></div>
                <div className="scanner-corner corner-tl"></div>
                <div className="scanner-corner corner-tr"></div>
                <div className="scanner-corner corner-bl"></div>
                <div className="scanner-corner corner-br"></div>
              </div>

              {cameraActive && (
                <button 
                  onClick={toggleCameraFacing} 
                  className="icon-btn" 
                  style={{ position: 'absolute', bottom: 12, right: 12, background: 'rgba(0,0,0,0.6)' }}
                  title="Putar Kamera"
                >
                  <RefreshCw size={16} />
                </button>
              )}
            </div>
          )}

          {/* Physical Gun / Text Input Wedge */}
          <div className="manual-scan-box">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                {scanMode === 'PHYSICAL_GUN' ? 'Input Wedge Scanner (Alat Tembak Barcode)' : 'Simulasi / Input ID Sample'}
              </span>
              <span style={{ fontSize: '0.72rem', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Volume2 size={13} /> Audio Beep Aktif
              </span>
            </div>

            <div className="scan-input-group">
              <input 
                ref={manualInputRef}
                type="text"
                className="scan-text-input"
                placeholder={`Arahkan scan gun ke barcode / ketik SMP-${new Date().getFullYear()}-001...`}
                value={scannedCode}
                onChange={e => setScannedCode(e.target.value)}
                onKeyDown={handleKeyDown}
                autoFocus
              />
              <button 
                className="btn-primary"
                onClick={() => handleProcessScan()}
              >
                Scan <ArrowRight size={16} />
              </button>
            </div>
          </div>

          {/* Feedback Banner */}
          {feedback && (
            <div className={`scan-alert-banner ${feedback.type}`}>
              {feedback.type === 'success' ? (
                <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
              ) : (
                <AlertCircle size={20} style={{ flexShrink: 0 }} />
              )}
              <div style={{ flex: 1, fontSize: '0.84rem', lineHeight: 1.4 }}>
                <strong>{feedback.type === 'success' ? 'Scan Berhasil: ' : 'Scan Gagal: '}</strong>
                {feedback.message}
              </div>
            </div>
          )}

          {/* Demo Shelf: 1-Click Barcodes for Fast Testing */}
          <div className="sample-barcodes-shelf">
            <div className="shelf-title">Demo Klik Cepat Barcode Sample (Klik untuk simulasi scan):</div>
            <div className="sample-barcode-chips">
              {sampleOrders.map(sample => (
                <button 
                  key={sample.sample_id} 
                  className="barcode-chip"
                  onClick={() => {
                    setScannedCode(sample.sample_id);
                    handleProcessScan(sample.sample_id);
                  }}
                >
                  <Barcode size={14} />
                  <span>{sample.sample_id}</span>
                  <span style={{ color: 'var(--text-dim)', fontSize: '0.65rem' }}>({sample.status})</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
