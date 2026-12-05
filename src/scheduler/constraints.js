import {
  DAYS,
  PERIODS,
  LUNCH_PERIODS,
  RESERVED_ACTIVITY,
  HARD_LOAD_LIMITS,
} from '../lib/constants';

export const DAY_IDS = DAYS.map((d) => d.id);
export const MAX_PERIOD = PERIODS.length; // 11

export function getEntryPeriods(entry) {
  const arr = [];
  for (let p = entry.startPeriod; p < entry.startPeriod + entry.duration; p++) {
    arr.push(p);
  }
  return arr;
}

export function isReservedActivitySlot(day, period) {
  return day === RESERVED_ACTIVITY.day && RESERVED_ACTIVITY.periods.includes(period);
}

/**
 * Compute teacher weekly load summary from assignments + homeroom + activity.
 */
export function calculateTeacherLoads({
  teachers = [],
  assignments = [],
  includeActivity = true,
  includeHomeroom = true,
}) {
  const map = {};
  for (const t of teachers) {
    map[t.id] = {
      teacher: t,
      classHours: 0,
      activityHours: includeActivity ? 2 : 0,
      homeroomHours: includeHomeroom && t.homeroom?.enabled ? 1 : 0,
      totalHours: 0,
      status: 'ok', // 'under' | 'ok' | 'over'
    };
  }

  for (const a of assignments) {
    if (map[a.teacherId]) {
      map[a.teacherId].classHours += Number(a.hours || 0);
    }
  }

  for (const item of Object.values(map)) {
    // Only count activity hours for teachers who have at least 1 class or homeroom
    if (item.classHours === 0 && item.homeroomHours === 0) {
      item.activityHours = 0;
    }
    item.totalHours = item.classHours + item.activityHours + item.homeroomHours;
    if (item.totalHours < HARD_LOAD_LIMITS.min) {
      item.status = 'under';
    } else if (item.totalHours > HARD_LOAD_LIMITS.max) {
      item.status = 'over';
    } else {
      item.status = 'ok';
    }
  }

  return Object.values(map);
}

/**
 * Pre-flight validation before running the auto-scheduler.
 */
export function validatePreFlight({
  teachers = [],
  studentGroups = [],
  rooms = [],
  subjects = [],
  assignments = [],
  includeActivity = true,
  includeHomeroom = true,
}) {
  const hardErrors = [];
  const warnings = [];

  if (assignments.length === 0) {
    hardErrors.push({
      code: 'NO_ASSIGNMENTS',
      message: 'ยังไม่มีรายการมอบหมายงานสอนในภาคเรียนนี้ กรุณาเพิ่มข้อมูลในหน้า "มอบหมายงานสอน" ก่อน',
    });
  }

  if (rooms.length === 0) {
    hardErrors.push({
      code: 'NO_ROOMS',
      message: 'ยังไม่มีข้อมูลห้องเรียน กรุณาเพิ่มห้องเรียนอย่างน้อย 1 ห้อง',
    });
  }

  const teacherLoads = calculateTeacherLoads({
    teachers,
    assignments,
    includeActivity,
    includeHomeroom,
  });

  for (const tl of teacherLoads) {
    if (tl.status === 'over') {
      hardErrors.push({
        code: 'TEACHER_OVERLOAD',
        teacherId: tl.teacher.id,
        message: `${tl.teacher.name} มีภาระงาน ${tl.totalHours} คาบ/สัปดาห์ (เกินเกณฑ์สูงสุด ${HARD_LOAD_LIMITS.max} คาบ)`,
      });
    } else if (tl.status === 'under') {
      warnings.push({
        code: 'TEACHER_UNDERLOAD',
        teacherId: tl.teacher.id,
        message: `${tl.teacher.name} มีภาระงาน ${tl.totalHours} คาบ/สัปดาห์ (ต่ำกว่าเกณฑ์ขั้นต่ำ ${HARD_LOAD_LIMITS.min} คาบ)`,
      });
    }
  }

  // Check group total hours <= 48 (5 days * 10 usable periods - 2 wed activity)
  const groupHours = {};
  for (const g of studentGroups) groupHours[g.id] = 0;
  for (const a of assignments) {
    for (const gid of a.groupIds || []) {
      groupHours[gid] = (groupHours[gid] || 0) + Number(a.hours || 0);
    }
  }
  for (const g of studentGroups) {
    const total = groupHours[g.id] || 0;
    if (total > 48) {
      hardErrors.push({
        code: 'GROUP_OVERLOAD',
        groupId: g.id,
        message: `กลุ่ม ${g.shortName} มีชั่วโมงเรียนรวม ${total} คาบ/สัปดาห์ (เกินขีดจำกัดสูงสุด 48 คาบ เมื่อหักพักเที่ยงและกิจกรรมวันพุธ)`,
      });
    }
  }

  // Check missing references
  const subjectIds = new Set(subjects.map((s) => s.id));
  const teacherIds = new Set(teachers.map((t) => t.id));
  for (const a of assignments) {
    if (!subjectIds.has(a.subjectId)) {
      hardErrors.push({ code: 'MISSING_SUBJECT', message: `ไม่พบรหัสวิชาในการมอบหมาย ${a.id}` });
    }
    if (!teacherIds.has(a.teacherId)) {
      hardErrors.push({ code: 'MISSING_TEACHER', message: `ไม่พบข้อมูลครูในการมอบหมาย ${a.id}` });
    }
  }

  return {
    canScheduleStrict: hardErrors.length === 0 && warnings.length === 0,
    canScheduleFlexible: hardErrors.length === 0,
    hardErrors,
    warnings,
    teacherLoads,
  };
}

/**
 * Validate an entire schedule against ALL Hard Constraints and Soft Constraints.
 */
export function validateSchedule({
  entries = [],
  teachers = [],
  studentGroups = [],
  rooms = [],
}) {
  const hardViolations = [];
  const softViolations = [];

  const roomMap = Object.fromEntries(rooms.map((r) => [r.id, r]));
  const teacherMap = Object.fromEntries(teachers.map((t) => [t.id, t]));
  const groupMap = Object.fromEntries(studentGroups.map((g) => [g.id, g]));

  const teacherSlots = new Map(); // `${teacherId}|${day}|${p}` -> entry
  const groupSlots = new Map();   // `${groupId}|${day}|${p}` -> entry
  const roomSlots = new Map();    // `${roomId}|${day}|${p}` -> entry

  for (const entry of entries) {
    // 1. Valid day & period bounds
    if (!DAY_IDS.includes(entry.day)) {
      hardViolations.push({
        type: 'INVALID_DAY',
        entryId: entry.id,
        message: `รายการ ${entry.subjectCode} อยู่นอกวันจันทร์–ศุกร์ (${entry.day})`,
      });
      continue;
    }

    const periods = getEntryPeriods(entry);
    if (entry.startPeriod < 1 || entry.startPeriod + entry.duration - 1 > MAX_PERIOD) {
      hardViolations.push({
        type: 'INVALID_PERIOD',
        entryId: entry.id,
        message: `รายการ ${entry.subjectCode} เกินช่วงคาบ 1–11`,
      });
      continue;
    }

    for (const p of periods) {
      // 2. Wednesday 8-9 reserved for activity
      if (entry.type !== 'activity' && isReservedActivitySlot(entry.day, p)) {
        hardViolations.push({
          type: 'ACTIVITY_SLOT_CONFLICT',
          entryId: entry.id,
          message: `รายการ ${entry.subjectCode} ทับคาบกิจกรรมวันพุธ คาบที่ ${p}`,
        });
      }

      // 3. Teacher conflict
      if (entry.teacherId && entry.type !== 'activity') {
        const tKey = `${entry.teacherId}|${entry.day}|${p}`;
        if (teacherSlots.has(tKey)) {
          const other = teacherSlots.get(tKey);
          const tName = teacherMap[entry.teacherId]?.name || entry.teacherId;
          hardViolations.push({
            type: 'TEACHER_CONFLICT',
            entryId: entry.id,
            message: `ครูชนกัน: ${tName} (${entry.day} คาบ ${p}) ระหว่าง ${other.subjectCode} กับ ${entry.subjectCode}`,
          });
        } else {
          teacherSlots.set(tKey, entry);
        }
      }

      // 4. Student group conflict
      for (const gid of entry.groupIds || []) {
        const gKey = `${gid}|${entry.day}|${p}`;
        if (groupSlots.has(gKey)) {
          const other = groupSlots.get(gKey);
          const gName = groupMap[gid]?.shortName || gid;
          hardViolations.push({
            type: 'GROUP_CONFLICT',
            entryId: entry.id,
            message: `กลุ่มเรียนชนกัน: ${gName} (${entry.day} คาบ ${p}) ระหว่าง ${other.subjectCode} กับ ${entry.subjectCode}`,
          });
        } else {
          groupSlots.set(gKey, entry);
        }
      }

      // 5. Room conflict (unless room.allowOverlap)
      if (entry.roomId && entry.type !== 'activity') {
        const room = roomMap[entry.roomId];
        if (!room || !room.allowOverlap) {
          const rKey = `${entry.roomId}|${entry.day}|${p}`;
          if (roomSlots.has(rKey)) {
            const other = roomSlots.get(rKey);
            const rName = room?.code || entry.roomId;
            hardViolations.push({
              type: 'ROOM_CONFLICT',
              entryId: entry.id,
              message: `ห้องเรียนชนกัน: ${rName} (${entry.day} คาบ ${p}) ระหว่าง ${other.subjectCode} กับ ${entry.subjectCode}`,
            });
          } else {
            roomSlots.set(rKey, entry);
          }
        }
      }

      // Soft constraint: Teacher unavailable slot
      if (entry.teacherId && entry.type === 'class') {
        const teacher = teacherMap[entry.teacherId];
        const slotKey = `${entry.day}-${p}`;
        if (teacher?.unavailableSlots?.includes(slotKey)) {
          softViolations.push({
            type: 'TEACHER_UNAVAILABLE',
            entryId: entry.id,
            teacherId: entry.teacherId,
            message: `${teacher.name} ระบุไม่สะดวกสอนในวัน ${entry.day} คาบ ${p} (${entry.subjectCode})`,
          });
        }
      }
    }
  }

  // 6. Hard constraint: Every student group must have at least 1 break period at Period 4 OR Period 5 each day
  for (const g of studentGroups) {
    for (const day of DAY_IDS) {
      const busy4 = groupSlots.has(`${g.id}|${day}|${LUNCH_PERIODS[0]}`);
      const busy5 = groupSlots.has(`${g.id}|${day}|${LUNCH_PERIODS[1]}`);
      if (busy4 && busy5) {
        hardViolations.push({
          type: 'NO_LUNCH_BREAK',
          groupId: g.id,
          day,
          message: `กลุ่ม ${g.shortName} ไม่มีคาบพักเที่ยงในวัน ${day} (เรียนทั้งคาบ 4 และคาบ 5)`,
        });
      }
    }
  }

  // 7. Soft constraint: Check teacher Home Room preference
  for (const t of teachers) {
    if (!t.homeroom?.enabled) continue;
    const hrEntry = entries.find((e) => e.type === 'homeroom' && e.teacherId === t.id);
    if (!hrEntry) {
      softViolations.push({
        type: 'HOMEROOM_UNPLACED',
        teacherId: t.id,
        message: `ไม่สามารถจัดคาบ Home Room ให้ ${t.name} ได้`,
      });
    } else if (hrEntry.day !== t.homeroom.day || hrEntry.startPeriod !== Number(t.homeroom.period)) {
      softViolations.push({
        type: 'HOMEROOM_RELOCATED',
        teacherId: t.id,
        message: `คาบ Home Room ของ ${t.name} ถูกย้ายจาก ${t.homeroom.day} คาบ ${t.homeroom.period} ไปเป็น ${hrEntry.day} คาบ ${hrEntry.startPeriod}`,
      });
    }
  }

  return {
    isValidHard: hardViolations.length === 0,
    hardViolations,
    softViolations,
  };
}
