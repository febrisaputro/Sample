// Utility for Factory Working Days (Monday - Friday), Holidays, and Operator-Capacity Auto-Planning

export const DEFAULT_SEWING_PRODUCTIVITY = 0.8;

/**
 * Format a Date object to YYYY-MM-DD in local time
 */
export function formatDateKey(d) {
  if (!d) return '';
  if (typeof d === 'string') {
    return d.split('T')[0];
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Sanitize optional date string (returns YYYY-MM-DD or null if empty/invalid placeholder)
 */
export function cleanPlanDateStr(val) {
  if (!val && val !== 0) return null;
  if (val instanceof Date) {
    return isNaN(val.getTime()) ? null : formatDateKey(val);
  }
  const s = String(val).trim();
  if (!s) return null;
  if (['n', 'no', 'none', '-', 'na', 'n/a', 'null', 'undefined', 'tidak', 'nihil', 'kosong'].includes(s.toLowerCase())) {
    return null;
  }
  const datePart = s.split('T')[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return null;
  return datePart;
}

/**
 * Parse a YYYY-MM-DD string into a Date object at local 00:00:00
 */
export function parseDate(dateStr) {
  if (!dateStr) return new Date();
  if (dateStr instanceof Date) return new Date(dateStr.getTime());
  const clean = String(dateStr).split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3) {
    return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  }
  return new Date(dateStr);
}

/**
 * Checks if an operator record is available (handles boolean false AND MySQL TINYINT 0)
 */
export function isOperatorAvailable(op) {
  if (!op) return false;
  if (op.is_available === false || op.is_available === 0 || op.is_available === '0') {
    return false;
  }
  return true;
}

/**
 * Extract assigned operator names & metadata from a sample order record
 * (supports `operator_assignments`, `operator_name`, and resolves operator_id via `operatorsList`).
 */
export function extractSampleOperatorNames(sample, operatorsList = []) {
  if (!sample) return { names: [], count: 0, assignments: [] };

  const nullishTokens = new Set(['', '-', 'none', 'na', 'n/a', 'null', 'undefined', 'tidak', 'nihil', 'kosong']);
  const opById = new Map();
  const opByNameLower = new Map();
  if (Array.isArray(operatorsList)) {
    for (const op of operatorsList) {
      if (!op) continue;
      const idKey = String(op.operator_id || op.id || '').trim().toLowerCase();
      const nameVal = String(op.name || op.operator_name || '').trim();
      if (idKey) opById.set(idKey, op);
      if (nameVal) opByNameLower.set(nameVal.toLowerCase(), op);
    }
  }

  const seenLower = new Set();
  const names = [];
  const assignments = [];

  const addEntry = (rawName, rawId = null) => {
    const idStr = rawId ? String(rawId).trim() : '';
    let resolvedOp = idStr ? opById.get(idStr.toLowerCase()) : null;
    let cleanName = String(rawName || '').trim();

    if (!resolvedOp && cleanName) {
      resolvedOp = opById.get(cleanName.toLowerCase()) || opByNameLower.get(cleanName.toLowerCase()) || null;
    }

    if (resolvedOp) {
      cleanName = String(resolvedOp.name || resolvedOp.operator_name || cleanName).trim();
    }

    if (!cleanName || nullishTokens.has(cleanName.toLowerCase())) return;
    const dedupKey = cleanName.toLowerCase();
    if (seenLower.has(dedupKey)) return;
    seenLower.add(dedupKey);

    names.push(cleanName);
    assignments.push({
      operator_id: resolvedOp?.operator_id || resolvedOp?.id || idStr || null,
      name: cleanName,
      operator_name: cleanName
    });
  };

  let rawAssignments = sample.operator_assignments;
  if (typeof rawAssignments === 'string') {
    try {
      rawAssignments = JSON.parse(rawAssignments);
    } catch {
      rawAssignments = [];
    }
  }
  if (Array.isArray(rawAssignments)) {
    for (const entry of rawAssignments) {
      if (!entry) continue;
      if (typeof entry === 'string') {
        entry.split(/[,;/&]+/).forEach(part => addEntry(part));
      } else if (typeof entry === 'object') {
        const entryName = entry.operator_name || entry.name || '';
        const entryId = entry.operator_id || entry.id || null;
        if (entryName && /[,;/&]/.test(entryName)) {
          entryName.split(/[,;/&]+/).forEach(part => addEntry(part));
        } else {
          addEntry(entryName || entryId, entryId);
        }
      }
    }
  }

  const rawOpName = sample.operator_name;
  if (rawOpName && typeof rawOpName === 'string') {
    rawOpName.split(/[,;/&]+/).forEach(part => addEntry(part));
  }

  return {
    names,
    count: names.length,
    assignments
  };
}

/**
 * Count available operators from operators list
 */
export function getAvailableOperatorsCount(operators = []) {
  if (!Array.isArray(operators) || operators.length === 0) return 0;
  return operators.filter(isOperatorAvailable).length;
}

/**
 * Effective daily operator capacity for auto-planning (minimum 1 so scheduling always terminates)
 */
export function getEffectiveOperatorCapacity(operators = []) {
  if (!Array.isArray(operators) || operators.length === 0) return 1;
  const available = getAvailableOperatorsCount(operators);
  return Math.max(1, available);
}

/**
 * Helper: Detect whether a sample order is still active / pending submission to buyer
 */
export function isSamplePendingSubmit(sample) {
  if (!sample) return false;

  // 1. Cek actual_submit / actual_sample_submit (dari Table B atau Excel kolom Sending Actual)
  const actSubmit = sample.actual_submit || sample.actual_sample_submit;
  if (actSubmit && actSubmit !== '-' && actSubmit !== 'null' && String(actSubmit).trim() !== '') {
    return false; // Sudah dikirim
  }

  // 2. Cek actual_complete (dari Excel kolom ACTUAL COMPLETE)
  const actComplete = sample.actual_complete;
  if (actComplete && actComplete !== '-' && actComplete !== 'null' && String(actComplete).trim() !== '') {
    return false; // Sudah selesai / dikirim
  }

  // 3. Cek status COMPLETED / CANCELLED
  const st = String(sample.status || sample.status_sample || '').toUpperCase();
  if (st === 'COMPLETED' || st === 'CANCELLED') {
    return false; // Sudah berstatus selesai
  }

  return true; // Belum kirim / submit
}

/**
 * Checks if a date falls on weekend (Saturday = 6, Sunday = 0)
 */
export function isWeekend(date) {
  const d = parseDate(date);
  const day = d.getDay();
  return day === 0 || day === 6;
}

/**
 * Checks if a date is in the company holiday list
 */
export function getHolidayInfo(date, holidaysList = []) {
  const dateKey = formatDateKey(date);
  return holidaysList.find(h => {
    const hKey = formatDateKey(h.holiday_date);
    return hKey === dateKey;
  }) || null;
}

/**
 * Checks if date is a working day (Not weekend AND not holiday)
 */
export function isWorkingDay(date, holidaysList = []) {
  if (isWeekend(date)) return false;
  if (getHolidayInfo(date, holidaysList)) return false;
  return true;
}

/**
 * If the given date is a weekend or holiday, advance to the nearest next working day
 */
export function getNextWorkingDay(startDate, holidaysList = []) {
  let curr = parseDate(startDate);
  while (!isWorkingDay(curr, holidaysList)) {
    curr.setDate(curr.getDate() + 1);
  }
  return formatDateKey(curr);
}

/**
 * Add N working days to a start date, skipping weekends and holidays.
 * @param {string|Date} startDate 
 * @param {number} daysToAdd Number of working days to advance (can be 0)
 * @param {Array} holidaysList List of company holidays
 * @returns {string} YYYY-MM-DD date string
 */
export function addWorkingDays(startDate, daysToAdd, holidaysList = []) {
  let curr = parseDate(startDate);
  
  // Ensure we start on a valid working day
  while (!isWorkingDay(curr, holidaysList)) {
    curr.setDate(curr.getDate() + 1);
  }

  let count = 0;
  while (count < daysToAdd) {
    curr.setDate(curr.getDate() + 1);
    if (isWorkingDay(curr, holidaysList)) {
      count++;
    }
  }

  return formatDateKey(curr);
}

/**
 * Subtract N working days from a date, skipping weekends and holidays.
 * @param {string|Date} startDate 
 * @param {number} daysToSubtract Number of working days to subtract (can be 0)
 * @param {Array} holidaysList List of company holidays
 * @returns {string} YYYY-MM-DD date string
 */
export function subtractWorkingDays(startDate, daysToSubtract, holidaysList = []) {
  if (!startDate) return '';
  let curr = parseDate(startDate);
  
  // Ensure we start on a valid working day
  while (!isWorkingDay(curr, holidaysList)) {
    curr.setDate(curr.getDate() - 1);
  }

  let count = 0;
  while (count < daysToSubtract) {
    curr.setDate(curr.getDate() - 1);
    if (isWorkingDay(curr, holidaysList)) {
      count++;
    }
  }

  return formatDateKey(curr);
}

/**
 * Count the number of working days between two dates (inclusive)
 */
export function countWorkingDays(startDateStr, endDateStr, holidaysList = []) {
  if (!startDateStr || !endDateStr) return 0;
  let curr = parseDate(startDateStr);
  const end = parseDate(endDateStr);
  if (curr > end) return 0;

  let count = 0;
  while (curr <= end) {
    if (isWorkingDay(curr, holidaysList)) {
      count++;
    }
    curr.setDate(curr.getDate() + 1);
  }
  return count;
}

/**
 * Internal fast cached working-day stepper for multi-sample fleet scheduling
 */
function createFastWorkingDayStepper(holidaysList = []) {
  const holidaySet = new Set(
    (holidaysList || [])
      .map(h => formatDateKey(h?.holiday_date))
      .filter(Boolean)
  );
  const snapCache = new Map();
  const nextCache = new Map();

  const isWorkDayDate = (d) => {
    const dow = d.getDay();
    if (dow === 0 || dow === 6) return false;
    return !holidaySet.has(formatDateKey(d));
  };

  const snapToWorkingDay = (dateStr) => {
    const key = formatDateKey(dateStr);
    if (snapCache.has(key)) return snapCache.get(key);
    const curr = parseDate(key);
    while (!isWorkDayDate(curr)) {
      curr.setDate(curr.getDate() + 1);
    }
    const res = formatDateKey(curr);
    snapCache.set(key, res);
    return res;
  };

  const stepOneWorkingDay = (workDayKey) => {
    if (nextCache.has(workDayKey)) return nextCache.get(workDayKey);
    const curr = parseDate(workDayKey);
    curr.setDate(curr.getDate() + 1);
    while (!isWorkDayDate(curr)) {
      curr.setDate(curr.getDate() + 1);
    }
    const res = formatDateKey(curr);
    nextCache.set(workDayKey, res);
    return res;
  };

  const addWorkDaysFast = (startDateStr, daysToAdd) => {
    let curr = snapToWorkingDay(startDateStr);
    for (let i = 0; i < daysToAdd; i++) {
      curr = stepOneWorkingDay(curr);
    }
    return curr;
  };

  const countWorkDaysFast = (startDateStr, endDateStr) => {
    if (!startDateStr || !endDateStr) return 0;
    let curr = snapToWorkingDay(startDateStr);
    const end = formatDateKey(endDateStr);
    if (curr > end) return 0;
    let count = 0;
    while (curr <= end) {
      count++;
      curr = stepOneWorkingDay(curr);
    }
    return count;
  };

  return {
    snapToWorkingDay,
    stepOneWorkingDay,
    addWorkDaysFast,
    countWorkDaysFast
  };
}

/**
 * Calculate the complete Lead Time Schedule for a single Sample Order according to SRMS rules:
 * 1. Plan Material: Hari yang sama saat order diterima
 * 2. Plan Pattern Preparation: +1 hari kerja setelah order diterima
 * 3. Plan Cutting: Di hari yang sama dengan Pattern Preparation
 * 4. Plan Sewing Start:
 *    - Jika kolom Setting Start (`setting_start_date`) diisi: langsung mengikuti tanggal Setting Start (hari kerja)
 *    - Jika kosong (default): +1 hari kerja setelah Cutting (atau `options.overrideSewingStartDate` hasil pergeseran kapasitas operator)
 *    - Durasi jahit: Default 4 hari kerja atau Qty / (Op * Prod)
 *    - Plan Sewing Finish: Hari jahit ke-N
 * 5. Garment Non-Washing:
 *    - Plan Kirim Sample: +1 hari kerja setelah Sewing Finish
 * 6. Garment Washing:
 *    - Plan Kirim Washing: +1 hari kerja setelah Sewing Finish (Hari 1)
 *    - Plan Terima Washing: 2 hari kerja setelah kirim (Hari 3 siklus washing)
 *    - Plan Kirim Sample: +1 hari kerja setelah Terima Washing
 */
export function calculateSampleSchedule(sample, holidaysList = [], options = {}) {
  const stepper = options._stepper || createFastWorkingDayStepper(holidaysList);
  const today = formatDateKey(new Date());
  const initialDateStr = cleanPlanDateStr(sample.received_sr_date || sample.received_sr) ||
    (sample.created_at ? String(sample.created_at).split('T')[0] : today);
  
  // Start on working day
  const orderReceivedDate = stepper.snapToWorkingDay(initialDateStr);

  // 1. Material Ready (hari yang sama)
  const materialDate = orderReceivedDate;

  // 2. Pattern Preparation Ready (+1 hari kerja)
  const patternDate = stepper.addWorkDaysFast(orderReceivedDate, 1);

  // 3. Cutting (dihari yang sama dengan pattern preparation)
  const cuttingDate = patternDate;

  // 4. Default Sewing Start (+1 hari kerja setelah cutting)
  const defaultSewingStartDate = stepper.addWorkDaysFast(cuttingDate, 1);

  // Check manual Setting Start column (`setting_start_date`) or fallback to Actual Sewing Start (`actual_sewing_start`)
  const manualSettingStart = cleanPlanDateStr(sample.setting_start_date);
  const actualSewingStart = cleanPlanDateStr(sample.actual_sewing_start);
  const customSettingStart = manualSettingStart || actualSewingStart;
  const hasCustomStart = Boolean(customSettingStart);
  const isActualStart = Boolean(actualSewingStart && (!manualSettingStart || manualSettingStart === actualSewingStart));

  let sewingStartDate;
  if (options.overrideSewingStartDate) {
    sewingStartDate = stepper.snapToWorkingDay(options.overrideSewingStartDate);
  } else if (hasCustomStart) {
    sewingStartDate = stepper.snapToWorkingDay(customSettingStart);
  } else {
    sewingStartDate = defaultSewingStartDate;
  }

  // Sewing Duration & Assigned Operator calculation
  const qty = Number(sample.qty) || 1;
  const assignedOpInfo = extractSampleOperatorNames(sample);
  const rawOps = Number(sample.sewing_operators || sample.allocated_operators || assignedOpInfo.count || 1);
  const useCustom = Boolean(sample.use_custom_sewing);
  const sewingProd = useCustom
    ? Number(sample.sewing_productivity || sample.target_productivity_per_op_day || DEFAULT_SEWING_PRODUCTIVITY)
    : DEFAULT_SEWING_PRODUCTIVITY;
  
  let sewingDurationDays = 4; // Default 4 hari kerja
  let sewingOps = 1;          // Default 1 operator
  
  if (useCustom) {
    sewingOps = Math.max(1, rawOps);
    sewingDurationDays = Math.max(1, Math.ceil(qty / (sewingOps * sewingProd)));
  } else {
    // Jika sample sudah memiliki operator pada tabel sample_orders, gunakan jumlah operator ter-assign (min 1)
    sewingOps = assignedOpInfo.count > 0 ? assignedOpInfo.count : 1;
    sewingDurationDays = sample.sewing_lead_time_days ? Number(sample.sewing_lead_time_days) : 4;
  }

  // Sewing Finish (Day 1 is sewingStartDate, so add sewingDurationDays - 1)
  const sewingFinishDate = stepper.addWorkDaysFast(sewingStartDate, Math.max(0, sewingDurationDays - 1));

  // 5 & 6. Washing vs Non-Washing
  const hasWashing = Boolean(sample.has_washing !== undefined ? sample.has_washing : sample.washing);
  let washingSendDate = null;
  let washingReceiveDate = null;
  let deliveryDate = null;

  if (hasWashing) {
    // Hari 1: Kirim ke washing (+1 hari kerja setelah sewing finish)
    washingSendDate = stepper.addWorkDaysFast(sewingFinishDate, 1);
    // Hari 3: Terima kembali dari washing (+2 hari kerja dari hari kirim)
    washingReceiveDate = stepper.addWorkDaysFast(washingSendDate, 2);
    // Kirim sample ke buyer: +1 hari kerja setelah terima dari washing
    deliveryDate = stepper.addWorkDaysFast(washingReceiveDate, 1);
  } else {
    // Non-washing: Kirim sample ke buyer (+1 hari kerja setelah sewing finish)
    deliveryDate = stepper.addWorkDaysFast(sewingFinishDate, 1);
  }

  // Capacity shift metadata
  const isShiftedByCapacity = !hasCustomStart && sewingStartDate > defaultSewingStartDate;
  const shiftedWorkingDays = isShiftedByCapacity
    ? Math.max(0, stepper.countWorkDaysFast(defaultSewingStartDate, sewingStartDate) - 1)
    : 0;

  // Target deadline and risk calculation
  const effectiveTarget = cleanPlanDateStr(sample.target_submit_due_date) || cleanPlanDateStr(sample.pcd_date) || null;
  const isDelayed = Boolean(effectiveTarget && deliveryDate > effectiveTarget);
  const isAtRisk = Boolean(effectiveTarget && deliveryDate === effectiveTarget);

  const earliestMilestone = sewingStartDate < orderReceivedDate ? sewingStartDate : orderReceivedDate;
  const totalWorkingDays = stepper.countWorkDaysFast(earliestMilestone, deliveryDate);

  return {
    orderReceivedDate,
    materialDate,
    patternDate,
    cuttingDate,
    defaultSewingStartDate,
    settingStartDate: customSettingStart,
    manualSettingStart,
    actualSewingStart,
    hasCustomStart,
    isActualStart,
    sewingStartDate,
    sewingDurationDays,
    sewingFinishDate,
    sewingOps,
    sewingProd,
    useCustom,
    assignedOperators: assignedOpInfo.names,
    assignedOperatorCount: assignedOpInfo.count,
    hasWashing,
    washingSendDate,
    washingReceiveDate,
    deliveryDate,
    finishDate: deliveryDate,
    effectiveTarget,
    isDelayed,
    isAtRisk,
    isShiftedByCapacity,
    shiftedWorkingDays,
    totalWorkingDays,
    riskStatus: isDelayed ? 'DELAYED' : (isAtRisk ? 'AT_RISK' : 'SAFE_ON_TIME')
  };
}

/**
 * Calculate capacity-aware schedules across all sample orders:
 * - Orders WITH `setting_start_date` filled follow `setting_start_date` directly for `SEW` start and reserve operator capacity first.
 * - Orders WITHOUT `setting_start_date` follow default start (`cuttingDate + 1 working day`), checking daily available operators (`totalCapacity`);
 *   if available operators on any day in the sewing window are insufficient, `SEW` shifts to the next working day (`geser ke hari kerja berikutnya`).
 * - Completed / already-submitted orders do not consume active operator capacity.
 *
 * @param {Array} sampleOrders All sample orders
 * @param {Array} holidaysList Company holidays list
 * @param {number} totalCapacity Maximum available operators per working day
 * @returns {Object} { schedulesMap, dailyAllocated, maxOps }
 */
export function calculateFleetSampleSchedules(sampleOrders = [], holidaysList = [], totalCapacity = 1) {
  const stepper = createFastWorkingDayStepper(holidaysList);
  const maxOps = Math.max(1, Number(totalCapacity) || 1);
  const schedulesMap = {};
  const dailyAllocated = {};

  if (!Array.isArray(sampleOrders) || sampleOrders.length === 0) {
    return { schedulesMap, dailyAllocated, maxOps };
  }

  const reserveLoad = (startWorkDay, durationDays, ops) => {
    let curr = startWorkDay;
    for (let i = 0; i < durationDays; i++) {
      dailyAllocated[curr] = (dailyAllocated[curr] || 0) + ops;
      if (i < durationDays - 1) {
        curr = stepper.stepOneWorkingDay(curr);
      }
    }
  };

  const canFitAt = (candidateStart, durationDays, neededOps) => {
    let curr = candidateStart;
    for (let i = 0; i < durationDays; i++) {
      const currentLoad = dailyAllocated[curr] || 0;
      if (neededOps > maxOps) {
        // Safeguard when single sample's configured ops exceed factory total: place on completely free working days
        if (currentLoad > 0) return false;
      } else {
        if (currentLoad + neededOps > maxOps) return false;
      }
      if (i < durationDays - 1) {
        curr = stepper.stepOneWorkingDay(curr);
      }
    }
    return true;
  };

  const pendingSamples = [];
  const completedSamples = [];

  for (const sample of sampleOrders) {
    if (!sample) continue;
    if (isSamplePendingSubmit(sample)) {
      pendingSamples.push(sample);
    } else {
      completedSamples.push(sample);
    }
  }

  // Separate pending samples into manual Setting Start vs default Auto Start
  const manualStartSamples = [];
  const autoStartSamples = [];
  const baseSchedCache = {};

  for (const sample of pendingSamples) {
    const baseSched = calculateSampleSchedule(sample, holidaysList, { _stepper: stepper });
    baseSchedCache[sample.sample_id] = baseSched;
    if (baseSched.hasCustomStart) {
      manualStartSamples.push(sample);
    } else {
      autoStartSamples.push(sample);
    }
  }

  // Phase 1: Schedule samples with manual Setting Start first & reserve their operator slots
  for (const sample of manualStartSamples) {
    const sched = baseSchedCache[sample.sample_id];
    schedulesMap[sample.sample_id] = sched;
    reserveLoad(sched.sewingStartDate, sched.sewingDurationDays, sched.sewingOps);
  }

  // Phase 2: Sort auto-planned samples chronologically by default start -> priority -> entry order -> sample_id
  const sortedAuto = [...autoStartSamples].sort((a, b) => {
    const schedA = baseSchedCache[a.sample_id];
    const schedB = baseSchedCache[b.sample_id];
    if (schedA.defaultSewingStartDate !== schedB.defaultSewingStartDate) {
      return schedA.defaultSewingStartDate.localeCompare(schedB.defaultSewingStartDate);
    }
    const prioA = Number(a.md_priority_level) || 2;
    const prioB = Number(b.md_priority_level) || 2;
    if (prioA !== prioB) return prioA - prioB;

    const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
    if (timeA !== timeB && !isNaN(timeA) && !isNaN(timeB)) {
      return timeA - timeB;
    }

    return String(a.sample_id || '').localeCompare(String(b.sample_id || ''), undefined, { numeric: true });
  });

  // Allocate each auto-planned sample into the earliest working day with sufficient available operators
  for (const sample of sortedAuto) {
    const baseSched = baseSchedCache[sample.sample_id];
    let candidateStart = baseSched.defaultSewingStartDate;
    const durationDays = baseSched.sewingDurationDays;
    const neededOps = baseSched.sewingOps;

    let safety = 0;
    while (!canFitAt(candidateStart, durationDays, neededOps) && safety < 2500) {
      candidateStart = stepper.stepOneWorkingDay(candidateStart);
      safety++;
    }

    const finalSched = candidateStart === baseSched.defaultSewingStartDate
      ? baseSched
      : calculateSampleSchedule(sample, holidaysList, {
          _stepper: stepper,
          overrideSewingStartDate: candidateStart
        });

    schedulesMap[sample.sample_id] = finalSched;
    reserveLoad(finalSched.sewingStartDate, finalSched.sewingDurationDays, finalSched.sewingOps);
  }

  // Phase 3: Compute schedules for already submitted/completed samples without occupying active operators
  for (const sample of completedSamples) {
    const savedStart =
      cleanPlanDateStr(sample.setting_start_date) ||
      cleanPlanDateStr(sample.actual_sewing_start) ||
      cleanPlanDateStr(sample.plan_sewing_start);
    schedulesMap[sample.sample_id] = calculateSampleSchedule(sample, holidaysList, {
      _stepper: stepper,
      overrideSewingStartDate: savedStart || undefined
    });
  }

  return {
    schedulesMap,
    dailyAllocated,
    maxOps
  };
}

/**
 * Enrich a sample object (and nested sample_order_detail if present) with calculated plan milestone fields
 */
export function applyScheduleToSampleObject(sample, schedule) {
  if (!sample || !schedule) return sample;
  const planFields = {
    setting_start_date: schedule.settingStartDate || null,
    plan_pattern_ready: schedule.patternDate,
    plan_pattern_date: schedule.patternDate,
    plan_cutting: schedule.cuttingDate,
    plan_cutting_date: schedule.cuttingDate,
    plan_sewing_start: schedule.sewingStartDate,
    plan_sewing_finish: schedule.sewingFinishDate,
    plan_washing_send: schedule.washingSendDate,
    plan_washing_receive: schedule.washingReceiveDate,
    plan_qc_date: schedule.washingReceiveDate || schedule.sewingFinishDate,
    plan_delivery_date: schedule.deliveryDate,
    planned_start_date: schedule.sewingStartDate,
    estimated_finish_date: schedule.deliveryDate,
    pcd_risk_status: schedule.riskStatus,
    sewing_operators: schedule.sewingOps,
    sewing_productivity: schedule.sewingProd,
    sewing_lead_time_days: schedule.sewingDurationDays,
    allocated_operators: schedule.sewingOps,
    calculated_require_days: schedule.sewingDurationDays
  };

  const enriched = {
    ...sample,
    ...planFields
  };

  if (sample.sample_order_detail) {
    enriched.sample_order_detail = {
      ...sample.sample_order_detail,
      ...planFields
    };
  }

  return enriched;
}

/**
 * Compute capacity-aware schedule for a single newly entered sample order against existing orders & available operators
 */
export function enrichNewSampleWithAutoPlan(newSample, existingSampleOrders = [], operators = [], holidaysList = []) {
  if (!newSample) return newSample;
  const capacity = getEffectiveOperatorCapacity(operators);
  const combined = [...existingSampleOrders.filter(s => s.sample_id !== newSample.sample_id), newSample];
  const { schedulesMap } = calculateFleetSampleSchedules(combined, holidaysList, capacity);
  const sched = schedulesMap[newSample.sample_id] || calculateSampleSchedule(newSample, holidaysList);
  return applyScheduleToSampleObject(newSample, sched);
}

/**
 * Compute capacity-aware schedules for bulk newly uploaded sample orders against existing orders & available operators
 */
export function enrichBulkSamplesWithAutoPlan(newSamples = [], existingSampleOrders = [], operators = [], holidaysList = []) {
  if (!Array.isArray(newSamples) || newSamples.length === 0) return [];
  const capacity = getEffectiveOperatorCapacity(operators);
  const newIds = new Set(newSamples.map(s => s.sample_id));
  const combined = [
    ...existingSampleOrders.filter(s => !newIds.has(s.sample_id)),
    ...newSamples
  ];
  const { schedulesMap } = calculateFleetSampleSchedules(combined, holidaysList, capacity);
  return newSamples.map(sample => {
    if (!isSamplePendingSubmit(sample)) return sample;
    const sched = schedulesMap[sample.sample_id] || calculateSampleSchedule(sample, holidaysList);
    return applyScheduleToSampleObject(sample, sched);
  });
}

/**
 * Calculate daily operator allocation across sample orders.
 * Uses capacity-aware fleet schedules (or precomputed schedulesMap) so daily loads match Gantt SEW bars.
 * @param {Array} sampleOrders 
 * @param {Array} workingDays Array of day objects { dateKey, ... }
 * @param {Array} holidaysList 
 * @param {number} totalCapacity Maximum available operators
 * @param {Object|null} precomputedSchedulesMap Optional map of sample_id -> schedule
 * @returns {Object} { dailyLoads, overAllocatedDates, hasOverAllocation, totalOverAllocatedDays }
 */
export function calculateDailyOperatorLoad(
  sampleOrders = [],
  workingDays = [],
  holidaysList = [],
  totalCapacity = 1,
  precomputedSchedulesMap = null
) {
  const dailyLoads = {};
  const maxOps = Math.max(1, totalCapacity);
  const overAllocatedDates = [];

  const schedulesMap = precomputedSchedulesMap ||
    calculateFleetSampleSchedules(sampleOrders, holidaysList, maxOps).schedulesMap;

  // Initialize all working days in range with 0 allocation
  for (const day of workingDays) {
    dailyLoads[day.dateKey] = {
      dateKey: day.dateKey,
      allocatedOps: 0,
      maxOps,
      isOverAllocated: false,
      samples: []
    };
  }

  // Iterate over each sample order
  for (const sample of sampleOrders) {
    const sched = schedulesMap[sample.sample_id] || calculateSampleSchedule(sample, holidaysList);
    const sampleOps = sched.sewingOps; // 1 if default, custom if formula
    const startKey = sched.sewingStartDate;
    const finishKey = sched.sewingFinishDate;

    // Check each working day if it falls in the sample's sewing window
    for (const day of workingDays) {
      const dateKey = day.dateKey;
      if (dateKey >= startKey && dateKey <= finishKey) {
        if (!dailyLoads[dateKey]) {
          dailyLoads[dateKey] = {
            dateKey,
            allocatedOps: 0,
            maxOps,
            isOverAllocated: false,
            samples: []
          };
        }
        dailyLoads[dateKey].allocatedOps += sampleOps;
        dailyLoads[dateKey].samples.push({
          sample_id: sample.sample_id,
          style: sample.style,
          ops: sampleOps,
          useCustom: sched.useCustom
        });
      }
    }
  }

  // Flag over-allocated dates
  for (const dateKey in dailyLoads) {
    const load = dailyLoads[dateKey];
    if (load.allocatedOps > load.maxOps) {
      load.isOverAllocated = true;
      overAllocatedDates.push({
        dateKey,
        allocatedOps: load.allocatedOps,
        maxOps: load.maxOps,
        excessOps: load.allocatedOps - load.maxOps,
        samples: load.samples
      });
    }
  }

  return {
    dailyLoads,
    overAllocatedDates,
    hasOverAllocation: overAllocatedDates.length > 0,
    totalOverAllocatedDays: overAllocatedDates.length
  };
}

/**
 * Generate working day columns (Monday to Friday only) for Gantt chart view.
 * @param {number} year 
 * @param {number} month (0 - 11)
 * @param {Array} holidaysList
 * @returns {Array} Array of day objects { dateKey, dayNum, dayName, isHoliday, holidayName, isToday }
 */
export function getWorkingDaysInMonth(year, month, holidaysList = []) {
  const result = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = formatDateKey(new Date());

  const dayNamesShort = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const monthNamesShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    const dayOfWeek = d.getDay();

    // Skip Saturday (6) and Sunday (0)
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      continue;
    }

    const dateKey = formatDateKey(d);
    const hol = getHolidayInfo(d, holidaysList);

    result.push({
      dateKey,
      dateObj: d,
      dayNum: day,
      dayName: dayNamesShort[dayOfWeek],
      dayOfWeek,
      monthName: monthNamesShort[d.getMonth()],
      monthNum: d.getMonth() + 1,
      year: d.getFullYear(),
      isHoliday: Boolean(hol),
      holidayName: hol ? (hol.description || hol.holiday_name || 'Hari Libur') : null,
      isToday: dateKey === todayKey
    });
  }

  return result;
}

/**
 * Format string tanggal ke format 'Hari 3 huruf, Tgl Bln 3 huruf'
 * Contoh: '2026-10-12' -> 'Sen, 12 Okt'
 */
export function formatShortDateWithDay(dateStr) {
  if (!dateStr) return '-';
  const d = parseDate(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const dayNamesShort = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const monthNamesShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${dayNamesShort[d.getDay()]}, ${d.getDate()} ${monthNamesShort[d.getMonth()]}`;
}

/**
 * Generate working days spanning a multi-month range from minDate to maxDate
 */
export function getWorkingDaysRange(minDateStr, maxDateStr, holidaysList = []) {
  const result = [];
  if (!minDateStr || !maxDateStr) return result;

  const start = parseDate(minDateStr);
  const end = parseDate(maxDateStr);
  const todayKey = formatDateKey(new Date());
  const dayNamesShort = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  let curr = new Date(start);
  while (curr <= end) {
    const dayOfWeek = curr.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      const dateKey = formatDateKey(curr);
      const hol = getHolidayInfo(curr, holidaysList);
      result.push({
        dateKey,
        dateObj: new Date(curr),
        dayNum: curr.getDate(),
        dayName: dayNamesShort[dayOfWeek],
        dayOfWeek,
        monthName: curr.toLocaleString('id-ID', { month: 'short' }),
        year: curr.getFullYear(),
        isHoliday: Boolean(hol),
        holidayName: hol ? (hol.description || hol.holiday_name || 'Hari Libur') : null,
        isToday: dateKey === todayKey
      });
    }
    curr.setDate(curr.getDate() + 1);
  }

  return result;
}
