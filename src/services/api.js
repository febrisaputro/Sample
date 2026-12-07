// API Client connecting React Frontend to SRMS Backend (Vercel Serverless / Express)
import { getAccessToken } from '../lib/supabaseClient';

const API_BASE_URL = (
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
  '/api'
).replace(/\/+$/, '');

async function buildHeaders(extraHeaders = {}, hasBody = false) {
  const headers = { ...extraHeaders };
  if (hasBody && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const token = await getAccessToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchList(path, params = null) {
  try {
    const query = params ? new URLSearchParams(params).toString() : '';
    const headers = await buildHeaders({}, false);
    const res = await fetch(`${API_BASE_URL}${path}${query ? `?${query}` : ''}`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.warn(`[API Warning] ${path}:`, err.message);
    return null;
  }
}

async function sendRequest(path, method, bodyObj = undefined) {
  try {
    const hasBody = bodyObj !== undefined;
    const headers = await buildHeaders({}, hasBody);
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: hasBody ? JSON.stringify(bodyObj) : undefined
    });
    return await res.json();
  } catch (err) {
    console.warn(`[API Warning] ${method} ${path}:`, err.message);
    return { success: false, offline: true, error: err.message };
  }
}

export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, { method: 'GET' });
    if (!res.ok) return { online: false, dbConnected: false };
    const data = await res.json();
    return {
      online: true,
      dbConnected: Boolean(data.database_connected),
      authRequired: Boolean(data.auth_required),
      dialect: data.dialect || 'postgres'
    };
  } catch {
    return { online: false, dbConnected: false };
  }
}

// ---------------- SAMPLE ORDERS ----------------
export const fetchSampleOrders = (params = {}) => fetchList('/sample-orders', params);
export const createSampleOrder = (sampleData) => sendRequest('/sample-orders', 'POST', sampleData);
export const saveBulkSampleOrders = (orders, replaceExisting = false) =>
  sendRequest('/sample-orders/bulk', 'POST', { items: orders, replaceExisting });
export const advanceSampleStage = (sampleId, nextStage, operatorIds = [], notes = '', customDate = null) =>
  sendRequest(`/sample-orders/${sampleId}/stage`, 'PUT', { nextStage, operator_ids: operatorIds, notes, custom_date: customDate });
export const holdSampleOrder = (sampleId, reason, customDate = null) =>
  sendRequest(`/sample-orders/${sampleId}/hold`, 'PUT', { reason, custom_date: customDate });
export const resumeSampleOrder = (sampleId, notes = '', customDate = null) =>
  sendRequest(`/sample-orders/${sampleId}/resume`, 'PUT', { notes, custom_date: customDate });
export const cancelSampleOrder = (sampleId, reason, customDate = null) =>
  sendRequest(`/sample-orders/${sampleId}/cancel`, 'PUT', { reason, custom_date: customDate });
export const deleteSampleOrder = (sampleId) => sendRequest(`/sample-orders/${sampleId}`, 'DELETE');
export const sendScanEvent = (barcode, targetStage = '', operatorId = '', notes = '') =>
  sendRequest('/scan', 'POST', { barcode, targetStage, operatorId, notes });
export const updateMaterialReadiness = (sampleId, updates) =>
  sendRequest(`/sample-orders/${sampleId}/materials`, 'PUT', updates);
export const updateAutoPlanning = (sampleId, planningUpdates) =>
  sendRequest(`/sample-orders/${sampleId}/planning`, 'PUT', planningUpdates);
export const syncForecastPcd = (forecastItems) =>
  sendRequest('/sample-orders/sync-forecast-pcd', 'POST', { items: forecastItems });
export const updateSampleOrderActuals = (sampleId, actuals) =>
  sendRequest(`/sample-orders/${sampleId}/actuals`, 'PUT', actuals);

// ---------------- MASTER BUYERS ----------------
export const fetchBuyers = () => fetchList('/buyers');
export const createBuyer = (buyerData) => sendRequest('/buyers', 'POST', buyerData);
export const updateBuyer = (id, buyerData) => sendRequest(`/buyers/${id}`, 'PUT', buyerData);
export const deleteBuyer = (id) => sendRequest(`/buyers/${id}`, 'DELETE');
export const seedDefaultBuyers = () => sendRequest('/buyers/seed-default', 'POST', {});

// ---------------- MASTER JENIS SAMPLE (SAMPLE TYPES) ----------------
export const fetchSampleTypes = () => fetchList('/sample-types');
export const createSampleType = (typeData) => sendRequest('/sample-types', 'POST', typeData);
export const updateSampleType = (id, typeData) => sendRequest(`/sample-types/${id}`, 'PUT', typeData);
export const deleteSampleType = (id) => sendRequest(`/sample-types/${id}`, 'DELETE');
export const seedDefaultSampleTypes = () => sendRequest('/sample-types/seed-default', 'POST', {});

// ---------------- MASTER UKURAN / SIZES ----------------
export const fetchSizes = () => fetchList('/sizes');
export const createSize = (sizeData) => sendRequest('/sizes', 'POST', sizeData);
export const updateSize = (id, sizeData) => sendRequest(`/sizes/${id}`, 'PUT', sizeData);
export const deleteSize = (id) => sendRequest(`/sizes/${id}`, 'DELETE');
export const seedDefaultSizes = () => sendRequest('/sizes/seed-defaults', 'POST');

// ---------------- MASTER ITEM / PRODUCT ----------------
export const fetchProductItems = () => fetchList('/product-items');
export const createProductItem = (itemData) => sendRequest('/product-items', 'POST', itemData);
export const updateProductItem = (id, itemData) => sendRequest(`/product-items/${id}`, 'PUT', itemData);
export const deleteProductItem = (id) => sendRequest(`/product-items/${id}`, 'DELETE');
export const seedDefaultProductItems = () => sendRequest('/product-items/seed', 'POST');

// ---------------- OPERATORS ----------------
export const fetchOperators = () => fetchList('/operators');
export const createOperator = (operatorData) => sendRequest('/operators', 'POST', operatorData);
export const updateOperator = (id, operatorData) => sendRequest(`/operators/${id}`, 'PUT', operatorData);
export const deleteOperator = (id) => sendRequest(`/operators/${id}`, 'DELETE');
export const seedDefaultOperators = () => sendRequest('/operators/seed', 'POST');
export const updateOperatorAvailability = (operatorId, isAvailable) =>
  sendRequest(`/operators/${operatorId}/availability`, 'PUT', { is_available: isAvailable });

// ---------------- SCAN LOGS & QC ----------------
export const fetchScanLogs = (params = {}) => fetchList('/scan-logs', params);
export const fetchQcInspections = () => fetchList('/qc/inspections');
export const saveQcInspection = (inspectionData) => sendRequest('/qc/inspections', 'POST', inspectionData);

// ---------------- MASTER HARI LIBUR (COMPANY HOLIDAYS) ----------------
export const fetchHolidays = () => fetchList('/holidays');
export const createHoliday = (holidayData) => sendRequest('/holidays', 'POST', holidayData);
export const deleteHoliday = (id) => sendRequest(`/holidays/${id}`, 'DELETE');
export const seedDefaultHolidays = () => sendRequest('/holidays/seed', 'POST');

// ---------------- MASTER AREA GARMENT (DEFECT AREAS) ----------------
export const fetchDefectAreas = () => fetchList('/defect-areas');
export const createDefectArea = (areaData) => sendRequest('/defect-areas', 'POST', areaData);
export const updateDefectArea = (id, areaData) => sendRequest(`/defect-areas/${id}`, 'PUT', areaData);
export const deleteDefectArea = (id) => sendRequest(`/defect-areas/${id}`, 'DELETE');
export const seedDefaultDefectAreas = () => sendRequest('/defect-areas/seed-default', 'POST');

// ---------------- MASTER JENIS DEFECT / CACAT ----------------
export const fetchDefectTypes = () => fetchList('/defect-types');
export const createDefectType = (typeData) => sendRequest('/defect-types', 'POST', typeData);
export const updateDefectType = (id, typeData) => sendRequest(`/defect-types/${id}`, 'PUT', typeData);
export const deleteDefectType = (id) => sendRequest(`/defect-types/${id}`, 'DELETE');
export const seedDefaultDefectTypes = () => sendRequest('/defect-types/seed-default', 'POST');

// ---------------- PRE-PRODUCTION FOLLOW UP ----------------
export const fetchPreProductionOrders = () => fetchList('/pre-production');
export const saveBulkPreProductionOrders = (items, replaceExisting = false) =>
  sendRequest('/pre-production/bulk', 'POST', { items, replaceExisting });
export const createPreProductionOrder = (orderData) => sendRequest('/pre-production', 'POST', orderData);
export const updatePreProductionOrder = (id, orderData) => sendRequest(`/pre-production/${id}`, 'PUT', orderData);
export const deletePreProductionOrder = (id) => sendRequest(`/pre-production/${id}`, 'DELETE');
export const clearPreProductionOrders = () => sendRequest('/pre-production', 'DELETE');

// ---------------- BUYER FEEDBACKS ----------------
export const fetchBuyerFeedbacks = (params = {}) => fetchList('/buyer-feedbacks', params);
export const createBuyerFeedback = (feedbackData) => sendRequest('/buyer-feedbacks', 'POST', feedbackData);
export const updateBuyerFeedback = (id, feedbackData) => sendRequest(`/buyer-feedbacks/${id}`, 'PUT', feedbackData);
export const deleteBuyerFeedback = (id) => sendRequest(`/buyer-feedbacks/${id}`, 'DELETE');
