import React, { useState } from 'react';
import { 
  Building2, 
  Tag, 
  Ruler, 
  Shirt, 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  Check, 
  X, 
  AlertCircle, 
  Layers, 
  Globe, 
  User, 
  Hash, 
  Sparkles, 
  Package, 
  Users,
  AlertOctagon,
  ShieldAlert
} from 'lucide-react';
import { OPERATOR_SPECIALTIES } from '../data/mockData';

export default function MasterDataManager({ 
  buyers = [], 
  sampleTypes = [], 
  sizes = [], 
  productItems = [], 
  operators = [],
  defectAreas = [],
  defectTypes = [],
  onSaveBuyer, 
  onDeleteBuyer, 
  onSeedDefaultBuyers, 
  onSaveSampleType, 
  onDeleteSampleType, 
  onSeedDefaultSampleTypes,
  onSaveSize, 
  onDeleteSize, 
  onSeedDefaultSizes, 
  onSaveProductItem, 
  onDeleteProductItem, 
  onSeedDefaultProductItems, 
  onSaveOperator, 
  onDeleteOperator, 
  onSeedDefaultOperators,
  onSaveDefectArea,
  onDeleteDefectArea,
  onSeedDefaultDefectAreas,
  onSaveDefectType,
  onDeleteDefectType,
  onSeedDefaultDefectTypes
}) {
  const [subTab, setSubTab] = useState('BUYERS'); // 'BUYERS' | 'SAMPLE_TYPES' | 'SIZES' | 'PRODUCT_ITEMS' | 'OPERATORS' | 'DEFECT_AREAS' | 'DEFECT_TYPES'
  const [searchQuery, setSearchQuery] = useState('');

  // Modal / Form States for Buyer
  const [buyerModalOpen, setBuyerModalOpen] = useState(false);
  const [editingBuyer, setEditingBuyer] = useState(null);
  const [buyerForm, setBuyerForm] = useState({
    name: '',
    brand_code: '',
    country: '',
    contact_person: ''
  });

  // Modal / Form States for Sample Type
  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [typeForm, setTypeForm] = useState({
    type_code: '',
    type_name: '',
    description: ''
  });

  // Modal / Form States for Size
  const [sizeModalOpen, setSizeModalOpen] = useState(false);
  const [editingSize, setEditingSize] = useState(null);
  const [sizeForm, setSizeForm] = useState({
    size_name: '',
    category: 'Alpha (Atasan/Kaos)',
    sort_order: 0,
    description: ''
  });

  // Modal / Form States for Product Item (PANT, SHORT, SKIRT, dll)
  const [productItemModalOpen, setProductItemModalOpen] = useState(false);
  const [editingProductItem, setEditingProductItem] = useState(null);
  const [productItemForm, setProductItemForm] = useState({
    item_code: '',
    item_name: '',
    category: 'BOTTOM',
    description: ''
  });
  const [productCategoryFilter, setProductCategoryFilter] = useState('ALL');

  // Modal / Form States for Operator
  const [operatorModalOpen, setOperatorModalOpen] = useState(false);
  const [editingOperator, setEditingOperator] = useState(null);
  const [operatorForm, setOperatorForm] = useState({
    operator_id: '',
    name: '',
    skill_level: 'INTERMEDIATE',
    specialties: 'PROTO, FIT/QR',
    daily_capacity_minutes: 480,
    is_available: true
  });

  // Modal / Form States for Defect Area
  const [defectAreaModalOpen, setDefectAreaModalOpen] = useState(false);
  const [editingDefectArea, setEditingDefectArea] = useState(null);
  const [defectAreaForm, setDefectAreaForm] = useState({
    area_name: '',
    category: 'GENERAL',
    description: ''
  });

  // Modal / Form States for Defect Type
  const [defectTypeModalOpen, setDefectTypeModalOpen] = useState(false);
  const [editingDefectType, setEditingDefectType] = useState(null);
  const [defectTypeForm, setDefectTypeForm] = useState({
    defect_name: '',
    category: 'SEWING',
    default_severity: 'MINOR',
    description: ''
  });

  const [formError, setFormError] = useState('');

  // Filter lists
  const filteredBuyers = buyers.filter(b => {
    const q = searchQuery.toLowerCase();
    return (b.name || '').toLowerCase().includes(q) ||
           (b.brand_code || '').toLowerCase().includes(q) ||
           (b.country || '').toLowerCase().includes(q);
  });

  const filteredSampleTypes = sampleTypes.filter(t => {
    const q = searchQuery.toLowerCase();
    return (t.type_name || '').toLowerCase().includes(q) ||
           (t.type_code || '').toLowerCase().includes(q) ||
           (t.description || '').toLowerCase().includes(q);
  });

  const filteredSizes = sizes.filter(s => {
    const q = searchQuery.toLowerCase();
    return (s.size_name || '').toLowerCase().includes(q) ||
           (s.category || '').toLowerCase().includes(q) ||
           (s.description || '').toLowerCase().includes(q);
  });

  const filteredProductItems = productItems.filter(p => {
    const q = searchQuery.toLowerCase();
    const matchCat = productCategoryFilter === 'ALL' || (p.category || 'BOTTOM') === productCategoryFilter;
    const matchSearch = (p.item_code || '').toLowerCase().includes(q) ||
                        (p.item_name || '').toLowerCase().includes(q) ||
                        (p.category || '').toLowerCase().includes(q) ||
                        (p.description || '').toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const filteredOperators = operators.filter(o => {
    const q = searchQuery.toLowerCase();
    const specs = Array.isArray(o.specialties) ? o.specialties.join(' ') : String(o.specialties || '');
    return (o.name || '').toLowerCase().includes(q) ||
           (o.operator_id || '').toLowerCase().includes(q) ||
           (o.skill_level || '').toLowerCase().includes(q) ||
           specs.toLowerCase().includes(q);
  });

  const filteredDefectAreas = defectAreas.filter(a => {
    const q = searchQuery.toLowerCase();
    return (a.area_name || '').toLowerCase().includes(q) ||
           (a.category || '').toLowerCase().includes(q) ||
           (a.description || '').toLowerCase().includes(q);
  });

  const filteredDefectTypes = defectTypes.filter(t => {
    const q = searchQuery.toLowerCase();
    return (t.defect_name || '').toLowerCase().includes(q) ||
           (t.category || '').toLowerCase().includes(q) ||
           (t.default_severity || '').toLowerCase().includes(q) ||
           (t.description || '').toLowerCase().includes(q);
  });

  // Open modal handlers
  const handleOpenBuyerModal = (buyer = null) => {
    setFormError('');
    if (buyer) {
      setEditingBuyer(buyer);
      setBuyerForm({
        name: buyer.name || '',
        brand_code: buyer.brand_code || '',
        country: buyer.country || '',
        contact_person: buyer.contact_person || ''
      });
    } else {
      setEditingBuyer(null);
      setBuyerForm({ name: '', brand_code: '', country: '', contact_person: '' });
    }
    setBuyerModalOpen(true);
  };

  const handleOpenTypeModal = (st = null) => {
    setFormError('');
    if (st) {
      setEditingType(st);
      setTypeForm({
        type_code: st.type_code || '',
        type_name: st.type_name || '',
        description: st.description || ''
      });
    } else {
      setEditingType(null);
      setTypeForm({ type_code: '', type_name: '', description: '' });
    }
    setTypeModalOpen(true);
  };

  const handleOpenSizeModal = (sz = null) => {
    setFormError('');
    if (sz) {
      setEditingSize(sz);
      setSizeForm({
        size_name: sz.size_name || '',
        category: sz.category || 'Alpha (Atasan/Kaos)',
        sort_order: sz.sort_order !== undefined ? sz.sort_order : 0,
        description: sz.description || ''
      });
    } else {
      setEditingSize(null);
      setSizeForm({
        size_name: '',
        category: 'Alpha (Atasan/Kaos)',
        sort_order: (sizes.length + 1),
        description: ''
      });
    }
    setSizeModalOpen(true);
  };

  const handleOpenProductItemModal = (item = null) => {
    setFormError('');
    if (item) {
      setEditingProductItem(item);
      setProductItemForm({
        item_code: item.item_code || '',
        item_name: item.item_name || '',
        category: item.category || 'BOTTOM',
        description: item.description || ''
      });
    } else {
      setEditingProductItem(null);
      setProductItemForm({
        item_code: '',
        item_name: '',
        category: 'BOTTOM',
        description: ''
      });
    }
    setProductItemModalOpen(true);
  };

  const handleOpenDefectAreaModal = (area = null) => {
    setFormError('');
    if (area) {
      setEditingDefectArea(area);
      setDefectAreaForm({
        area_name: area.area_name || '',
        category: area.category || 'GENERAL',
        description: area.description || ''
      });
    } else {
      setEditingDefectArea(null);
      setDefectAreaForm({
        area_name: '',
        category: 'GENERAL',
        description: ''
      });
    }
    setDefectAreaModalOpen(true);
  };

  const handleOpenDefectTypeModal = (type = null) => {
    setFormError('');
    if (type) {
      setEditingDefectType(type);
      setDefectTypeForm({
        defect_name: type.defect_name || '',
        category: type.category || 'SEWING',
        default_severity: type.default_severity || 'MINOR',
        description: type.description || ''
      });
    } else {
      setEditingDefectType(null);
      setDefectTypeForm({
        defect_name: '',
        category: 'SEWING',
        default_severity: 'MINOR',
        description: ''
      });
    }
    setDefectTypeModalOpen(true);
  };

  const handleSubmitDefectArea = async (e) => {
    e.preventDefault();
    if (!defectAreaForm.area_name.trim()) {
      setFormError('Nama Area Garment wajib diisi');
      return;
    }

    const payload = {
      area_name: defectAreaForm.area_name.trim(),
      category: defectAreaForm.category || 'GENERAL',
      description: defectAreaForm.description.trim()
    };

    if (onSaveDefectArea) {
      const res = await onSaveDefectArea(payload, editingDefectArea ? editingDefectArea.id : null);
      if (res && res.success === false) {
        setFormError(res.error || 'Gagal menyimpan data area garment');
        return;
      }
    }
    setDefectAreaModalOpen(false);
  };

  const handleSubmitDefectType = async (e) => {
    e.preventDefault();
    if (!defectTypeForm.defect_name.trim()) {
      setFormError('Nama Jenis Cacat wajib diisi');
      return;
    }

    const payload = {
      defect_name: defectTypeForm.defect_name.trim(),
      category: defectTypeForm.category || 'SEWING',
      default_severity: defectTypeForm.default_severity || 'MINOR',
      description: defectTypeForm.description.trim()
    };

    if (onSaveDefectType) {
      const res = await onSaveDefectType(payload, editingDefectType ? editingDefectType.id : null);
      if (res && res.success === false) {
        setFormError(res.error || 'Gagal menyimpan data jenis defect');
        return;
      }
    }
    setDefectTypeModalOpen(false);
  };

  // Submit Buyer
  const handleSubmitBuyer = async (e) => {
    e.preventDefault();
    if (!buyerForm.name.trim()) {
      setFormError('Nama Buyer / Brand wajib diisi');
      return;
    }

    const brandCode = buyerForm.brand_code.trim() || buyerForm.name.trim().slice(0, 4).toUpperCase();
    const payload = {
      name: buyerForm.name.trim(),
      brand_code: brandCode,
      country: buyerForm.country.trim(),
      contact_person: buyerForm.contact_person.trim()
    };

    const res = await onSaveBuyer(payload, editingBuyer ? editingBuyer.id : null);
    if (res && res.success === false) {
      setFormError(res.error || 'Gagal menyimpan data buyer');
    } else {
      setBuyerModalOpen(false);
    }
  };

  // Submit Sample Type
  const handleSubmitType = async (e) => {
    e.preventDefault();
    if (!typeForm.type_name.trim()) {
      setFormError('Nama Jenis Sample wajib diisi');
      return;
    }

    const typeCode = typeForm.type_code.trim() 
      ? typeForm.type_code.trim().toUpperCase().replace(/\s+/g, '_')
      : typeForm.type_name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 20);

    const payload = {
      type_code: typeCode,
      type_name: typeForm.type_name.trim(),
      description: typeForm.description.trim()
    };

    const res = await onSaveSampleType(payload, editingType ? editingType.id : null);
    if (res && res.success === false) {
      setFormError(res.error || 'Gagal menyimpan data jenis sample');
    } else {
      setTypeModalOpen(false);
    }
  };

  // Submit Size
  const handleSubmitSize = async (e) => {
    e.preventDefault();
    if (!sizeForm.size_name.trim()) {
      setFormError('Nama Size / Ukuran wajib diisi');
      return;
    }

    const payload = {
      size_name: sizeForm.size_name.trim().toUpperCase(),
      category: sizeForm.category.trim(),
      sort_order: parseInt(sizeForm.sort_order, 10) || 0,
      description: sizeForm.description.trim()
    };

    const res = await onSaveSize(payload, editingSize ? editingSize.id : null);
    if (res && res.success === false) {
      setFormError(res.error || 'Gagal menyimpan data size');
    } else {
      setSizeModalOpen(false);
    }
  };

  // Submit Product Item (PANT, SHORT, SKIRT, dll)
  const handleSubmitProductItem = async (e) => {
    e.preventDefault();
    if (!productItemForm.item_code.trim()) {
      setFormError('Kode Item / Product (misal: PANT, SHORT) wajib diisi');
      return;
    }
    if (!productItemForm.item_name.trim()) {
      setFormError('Nama Item / Product wajib diisi');
      return;
    }

    const payload = {
      item_code: productItemForm.item_code.trim().toUpperCase().replace(/\s+/g, '_'),
      item_name: productItemForm.item_name.trim(),
      category: productItemForm.category || 'BOTTOM',
      description: productItemForm.description.trim()
    };

    const res = await onSaveProductItem(payload, editingProductItem ? editingProductItem.id : null);
    if (res && res.success === false) {
      setFormError(res.error || 'Gagal menyimpan data item / product');
    } else {
      setProductItemModalOpen(false);
    }
  };

  // Open / Submit Operator Modal
  const handleOpenOperatorModal = (op = null) => {
    setFormError('');
    if (op) {
      setEditingOperator(op);
      setOperatorForm({
        operator_id: op.operator_id || '',
        name: op.name || '',
        skill_level: op.skill_level || 'INTERMEDIATE',
        specialties: Array.isArray(op.specialties) ? op.specialties.join(', ') : (op.specialties || ''),
        daily_capacity_minutes: op.daily_capacity_minutes || 480,
        is_available: op.is_available !== false
      });
    } else {
      setEditingOperator(null);
      setOperatorForm({
        operator_id: `OP-${String(operators.length + 1).padStart(3, '0')}`,
        name: '',
        skill_level: 'INTERMEDIATE',
        specialties: 'PROTO, FIT/QR',
        daily_capacity_minutes: 480,
        is_available: true
      });
    }
    setOperatorModalOpen(true);
  };

  const handleToggleSpecialty = (spec) => {
    const current = (operatorForm.specialties || '')
      .split(/[,;\n]+/)
      .map(s => s.trim())
      .filter(Boolean);
    let updated;
    if (current.includes(spec)) {
      updated = current.filter(s => s !== spec);
    } else {
      updated = [...current, spec];
    }
    setOperatorForm({ ...operatorForm, specialties: updated.join(', ') });
  };

  const handleSubmitOperator = async (e) => {
    e.preventDefault();
    if (!operatorForm.name.trim()) {
      setFormError('Nama Operator wajib diisi');
      return;
    }

    const specialtiesArr = operatorForm.specialties
      ? operatorForm.specialties.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
      : [];

    const payload = {
      operator_id: operatorForm.operator_id.trim() || `OP-${Date.now().toString().slice(-4)}`,
      name: operatorForm.name.trim(),
      skill_level: operatorForm.skill_level,
      specialties: specialtiesArr,
      daily_capacity_minutes: Number(operatorForm.daily_capacity_minutes) || 480,
      is_available: Boolean(operatorForm.is_available)
    };

    if (onSaveOperator) {
      const res = await onSaveOperator(payload, editingOperator ? (editingOperator.operator_id || editingOperator.id) : null);
      if (res && res.success === false) {
        setFormError(res.error || 'Gagal menyimpan data operator');
        return;
      }
    }
    setOperatorModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Header & Subtab Switcher */}
      <div className="pipeline-funnel-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Layers size={22} color="var(--primary)" /> Manajemen Master Data
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Kelola master Buyer/Brand, Jenis Sample, Jenis Size, dan Item/Product Garment (PANT, SHORT, SKIRT, dll). Semua data tersimpan di database dan otomatis dijadikan pilihan dropdown saat registrasi sample.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {subTab === 'BUYERS' && (
              <>
                {onSeedDefaultBuyers && (
                  <button 
                    className="btn-secondary" 
                    onClick={onSeedDefaultBuyers}
                    title="Muat daftar buyer internasional standar (UNIQLO, ZARA, H&M, NIKE, LEVI'S, GAP)"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Sparkles size={16} color="var(--primary)" /> Muat Standar Buyer
                  </button>
                )}
                <button className="btn-primary" onClick={() => handleOpenBuyerModal()}>
                  <Plus size={16} /> Tambah Buyer / Brand
                </button>
              </>
            )}

            {subTab === 'SAMPLE_TYPES' && (
              <>
                {onSeedDefaultSampleTypes && (
                  <button
                    className="btn-secondary"
                    onClick={onSeedDefaultSampleTypes}
                    title="Muat daftar jenis sample standar (FIT, PPS, GARMENT_TEST, MA, PROTO, LR, SMS, PHS, TOP)"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Sparkles size={16} color="var(--primary)" /> Muat Standar Jenis Sample
                  </button>
                )}
                <button className="btn-primary" onClick={() => handleOpenTypeModal()}>
                  <Plus size={16} /> Tambah Jenis Sample
                </button>
              </>
            )}

            {subTab === 'SIZES' && (
              <>
                {onSeedDefaultSizes && (
                  <button 
                    className="btn-secondary" 
                    onClick={onSeedDefaultSizes}
                    title="Muat ukuran standar umum (XS, S, M, L, XL, XXL, 28-36, FREE SIZE)"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Sparkles size={16} color="var(--primary)" /> Muat Standar Size
                  </button>
                )}
                <button className="btn-primary" onClick={() => handleOpenSizeModal()}>
                  <Plus size={16} /> Tambah Size / Ukuran
                </button>
              </>
            )}

            {subTab === 'PRODUCT_ITEMS' && (
              <>
                {onSeedDefaultProductItems && (
                  <button 
                    className="btn-secondary" 
                    onClick={onSeedDefaultProductItems}
                    title="Muat kategori item garment standar (PANT, SHORT, SKIRT, SHIRT, T-SHIRT, dll)"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Sparkles size={16} color="var(--primary)" /> Muat Standar Item Garment
                  </button>
                )}
                <button className="btn-primary" onClick={() => handleOpenProductItemModal()}>
                  <Plus size={16} /> Tambah Item / Product
                </button>
              </>
            )}

            {subTab === 'OPERATORS' && (
              <>
                {onSeedDefaultOperators && (
                  <button 
                    className="btn-secondary" 
                    onClick={onSeedDefaultOperators}
                    title="Muat daftar operator standar pabrik"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Sparkles size={16} color="var(--primary)" /> Muat Standar Operator
                  </button>
                )}
                <button className="btn-primary" onClick={() => handleOpenOperatorModal()}>
                  <Plus size={16} /> Tambah Operator Baru
                </button>
              </>
            )}

            {subTab === 'DEFECT_AREAS' && (
              <>
                {onSeedDefaultDefectAreas && (
                  <button 
                    className="btn-secondary" 
                    onClick={onSeedDefaultDefectAreas}
                    title="Muat daftar area garment standar (Collar, Cuff, Sleeve, Placket, Pocket, dll)"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Sparkles size={16} color="var(--primary)" /> Muat Standar Area Garment
                  </button>
                )}
                <button className="btn-primary" onClick={() => handleOpenDefectAreaModal()}>
                  <Plus size={16} /> Tambah Area Garment
                </button>
              </>
            )}

            {subTab === 'DEFECT_TYPES' && (
              <>
                {onSeedDefaultDefectTypes && (
                  <button 
                    className="btn-secondary" 
                    onClick={onSeedDefaultDefectTypes}
                    title="Muat daftar jenis cacat standar QC (Skipped, Broken, Puckering, Open Seam, dll)"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Sparkles size={16} color="var(--primary)" /> Muat Standar Jenis Cacat
                  </button>
                )}
                <button className="btn-primary" onClick={() => handleOpenDefectTypeModal()}>
                  <Plus size={16} /> Tambah Jenis Defect
                </button>
              </>
            )}
          </div>
        </div>

        {/* Subtabs and Search Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button 
              className={`mode-tab-btn ${subTab === 'BUYERS' ? 'active' : ''}`}
              onClick={() => { setSubTab('BUYERS'); setSearchQuery(''); }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}
            >
              <Building2 size={16} />
              <span>Master Buyer / Brand</span>
              <span className="kanban-badge">{buyers.length}</span>
            </button>

            <button 
              className={`mode-tab-btn ${subTab === 'SAMPLE_TYPES' ? 'active' : ''}`}
              onClick={() => { setSubTab('SAMPLE_TYPES'); setSearchQuery(''); }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}
            >
              <Tag size={16} />
              <span>Master Jenis Sample</span>
              <span className="kanban-badge">{sampleTypes.length}</span>
            </button>

            <button 
              className={`mode-tab-btn ${subTab === 'SIZES' ? 'active' : ''}`}
              onClick={() => { setSubTab('SIZES'); setSearchQuery(''); }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}
            >
              <Ruler size={16} />
              <span>Master Jenis Size</span>
              <span className="kanban-badge">{sizes.length}</span>
            </button>

            <button 
              className={`mode-tab-btn ${subTab === 'PRODUCT_ITEMS' ? 'active' : ''}`}
              onClick={() => { setSubTab('PRODUCT_ITEMS'); setSearchQuery(''); setProductCategoryFilter('ALL'); }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}
            >
              <Shirt size={16} />
              <span>Master Item / Product</span>
              <span className="kanban-badge">{productItems.length}</span>
            </button>

            <button 
              className={`mode-tab-btn ${subTab === 'OPERATORS' ? 'active' : ''}`}
              onClick={() => { setSubTab('OPERATORS'); setSearchQuery(''); }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}
            >
              <Users size={16} />
              <span>Master Operator Jahit</span>
              <span className="kanban-badge">{operators.length}</span>
            </button>

            <button 
              className={`mode-tab-btn ${subTab === 'DEFECT_AREAS' ? 'active' : ''}`}
              onClick={() => { setSubTab('DEFECT_AREAS'); setSearchQuery(''); }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}
            >
              <AlertOctagon size={16} />
              <span>Master Area Garment</span>
              <span className="kanban-badge">{defectAreas.length}</span>
            </button>

            <button 
              className={`mode-tab-btn ${subTab === 'DEFECT_TYPES' ? 'active' : ''}`}
              onClick={() => { setSubTab('DEFECT_TYPES'); setSearchQuery(''); }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}
            >
              <ShieldAlert size={16} />
              <span>Master Jenis Defect</span>
              <span className="kanban-badge">{defectTypes.length}</span>
            </button>
          </div>

          <div className="search-bar" style={{ minWidth: 260 }}>
            <Search size={16} className="search-icon" />
            <input 
              type="text" 
              placeholder={
                subTab === 'BUYERS' 
                  ? 'Cari buyer, brand, negara...' 
                  : subTab === 'SAMPLE_TYPES'
                    ? 'Cari kode atau nama jenis sample...'
                    : subTab === 'SIZES'
                      ? 'Cari ukuran, kategori, atau catatan size...'
                      : subTab === 'PRODUCT_ITEMS'
                        ? 'Cari kode item (PANT, SHORT..), nama, kategori...'
                        : 'Cari ID operator, nama, keahlian, spesialisasi...'
              }
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* VIEW 1: MASTER BUYERS */}
      {subTab === 'BUYERS' && (
        <div className="timeline-table-card">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Daftar Master Buyer / Brand (Tabel `buyers`)</div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Total: {filteredBuyers.length} Buyer</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="timeline-table">
              <thead>
                <tr>
                  <th style={{ width: 140 }}>ID / Kode</th>
                  <th>Nama Buyer / Brand</th>
                  <th>Kode Singkat</th>
                  <th>Negara</th>
                  <th>Contact Person</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredBuyers.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-dim)' }}>
                      Belum ada data Buyer/Brand yang terdaftar. Klik <strong>+ Tambah Buyer / Brand</strong> untuk mendaftarkan master baru.
                    </td>
                  </tr>
                ) : (
                  filteredBuyers.map(b => (
                    <tr key={b.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)' }}>
                        {b.id}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.92rem' }}>{b.name}</div>
                      </td>
                      <td>
                        <span className="attr-pill" style={{ fontWeight: 700 }}>
                          {b.brand_code || '-'}
                        </span>
                      </td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
                          <Globe size={14} /> {b.country || '-'}
                        </span>
                      </td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
                          <User size={14} /> {b.contact_person || '-'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                          <button 
                            className="btn-icon" 
                            title="Edit Buyer"
                            onClick={() => handleOpenBuyerModal(b)}
                          >
                            <Edit2 size={14} color="var(--primary)" />
                          </button>
                          <button 
                            className="btn-icon" 
                            title="Hapus Buyer"
                            onClick={() => {
                              if (window.confirm(`Yakin ingin menghapus master buyer "${b.name}"?`)) {
                                onDeleteBuyer(b.id);
                              }
                            }}
                          >
                            <Trash2 size={14} color="#f87171" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: MASTER SAMPLE TYPES */}
      {subTab === 'SAMPLE_TYPES' && (
        <div className="timeline-table-card">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Daftar Master Jenis Sample (Tabel `sample_types`)</div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Total: {filteredSampleTypes.length} Jenis Sample</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="timeline-table">
              <thead>
                <tr>
                  <th style={{ width: 140 }}>ID Sistem</th>
                  <th style={{ width: 180 }}>Kode Sample (Code)</th>
                  <th>Nama Jenis Sample</th>
                  <th>Keterangan / Alur</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredSampleTypes.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-dim)' }}>
                      Belum ada data Jenis Sample di database. Klik <strong>+ Tambah Jenis Sample</strong> untuk mendaftarkan tipe baru.
                    </td>
                  </tr>
                ) : (
                  filteredSampleTypes.map(st => (
                    <tr key={st.id || st.type_code}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                        {st.id}
                      </td>
                      <td>
                        <span className="attr-pill" style={{ fontWeight: 800, color: 'var(--accent-purple)' }}>
                          {st.type_code}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.92rem' }}>
                          {st.type_name}
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                        {st.description || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                          <button 
                            className="btn-icon" 
                            title="Edit Jenis Sample"
                            onClick={() => handleOpenTypeModal(st)}
                          >
                            <Edit2 size={14} color="var(--primary)" />
                          </button>
                          <button 
                            className="btn-icon" 
                            title="Hapus Jenis Sample"
                            onClick={() => {
                              if (window.confirm(`Yakin ingin menghapus jenis sample "${st.type_name}" (${st.type_code})?`)) {
                                onDeleteSampleType(st.id);
                              }
                            }}
                          >
                            <Trash2 size={14} color="#f87171" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: MASTER SIZES */}
      {subTab === 'SIZES' && (
        <div className="timeline-table-card">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Daftar Master Jenis Size / Ukuran (Tabel `sizes`)</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                Ukuran yang terdaftar di sini otomatis muncul sebagai opsi pemilihan saat membuat Sample Order
              </div>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Total: {filteredSizes.length} Ukuran</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="timeline-table">
              <thead>
                <tr>
                  <th style={{ width: 100 }}>Urutan</th>
                  <th style={{ width: 140 }}>Ukuran (Size)</th>
                  <th style={{ width: 220 }}>Kategori Size</th>
                  <th>Keterangan / Spesifikasi</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredSizes.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-dim)' }}>
                      Belum ada master ukuran di database. Klik <strong>+ Tambah Size / Ukuran</strong> atau gunakan tombol <strong>Muat Standar Size</strong> di atas untuk memuat standar garmen.
                    </td>
                  </tr>
                ) : (
                  filteredSizes.map(sz => (
                    <tr key={sz.id || sz.size_name}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-dim)' }}>
                        #{sz.sort_order ?? 0}
                      </td>
                      <td>
                        <span 
                          style={{ 
                            display: 'inline-block',
                            padding: '4px 12px', 
                            borderRadius: 'var(--radius-sm)',
                            background: 'rgba(56, 189, 248, 0.15)',
                            color: 'var(--primary)',
                            fontWeight: 800,
                            fontSize: '0.9rem',
                            letterSpacing: '0.05em'
                          }}
                        >
                          {sz.size_name}
                        </span>
                      </td>
                      <td>
                        <span className="attr-pill" style={{ fontWeight: 600 }}>
                          {sz.category || 'Standard'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                        {sz.description || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                          <button 
                            className="btn-icon" 
                            title="Edit Size"
                            onClick={() => handleOpenSizeModal(sz)}
                          >
                            <Edit2 size={14} color="var(--primary)" />
                          </button>
                          <button 
                            className="btn-icon" 
                            title="Hapus Size"
                            onClick={() => {
                              if (window.confirm(`Yakin ingin menghapus master size "${sz.size_name}"?`)) {
                                onDeleteSize(sz.id);
                              }
                            }}
                          >
                            <Trash2 size={14} color="#f87171" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 4: MASTER PRODUCT ITEMS (PANT, SHORT, SKIRT, DLL) */}
      {subTab === 'PRODUCT_ITEMS' && (
        <div className="timeline-table-card">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shirt size={18} color="var(--primary)" />
                <span>Daftar Master Item / Product Garment (Tabel `product_items`)</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                Item/produk garmen (PANT, SHORT, SKIRT, dll) yang otomatis tampil pada formulir Registrasi Sample Order
              </div>
            </div>
            
            {/* Category Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginRight: 4 }}>Kategori:</span>
              {[
                { id: 'ALL', label: 'Semua' },
                { id: 'BOTTOM', label: 'Bawahan (Bottom)' },
                { id: 'TOP', label: 'Atasan (Top)' },
                { id: 'OUTERWEAR', label: 'Outerwear' },
                { id: 'ONE_PIECE', label: 'One Piece' }
              ].map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setProductCategoryFilter(cat.id)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: productCategoryFilter === cat.id ? 'var(--primary)' : 'var(--border-subtle)',
                    background: productCategoryFilter === cat.id ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                    color: productCategoryFilter === cat.id ? 'var(--primary)' : 'var(--text-muted)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="timeline-table">
              <thead>
                <tr>
                  <th style={{ width: 140 }}>Kode Item</th>
                  <th style={{ width: 220 }}>Nama Item / Produk</th>
                  <th style={{ width: 150 }}>Kategori Garment</th>
                  <th>Keterangan / Spesifikasi</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredProductItems.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-dim)' }}>
                      Belum ada master item / product di database. Klik <strong>+ Tambah Item / Product</strong> atau gunakan tombol <strong>Muat Standar Item Garment</strong> di atas untuk memuat preset (PANT, SHORT, SKIRT, dll).
                    </td>
                  </tr>
                ) : (
                  filteredProductItems.map(item => (
                    <tr key={item.id || item.item_code}>
                      <td>
                        <span 
                          style={{ 
                            display: 'inline-block',
                            padding: '4px 10px', 
                            borderRadius: 'var(--radius-sm)',
                            background: 'rgba(56, 189, 248, 0.12)',
                            color: 'var(--primary)',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 800,
                            fontSize: '0.88rem',
                            letterSpacing: '0.05em'
                          }}
                        >
                          {item.item_code}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-normal)' }}>
                          {item.item_name}
                        </div>
                      </td>
                      <td>
                        <span 
                          className="attr-pill" 
                          style={{ 
                            fontWeight: 600,
                            background: item.category === 'BOTTOM' 
                              ? 'rgba(16, 185, 129, 0.12)' 
                              : item.category === 'TOP' 
                                ? 'rgba(56, 189, 248, 0.12)' 
                                : item.category === 'OUTERWEAR' 
                                  ? 'rgba(245, 158, 11, 0.12)' 
                                  : 'rgba(168, 85, 247, 0.12)',
                            color: item.category === 'BOTTOM' 
                              ? '#34d399' 
                              : item.category === 'TOP' 
                                ? '#38bdf8' 
                                : item.category === 'OUTERWEAR' 
                                  ? '#fbbf24' 
                                  : '#c084fc'
                          }}
                        >
                          {item.category || 'BOTTOM'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                        {item.description || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                          <button 
                            className="btn-icon" 
                            title="Edit Item / Product"
                            onClick={() => handleOpenProductItemModal(item)}
                          >
                            <Edit2 size={14} color="var(--primary)" />
                          </button>
                          <button 
                            className="btn-icon" 
                            title="Hapus Item / Product"
                            onClick={() => {
                              if (window.confirm(`Yakin ingin menghapus master item "${item.item_code} - ${item.item_name}"?`)) {
                                onDeleteProductItem(item.id);
                              }
                            }}
                          >
                            <Trash2 size={14} color="#f87171" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 5: MASTER OPERATORS */}
      {subTab === 'OPERATORS' && (
        <div className="timeline-table-card">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Daftar Master Operator Jahit (Tabel `operators`)</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                Total: {operators.length} Operator Terdaftar • Aktif/Tersedia: {operators.filter(o => o.is_available !== false).length} Operator
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>
                ● Tersedia: {operators.filter(o => o.is_available !== false).length}
              </span>
              <span style={{ fontSize: '0.78rem', color: 'var(--accent-amber)', fontWeight: 700 }}>
                ● Cuti / Tugas: {operators.filter(o => o.is_available === false).length}
              </span>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="timeline-table">
              <thead>
                <tr>
                  <th style={{ width: 120 }}>ID Operator</th>
                  <th>Nama Operator</th>
                  <th>Tingkat Keahlian</th>
                  <th>Spesialisasi Pengerjaan</th>
                  <th style={{ textAlign: 'center', width: 120 }}>Kapasitas</th>
                  <th style={{ textAlign: 'center', width: 110 }}>Status</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredOperators.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-dim)' }}>
                      Belum ada data Operator terdaftar. Klik <strong>+ Tambah Operator Baru</strong> atau <strong>Muat Standar Operator</strong>.
                    </td>
                  </tr>
                ) : (
                  filteredOperators.map(op => {
                    const specs = Array.isArray(op.specialties) ? op.specialties : [];
                    return (
                      <tr key={op.operator_id || op.id}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--primary)' }}>
                          {op.operator_id}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.92rem' }}>
                            {op.name}
                          </div>
                        </td>
                        <td>
                          <span className={`skill-tag ${op.skill_level || 'INTERMEDIATE'}`}>
                            {op.skill_level || 'INTERMEDIATE'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {specs.length === 0 ? (
                              <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem' }}>-</span>
                            ) : (
                              specs.map((s, idx) => (
                                <span key={idx} className="attr-pill" style={{ fontSize: '0.7rem' }}>
                                  {s}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.8rem' }}>
                            {op.daily_capacity_minutes || 480} mnt
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span 
                            style={{ 
                              padding: '3px 8px', 
                              borderRadius: 'var(--radius-full)', 
                              fontSize: '0.72rem', 
                              fontWeight: 700,
                              background: op.is_available !== false ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                              color: op.is_available !== false ? 'var(--status-safe)' : 'var(--status-danger)'
                            }}
                          >
                            {op.is_available !== false ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                            <button 
                              className="btn-icon" 
                              title="Edit Operator"
                              onClick={() => handleOpenOperatorModal(op)}
                            >
                              <Edit2 size={14} color="var(--primary)" />
                            </button>
                            <button 
                              className="btn-icon" 
                              title="Hapus Operator"
                              onClick={() => {
                                if (window.confirm(`Yakin ingin menghapus master operator "${op.name}" (${op.operator_id})?`)) {
                                  onDeleteOperator(op.operator_id || op.id);
                                }
                              }}
                            >
                              <Trash2 size={14} color="#f87171" />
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
        </div>
      )}

      {/* VIEW 6: MASTER AREA GARMENT */}
      {subTab === 'DEFECT_AREAS' && (
        <div className="timeline-table-card">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertOctagon size={18} color="var(--primary)" /> Daftar Master Area Garment (Tabel `master_defect_areas`)
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                Digunakan sebagai pilihan dropdown area pada lembar pencatatan temuan defect QC dan rework.
              </div>
            </div>
            <span className="sample-id-tag">{defectAreas.length} Area Terdaftar</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="timeline-table">
              <thead>
                <tr>
                  <th style={{ width: 120 }}>ID Area</th>
                  <th>Nama Area Garment</th>
                  <th style={{ width: 150 }}>Kategori Bagian</th>
                  <th>Keterangan / Posisi</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredDefectAreas.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-dim)' }}>
                      {searchQuery ? `Tidak ada area yang cocok dengan kata kunci "${searchQuery}"` : 'Belum ada data master area garment. Klik "Muat Standar Area Garment" atau "Tambah Area Garment".'}
                    </td>
                  </tr>
                ) : (
                  filteredDefectAreas.map(area => (
                    <tr key={area.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--primary)', fontSize: '0.8rem' }}>
                        {area.id}
                      </td>
                      <td>
                        <strong style={{ fontSize: '0.88rem' }}>{area.area_name}</strong>
                      </td>
                      <td>
                        <span 
                          style={{ 
                            fontSize: '0.72rem', 
                            padding: '3px 8px', 
                            borderRadius: 4, 
                            fontWeight: 700,
                            background: area.category === 'ATASAN/TOP' ? 'rgba(56, 189, 248, 0.15)' : area.category === 'BAWAHAN/BOTTOM' ? 'rgba(168, 85, 247, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                            color: area.category === 'ATASAN/TOP' ? 'var(--primary)' : area.category === 'BAWAHAN/BOTTOM' ? '#c084fc' : 'var(--text-dim)'
                          }}
                        >
                          {area.category || 'GENERAL'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {area.description || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                          <button 
                            className="btn-icon" 
                            title="Edit Area"
                            onClick={() => handleOpenDefectAreaModal(area)}
                          >
                            <Edit2 size={14} color="var(--primary)" />
                          </button>
                          <button 
                            className="btn-icon" 
                            title="Hapus Area"
                            onClick={() => {
                              if (window.confirm(`Yakin ingin menghapus area "${area.area_name}"?`)) {
                                onDeleteDefectArea(area.id);
                              }
                            }}
                          >
                            <Trash2 size={14} color="#f87171" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 7: MASTER JENIS DEFECT / CACAT */}
      {subTab === 'DEFECT_TYPES' && (
        <div className="timeline-table-card">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={18} color="var(--accent-rose)" /> Daftar Master Jenis Defect / Cacat (Tabel `master_defect_types`)
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: 2 }}>
                Standar jenis kecacatan garmen untuk evaluasi workmanship QC inspeksi dan investigasi operator sewing.
              </div>
            </div>
            <span className="sample-id-tag">{defectTypes.length} Jenis Defect</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="timeline-table">
              <thead>
                <tr>
                  <th style={{ width: 120 }}>ID Defect</th>
                  <th>Nama Jenis Cacat</th>
                  <th style={{ width: 140 }}>Kategori Proses</th>
                  <th style={{ width: 150 }}>Tingkat Default</th>
                  <th>Keterangan / Penyebab</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredDefectTypes.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-dim)' }}>
                      {searchQuery ? `Tidak ada jenis defect yang cocok dengan kata kunci "${searchQuery}"` : 'Belum ada data master jenis defect. Klik "Muat Standar Jenis Cacat" atau "Tambah Jenis Defect".'}
                    </td>
                  </tr>
                ) : (
                  filteredDefectTypes.map(type => (
                    <tr key={type.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--accent-rose)', fontSize: '0.8rem' }}>
                        {type.id}
                      </td>
                      <td>
                        <strong style={{ fontSize: '0.88rem' }}>{type.defect_name}</strong>
                      </td>
                      <td>
                        <span 
                          style={{ 
                            fontSize: '0.72rem', 
                            padding: '3px 8px', 
                            borderRadius: 4, 
                            fontWeight: 700,
                            background: type.category === 'SEWING' ? 'rgba(245, 158, 11, 0.15)' : type.category === 'FABRIC' ? 'rgba(14, 165, 233, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                            color: type.category === 'SEWING' ? 'var(--accent-amber)' : type.category === 'FABRIC' ? 'var(--primary)' : 'var(--accent-emerald)'
                          }}
                        >
                          {type.category || 'SEWING'}
                        </span>
                      </td>
                      <td>
                        <span 
                          style={{ 
                            fontSize: '0.7rem', 
                            padding: '3px 8px', 
                            borderRadius: 4, 
                            fontWeight: 800,
                            background: type.default_severity === 'CRITICAL' ? 'rgba(239, 68, 68, 0.25)' : type.default_severity === 'MAJOR' ? 'rgba(245, 158, 11, 0.25)' : 'rgba(255, 255, 255, 0.1)',
                            color: type.default_severity === 'CRITICAL' ? '#ef4444' : type.default_severity === 'MAJOR' ? 'var(--accent-amber)' : 'var(--text-main)'
                          }}
                        >
                          {type.default_severity || 'MINOR'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {type.description || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                          <button 
                            className="btn-icon" 
                            title="Edit Jenis Defect"
                            onClick={() => handleOpenDefectTypeModal(type)}
                          >
                            <Edit2 size={14} color="var(--primary)" />
                          </button>
                          <button 
                            className="btn-icon" 
                            title="Hapus Jenis Defect"
                            onClick={() => {
                              if (window.confirm(`Yakin ingin menghapus jenis defect "${type.defect_name}"?`)) {
                                onDeleteDefectType(type.id);
                              }
                            }}
                          >
                            <Trash2 size={14} color="#f87171" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: FORM BUYER */}
      {buyerModalOpen && (
        <div className="modal-overlay" onClick={() => setBuyerModalOpen(false)}>
          <div className="scanner-modal-content" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <Building2 size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                    {editingBuyer ? 'Edit Master Buyer / Brand' : 'Tambah Master Buyer Baru'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    Tersimpan di tabel database `buyers`
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setBuyerModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitBuyer} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formError && (
                <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {formError}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Nama Buyer / Brand: *</label>
                <input 
                  className="form-control" 
                  value={buyerForm.name} 
                  onChange={e => setBuyerForm({ ...buyerForm, name: e.target.value })}
                  placeholder="cth: Uniqlo, Nike, Zara, H&M..."
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label className="form-label">Kode Singkat Brand (Brand Code):</label>
                <input 
                  className="form-control" 
                  value={buyerForm.brand_code} 
                  onChange={e => setBuyerForm({ ...buyerForm, brand_code: e.target.value })}
                  placeholder="cth: UQ, NKE, ZR (opsional)"
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  Jika dikosongkan, otomatis menggunakan 4 huruf awal nama buyer.
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Negara Asal (Country):</label>
                <input 
                  className="form-control" 
                  value={buyerForm.country} 
                  onChange={e => setBuyerForm({ ...buyerForm, country: e.target.value })}
                  placeholder="cth: Jepang, USA, Spanyol, Indonesia..."
                />
              </div>

              <div className="form-group">
                <label className="form-label">Contact Person (PIC):</label>
                <input 
                  className="form-control" 
                  value={buyerForm.contact_person} 
                  onChange={e => setBuyerForm({ ...buyerForm, contact_person: e.target.value })}
                  placeholder="cth: Kenji Sato / Email kontak"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setBuyerModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  <Check size={16} /> {editingBuyer ? 'Simpan Perubahan' : 'Tambahkan Buyer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FORM SAMPLE TYPE */}
      {typeModalOpen && (
        <div className="modal-overlay" onClick={() => setTypeModalOpen(false)}>
          <div className="scanner-modal-content" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <Tag size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                    {editingType ? 'Edit Master Jenis Sample' : 'Tambah Jenis Sample Baru'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    Tersimpan di tabel database `sample_types`
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setTypeModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitType} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formError && (
                <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {formError}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Nama Jenis Sample: *</label>
                <input 
                  className="form-control" 
                  value={typeForm.type_name} 
                  onChange={e => setTypeForm({ ...typeForm, type_name: e.target.value })}
                  placeholder="cth: 1st Fit Sample, Pre-Production (PP), Proto..."
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label className="form-label">Kode Jenis Sample (Type Code):</label>
                <input 
                  className="form-control" 
                  value={typeForm.type_code} 
                  onChange={e => setTypeForm({ ...typeForm, type_code: e.target.value })}
                  placeholder="cth: 1ST_FIT, PP_SAMPLE, PROTO..."
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  Kode identifikasi sistem (otomatis jika dikosongkan).
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Keterangan / Deskripsi:</label>
                <textarea 
                  className="form-control" 
                  rows={3}
                  value={typeForm.description} 
                  onChange={e => setTypeForm({ ...typeForm, description: e.target.value })}
                  placeholder="Deskripsi tahapan atau instruksi khusus untuk jenis sample ini..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setTypeModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  <Check size={16} /> {editingType ? 'Simpan Perubahan' : 'Tambahkan Jenis Sample'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FORM SIZE */}
      {sizeModalOpen && (
        <div className="modal-overlay" onClick={() => setSizeModalOpen(false)}>
          <div className="scanner-modal-content" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <Ruler size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                    {editingSize ? 'Edit Master Ukuran (Size)' : 'Tambah Master Ukuran Baru'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    Tersimpan di tabel database `sizes`
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setSizeModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitSize} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formError && (
                <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {formError}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Nama Ukuran / Size: *</label>
                <input 
                  className="form-control" 
                  value={sizeForm.size_name} 
                  onChange={e => setSizeForm({ ...sizeForm, size_name: e.target.value.toUpperCase() })}
                  placeholder="cth: S, M, L, XL, 32, FREE SIZE..."
                  required
                  autoFocus
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  Ukuran garmen otomatis diformat huruf besar.
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Kategori / Tipe Size:</label>
                <select 
                  className="form-select"
                  value={sizeForm.category}
                  onChange={e => setSizeForm({ ...sizeForm, category: e.target.value })}
                >
                  <option value="Alpha (Atasan/Kaos)">Alpha (Atasan/Kaos: XS, S, M, L, XL, XXL)</option>
                  <option value="Numeric (Bawahan/Celana)">Numeric (Bawahan/Celana: 28, 30, 32, 34, 36)</option>
                  <option value="Kids / Anak">Kids / Anak (2T, 4T, 6, 8, 10)</option>
                  <option value="All Size / Free Size">All Size / Free Size</option>
                  <option value="Custom / Lainnya">Custom / Lainnya</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Urutan Tampilan (Sort Order):</label>
                <input 
                  type="number"
                  min="0"
                  className="form-control" 
                  value={sizeForm.sort_order} 
                  onChange={e => setSizeForm({ ...sizeForm, sort_order: e.target.value })}
                  placeholder="cth: 1, 2, 3..."
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  Angka lebih kecil tampil lebih awal pada dropdown (misal XS=1, S=2, M=3, L=4).
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Keterangan / Spesifikasi (Opsional):</label>
                <input 
                  className="form-control" 
                  value={sizeForm.description} 
                  onChange={e => setSizeForm({ ...sizeForm, description: e.target.value })}
                  placeholder="cth: Lingkar Dada 96-100cm, Waist 32 inch..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setSizeModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  <Check size={16} /> {editingSize ? 'Simpan Perubahan' : 'Tambahkan Size'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FORM PRODUCT ITEM */}
      {productItemModalOpen && (
        <div className="modal-overlay" onClick={() => setProductItemModalOpen(false)}>
          <div className="scanner-modal-content" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <Shirt size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                    {editingProductItem ? 'Edit Master Item / Product' : 'Tambah Master Item / Product Baru'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    Tersimpan di tabel database `product_items`
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setProductItemModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitProductItem} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formError && (
                <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {formError}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Kode Item / Product: *</label>
                <input 
                  className="form-control" 
                  value={productItemForm.item_code} 
                  onChange={e => setProductItemForm({ ...productItemForm, item_code: e.target.value.toUpperCase() })}
                  placeholder="cth: PANT, SHORT, SKIRT, SHIRT, JACKET..."
                  required
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  Kode singkat huruf kapital unik (cth: PANT, SHORT, SKIRT)
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Nama Lengkap Item / Product: *</label>
                <input 
                  className="form-control" 
                  value={productItemForm.item_name} 
                  onChange={e => setProductItemForm({ ...productItemForm, item_name: e.target.value })}
                  placeholder="cth: Pants / Celana Panjang, Skirt / Rok..."
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Kategori Garment:</label>
                <select 
                  className="form-select"
                  value={productItemForm.category}
                  onChange={e => setProductItemForm({ ...productItemForm, category: e.target.value })}
                >
                  <option value="BOTTOM">BOTTOM (Bawahan / Celana / Rok)</option>
                  <option value="TOP">TOP (Atasan / Kaos / Kemeja / Polo)</option>
                  <option value="OUTERWEAR">OUTERWEAR (Jaket / Hoodie / Blazer)</option>
                  <option value="ONE_PIECE">ONE_PIECE (Gaun / Dress / Terusan)</option>
                  <option value="ACCESSORY">ACCESSORY / OTHER (Lainnya)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Keterangan / Spesifikasi (Opsional):</label>
                <input 
                  className="form-control" 
                  value={productItemForm.description} 
                  onChange={e => setProductItemForm({ ...productItemForm, description: e.target.value })}
                  placeholder="cth: Celana panjang formal maupun kasual chinos / denim..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setProductItemModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  <Check size={16} /> {editingProductItem ? 'Simpan Perubahan' : 'Tambahkan Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FORM OPERATOR */}
      {operatorModalOpen && (
        <div className="modal-overlay" onClick={() => setOperatorModalOpen(false)}>
          <div className="scanner-modal-content" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <Users size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                    {editingOperator ? 'Edit Master Operator Jahit' : 'Tambah Operator Jahit Baru'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    Tersimpan di tabel database `operators`
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setOperatorModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitOperator} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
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
                    value={operatorForm.operator_id} 
                    onChange={e => setOperatorForm({ ...operatorForm, operator_id: e.target.value.toUpperCase() })}
                    placeholder="OP-001"
                    required
                    disabled={Boolean(editingOperator)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Nama Lengkap Operator: *</label>
                  <input 
                    className="form-control" 
                    value={operatorForm.name} 
                    onChange={e => setOperatorForm({ ...operatorForm, name: e.target.value })}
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
                    value={operatorForm.skill_level}
                    onChange={e => setOperatorForm({ ...operatorForm, skill_level: e.target.value })}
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
                    value={operatorForm.daily_capacity_minutes} 
                    onChange={e => setOperatorForm({ ...operatorForm, daily_capacity_minutes: parseInt(e.target.value, 10) || 480 })}
                  />
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-dim)' }}>
                    Menit kerja per shift (standar 480 mnt)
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
                    const activeList = (operatorForm.specialties || '')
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
                  value={operatorForm.specialties} 
                  onChange={e => setOperatorForm({ ...operatorForm, specialties: e.target.value })}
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
                    checked={operatorForm.is_available}
                    onChange={e => setOperatorForm({ ...operatorForm, is_available: e.target.checked })}
                  />
                  <span>Status Aktif & Siap Ditugaskan (Available)</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setOperatorModalOpen(false)}>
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

      {/* MODAL: FORM DEFECT AREA */}
      {defectAreaModalOpen && (
        <div className="modal-overlay" onClick={() => setDefectAreaModalOpen(false)}>
          <div className="scanner-modal-content" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <AlertOctagon size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                    {editingDefectArea ? 'Edit Master Area Garment' : 'Tambah Master Area Garment Baru'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    Tersimpan di tabel database `master_defect_areas`
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setDefectAreaModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitDefectArea} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formError && (
                <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {formError}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Nama Area Garment: *</label>
                <input 
                  className="form-control" 
                  value={defectAreaForm.area_name} 
                  onChange={e => setDefectAreaForm({ ...defectAreaForm, area_name: e.target.value })}
                  placeholder="cth: Collar (Kerah), Pocket (Saku), Sleeve..."
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label className="form-label">Kategori Bagian Garmen:</label>
                <select 
                  className="form-select"
                  value={defectAreaForm.category}
                  onChange={e => setDefectAreaForm({ ...defectAreaForm, category: e.target.value })}
                >
                  <option value="GENERAL">GENERAL (Umum / Semua Item)</option>
                  <option value="ATASAN/TOP">ATASAN/TOP (Shirt, Polo, Jacket, Blouse)</option>
                  <option value="BAWAHAN/BOTTOM">BAWAHAN/BOTTOM (Pant, Short, Skirt)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Keterangan / Posisi Area:</label>
                <textarea 
                  className="form-control" 
                  rows={2}
                  value={defectAreaForm.description} 
                  onChange={e => setDefectAreaForm({ ...defectAreaForm, description: e.target.value })}
                  placeholder="Deskripsi spesifik lokasi pada pakaian..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setDefectAreaModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  <Check size={16} /> {editingDefectArea ? 'Simpan Perubahan' : 'Tambahkan Area'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FORM DEFECT TYPE */}
      {defectTypeModalOpen && (
        <div className="modal-overlay" onClick={() => setDefectTypeModalOpen(false)}>
          <div className="scanner-modal-content" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="brand-icon-box" style={{ width: 32, height: 32 }}>
                  <ShieldAlert size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                    {editingDefectType ? 'Edit Master Jenis Defect' : 'Tambah Master Jenis Defect Baru'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    Tersimpan di tabel database `master_defect_types`
                  </div>
                </div>
              </div>
              <button className="close-btn" onClick={() => setDefectTypeModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitDefectType} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formError && (
                <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {formError}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Nama Jenis Cacat: *</label>
                <input 
                  className="form-control" 
                  value={defectTypeForm.defect_name} 
                  onChange={e => setDefectTypeForm({ ...defectTypeForm, defect_name: e.target.value })}
                  placeholder="cth: Skipped Stitch (Jahitan Loncat), Puckering..."
                  required
                  autoFocus
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Kategori Proses:</label>
                  <select 
                    className="form-select"
                    value={defectTypeForm.category}
                    onChange={e => setDefectTypeForm({ ...defectTypeForm, category: e.target.value })}
                  >
                    <option value="SEWING">SEWING (Jahit)</option>
                    <option value="FABRIC">FABRIC (Kain / Material)</option>
                    <option value="FINISHING">FINISHING (Finishing / Cuci)</option>
                    <option value="PATTERN">PATTERN / CUTTING</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Tingkat Keparahan Default:</label>
                  <select 
                    className="form-select"
                    value={defectTypeForm.default_severity}
                    onChange={e => setDefectTypeForm({ ...defectTypeForm, default_severity: e.target.value })}
                  >
                    <option value="MINOR">MINOR</option>
                    <option value="MAJOR">MAJOR</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Keterangan / Penyebab Defect:</label>
                <textarea 
                  className="form-control" 
                  rows={2}
                  value={defectTypeForm.description} 
                  onChange={e => setDefectTypeForm({ ...defectTypeForm, description: e.target.value })}
                  placeholder="Penjelasan kriteria cacat atau penanganannya..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setDefectTypeModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  <Check size={16} /> {editingDefectType ? 'Simpan Perubahan' : 'Tambahkan Defect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
