// Engine for Urgent Sample Insertion & Impact Simulation
// Implements factory rules: 
// - Default 8 working hours/day (customizable by user)
// - Factory hard constraint: Total allocated operators <= Active Operators
// - Lead time limits: 7 working days for Non-Wash, 10 working days for Washing
// - Automatic cascading shift calculation & impact detection

import { 
  parseDate, 
  formatDateKey, 
  getNextWorkingDay, 
  addWorkingDays, 
  subtractWorkingDays,
  countWorkingDays, 
  isWorkingDay,
  calculateSampleSchedule,
  getEffectiveOperatorCapacity
} from './workingDays.js';

/**
 * Calculate Normal Standard Lead Time date for a sample order
 * Non-Wash: 7 working days from received date
 * Wash: 10 working days from received date
 */
export function getNormalLeadTimeDueDate(receivedDateStr, hasWashing = false, holidaysList = []) {
  const startDay = getNextWorkingDay(receivedDateStr, holidaysList);
  // Day 1 is startDay, so adding (7 - 1 = 6) or (10 - 1 = 9) working days yields the N-th working day
  const daysToAdd = hasWashing ? 9 : 6;
  return addWorkingDays(startDay, daysToAdd, holidaysList);
}

/**
 * Calculate required sewing operators to finish exactly on or before target submit due date
 * Formula:
 * - sewingStartDate = orderReceivedDate + 2 working days (Material H, P+C H+1, Sewing H+2)
 * - maxSewingFinishDate = target_submit_due_date - (1 working day if non-wash, 4 working days if wash)
 * - availableSewingDays = countWorkingDays(sewingStartDate, maxSewingFinishDate)
 * - requiredOps = ceil(qty / (availableSewingDays * effectiveProd))
 */
export function calculateRequiredSewingOperatorsForDueDate({
  received_sr,
  target_submit_due_date,
  qty = 1,
  target_productivity = 0.8,
  working_hours = 8,
  has_washing = false,
  holidays = [],
  maxActiveOperators = 1
}) {
  if (!target_submit_due_date || !received_sr) {
    return {
      hasTarget: false,
      isFeasible: false,
      requiredOps: 1,
      availableSewingDays: 0,
      message: 'Masukkan Target Submit Due Date untuk menghitung kebutuhan operator otomatis.'
    };
  }

  const effectiveProd = Math.max(0.1, Number(target_productivity || 0.8)) * (Math.max(1, Number(working_hours || 8)) / 8);
  const totalQty = Math.max(1, Number(qty || 1));

  // Earliest Sewing Start Date
  const orderReceivedDate = getNextWorkingDay(received_sr, holidays);
  const patternCuttingDate = addWorkingDays(orderReceivedDate, 1, holidays);
  const sewingStartDate = addWorkingDays(patternCuttingDate, 1, holidays);

  // Latest allowable Sewing Finish Date
  // Non-wash: delivery = finish + 1 => finish = target - 1
  // Wash: send = finish + 1, receive = send + 2, delivery = receive + 1 (= finish + 4) => finish = target - 4
  const leadTimePostSewing = has_washing ? 4 : 1;
  const maxSewingFinishDate = subtractWorkingDays(target_submit_due_date, leadTimePostSewing, holidays);

  // Check if target is impossibly close (before sewing can even begin)
  if (maxSewingFinishDate < sewingStartDate) {
    return {
      hasTarget: true,
      isFeasible: false,
      requiredOps: 0,
      availableSewingDays: 0,
      sewingStartDate,
      maxSewingFinishDate,
      message: `Target Due Date (${target_submit_due_date}) terlalu dekat! Proses persiapan (${has_washing ? 'Material + P+C + 3 hari siklus wash + kirim' : 'Material + P+C + kirim'}) butuh minimal ${has_washing ? '5' : '2'} hari kerja.`
    };
  }

  const availableSewingDays = countWorkingDays(sewingStartDate, maxSewingFinishDate, holidays);

  if (availableSewingDays <= 0) {
    return {
      hasTarget: true,
      isFeasible: false,
      requiredOps: 0,
      availableSewingDays: 0,
      sewingStartDate,
      maxSewingFinishDate,
      message: 'Tidak ada hari kerja sewing yang tersisa sebelum batas target due date.'
    };
  }

  // Formula: ops >= qty / (availableSewingDays * effectiveProd)
  const exactOps = totalQty / (availableSewingDays * effectiveProd);
  const requiredOps = Math.max(1, Math.ceil(exactOps));
  const exceedsCapacity = requiredOps > maxActiveOperators;

  return {
    hasTarget: true,
    isFeasible: true,
    requiredOps,
    exactOps: Number(exactOps.toFixed(2)),
    availableSewingDays,
    sewingStartDate,
    maxSewingFinishDate,
    exceedsCapacity,
    maxActiveOperators,
    effectiveProd: Number(effectiveProd.toFixed(2)),
    message: exceedsCapacity 
      ? `Dibutuhkan ${requiredOps} Operator (Melebihi ${maxActiveOperators} operator aktif pabrik). Tambah lembur atau sesuaikan due date.`
      : `Dibutuhkan minimal ${requiredOps} Operator jahit untuk selesai pada ${maxSewingFinishDate} (Target kirim: ${target_submit_due_date}).`
  };
}

/**
 * Run complete simulation of inserting an urgent sample into current schedule
 * @param {Array} currentSampleOrders Existing active sample orders
 * @param {Object} urgentInput Form data of urgent order
 * @param {Array} operators Available workforce
 * @param {Array} holidays Factory holidays list
 * @returns {Object} Simulation results including impacted list, daily loads, and new schedule
 */
export function runUrgentOrderSimulation({
  currentSampleOrders = [],
  urgentInput = {},
  operators = [],
  holidays = []
}) {
  const maxCapacity = getEffectiveOperatorCapacity(operators);
  
  // 1. Working hours (default 8, editable by user)
  const workingHours = Math.max(1, Number(urgentInput.working_hours || 8));
  const workingHoursRatio = workingHours / 8;

  // 2. Urgent sample productivity and operator configuration
  const baseProd = Math.max(0.1, Number(urgentInput.target_productivity || 0.8));
  const effectiveProd = baseProd * workingHoursRatio;
  const urgentQty = Math.max(1, Number(urgentInput.qty || 1));
  const urgentOps = Math.min(maxCapacity, Math.max(1, Number(urgentInput.allocated_operators || 1)));
  
  // Sewing duration for urgent sample (days)
  const urgentSewingDays = Math.max(1, Math.ceil(urgentQty / (urgentOps * effectiveProd)));

  const todayKey = formatDateKey(new Date());
  const urgentReceived = urgentInput.received_sr || todayKey;
  const urgentHasWash = Boolean(urgentInput.has_washing);

  // 3. Build Urgent Sample Object and calculate its schedule
  const urgentSampleObj = {
    sample_id: urgentInput.sample_id || `URG-${Date.now().toString().slice(-4)}`,
    style: urgentInput.style || 'URGENT STYLE',
    buyer_id: urgentInput.buyer_id || '',
    buyer_name: urgentInput.buyer_name || 'Urgent Buyer',
    sample_type: urgentInput.sample_type || 'PROTO',
    product_item: urgentInput.product_item || 'TOP',
    qty: urgentQty,
    has_washing: urgentHasWash,
    received_sr: urgentReceived,
    target_submit_due_date: urgentInput.target_submit_due_date || null,
    use_custom_sewing: true,
    sewing_operators: urgentOps,
    sewing_productivity: effectiveProd,
    sewing_lead_time_days: urgentSewingDays,
    is_urgent_simulation: true
  };

  const urgentSchedule = calculateSampleSchedule(urgentSampleObj, holidays);
  const urgentNormalLeadTimeDate = getNormalLeadTimeDueDate(urgentReceived, urgentHasWash, holidays);
  const urgentIsOverLeadTime = urgentSchedule.deliveryDate > urgentNormalLeadTimeDate;
  const urgentIsOverDueDate = urgentInput.target_submit_due_date && urgentSchedule.deliveryDate > urgentInput.target_submit_due_date;

  // 4. Track Daily Operator Load for collision detection
  // Daily load map: dateKey -> totalOpsAllocated
  const dailyAllocated = {};

  const addLoad = (dateKey, ops) => {
    dailyAllocated[dateKey] = (dailyAllocated[dateKey] || 0) + ops;
  };

  const getLoad = (dateKey) => {
    return dailyAllocated[dateKey] || 0;
  };

  // Urgent order gets top priority: Reserve its sewing slot first
  let currDate = urgentSchedule.sewingStartDate;
  for (let i = 0; i < urgentSewingDays; i++) {
    addLoad(currDate, urgentOps);
    if (i < urgentSewingDays - 1) {
      currDate = addWorkingDays(currDate, 1, holidays);
    }
  }

  // 5. Schedule existing samples with automatic shifting
  // Filter active samples (not COMPLETED)
  const activeExisting = currentSampleOrders.filter(s => s.status !== 'COMPLETED');

  // Pre-calculate original schedules for comparison
  const originalSchedulesMap = {};
  for (const s of activeExisting) {
    originalSchedulesMap[s.sample_id] = calculateSampleSchedule(s, holidays);
  }

  // Sort existing samples by their original sewing start date to respect initial sequence
  const sortedExisting = [...activeExisting].sort((a, b) => {
    const startA = originalSchedulesMap[a.sample_id]?.sewingStartDate || '';
    const startB = originalSchedulesMap[b.sample_id]?.sewingStartDate || '';
    return startA.localeCompare(startB);
  });

  const simulatedExistingList = [];
  const impactedSamplesList = [];

  for (const sample of sortedExisting) {
    const origSched = originalSchedulesMap[sample.sample_id];
    const sampleOps = Math.max(1, Number(sample.sewing_operators || sample.allocated_operators || 1));
    const sampleSewingDays = origSched.sewingDurationDays || 4;

    // Minimum earliest sewing start date: Pattern/Cutting date + 1
    const earliestSewingStart = addWorkingDays(origSched.cuttingDate, 1, holidays);
    let candidateSewingStart = origSched.sewingStartDate;

    // Helper to test if sample fits into consecutive working days starting at testStart
    const canFitAt = (testStart) => {
      let testDay = testStart;
      for (let i = 0; i < sampleSewingDays; i++) {
        if (getLoad(testDay) + sampleOps > maxCapacity) {
          return false;
        }
        if (i < sampleSewingDays - 1) {
          testDay = addWorkingDays(testDay, 1, holidays);
        }
      }
      return true;
    };

    // Find nearest working day where sample fits without exceeding maxCapacity
    let checkDay = candidateSewingStart;
    let safetyCounter = 0;
    while (!canFitAt(checkDay) && safetyCounter < 120) {
      checkDay = addWorkingDays(checkDay, 1, holidays);
      safetyCounter++;
    }

    const finalSewingStart = checkDay;
    const finalSewingFinish = addWorkingDays(finalSewingStart, Math.max(0, sampleSewingDays - 1), holidays);

    // Reserve operator capacity for this sample
    let occDay = finalSewingStart;
    for (let i = 0; i < sampleSewingDays; i++) {
      addLoad(occDay, sampleOps);
      if (i < sampleSewingDays - 1) {
        occDay = addWorkingDays(occDay, 1, holidays);
      }
    }

    // Calculate new post-sewing dates
    let finalWashSend = null;
    let finalWashReceive = null;
    let finalDelivery = null;

    if (sample.has_washing) {
      finalWashSend = addWorkingDays(finalSewingFinish, 1, holidays);
      finalWashReceive = addWorkingDays(finalWashSend, 2, holidays);
      finalDelivery = addWorkingDays(finalWashReceive, 1, holidays);
    } else {
      finalDelivery = addWorkingDays(finalSewingFinish, 1, holidays);
    }

    // Normal factory lead time for this sample
    const sampleReceived = sample.received_sr || (sample.created_at ? sample.created_at.split('T')[0] : todayKey);
    const normalLeadTimeDate = getNormalLeadTimeDueDate(sampleReceived, Boolean(sample.has_washing), holidays);

    // Shift difference calculation
    const origDelivery = origSched.deliveryDate;
    const isShifted = finalDelivery > origDelivery;
    const shiftedDaysCount = isShifted ? (countWorkingDays(origDelivery, finalDelivery, holidays) - 1) : 0;

    // Critical Delayed / Red Alert Conditions:
    // 1. Delivery Date exceeds target due date from buyer, OR
    // 2. Delivery Date exceeds normal standard lead time (7 days non-wash, 10 days wash)
    const effectiveTargetDue = sample.target_submit_due_date || sample.pcd_date || null;
    const isOverDueDate = Boolean(effectiveTargetDue) && (finalDelivery > effectiveTargetDue);
    const isOverNormalLeadTime = finalDelivery > normalLeadTimeDate;
    const isCriticalRed = isOverDueDate || isOverNormalLeadTime;

    const simSchedule = {
      ...origSched,
      sewingStartDate: finalSewingStart,
      sewingFinishDate: finalSewingFinish,
      washingSendDate: finalWashSend,
      washingReceiveDate: finalWashReceive,
      deliveryDate: finalDelivery,
      finishDate: finalDelivery,
      totalWorkingDays: countWorkingDays(origSched.orderReceivedDate, finalDelivery, holidays),
      originalDeliveryDate: origDelivery,
      normalLeadTimeDate,
      shiftedDaysCount,
      isShifted,
      isOverDueDate,
      isOverNormalLeadTime,
      isCriticalRed,
      riskStatus: isCriticalRed ? 'DELAYED' : (finalDelivery === effectiveTargetDue ? 'AT_RISK' : 'SAFE_ON_TIME')
    };

    simulatedExistingList.push({
      sample,
      schedule: simSchedule,
      originalSchedule: origSched
    });

    if (isShifted) {
      impactedSamplesList.push({
        sample_id: sample.sample_id,
        style: sample.style,
        color: sample.color || '',
        buyer_name: sample.buyer_name,
        qty: sample.qty,
        has_washing: Boolean(sample.has_washing),
        received_date: sampleReceived,
        target_due_date: effectiveTargetDue,
        original_delivery: origDelivery,
        simulated_delivery: finalDelivery,
        normal_lead_time_date: normalLeadTimeDate,
        shifted_days: shiftedDaysCount,
        is_over_due_date: isOverDueDate,
        is_over_normal_lead: isOverNormalLeadTime,
        is_critical_red: isCriticalRed,
        reason: isOverDueDate 
          ? `Melebihi target submit due date buyer (${effectiveTargetDue})` 
          : isOverNormalLeadTime 
            ? `Melebihi batas normal lead time (${sample.has_washing ? '10 hari wash' : '7 hari non-wash'})` 
            : 'Jadwal bergeser mundur karena kapasitas operator penuh'
      });
    }
  }

  // Combined sample simulation list (Urgent on top)
  const fullSimulationList = [
    {
      sample: urgentSampleObj,
      schedule: {
        ...urgentSchedule,
        originalDeliveryDate: urgentSchedule.deliveryDate,
        normalLeadTimeDate: urgentNormalLeadTimeDate,
        shiftedDaysCount: 0,
        isShifted: false,
        isOverDueDate: urgentIsOverDueDate,
        isOverNormalLeadTime: urgentIsOverLeadTime,
        isCriticalRed: urgentIsOverDueDate || urgentIsOverLeadTime
      },
      originalSchedule: urgentSchedule,
      isUrgent: true
    },
    ...simulatedExistingList
  ];

  return {
    urgentSample: urgentSampleObj,
    urgentSchedule,
    fullSimulationList,
    impactedSamplesList,
    totalImpacted: impactedSamplesList.length,
    totalCriticalRed: impactedSamplesList.filter(s => s.is_critical_red).length,
    workingHours,
    effectiveProd,
    maxCapacity,
    dailyAllocated
  };
}
