import {
  DAYS,
  LUNCH_PERIODS,
  RESERVED_ACTIVITY,
} from '../lib/constants';
import {
  DAY_IDS,
  MAX_PERIOD,
  isReservedActivitySlot,
  validateSchedule,
} from './constraints';

/**
 * Determine how an assignment's weekly hours should be split into block durations.
 * Returns an array of candidate split patterns, ordered by preference.
 */
function getCandidateSplits(hours, splitPattern = 'auto') {
  const h = Number(hours || 1);
  if (h <= 1) return [[1]];
  if (h === 2) return [[2]];
  if (h === 3) {
    if (splitPattern === '2+1') return [[2, 1], [3]];
    return [[3], [2, 1]];
  }
  if (h === 4) {
    if (splitPattern === '2+2') return [[2, 2], [4]];
    if (splitPattern === 'consecutive') return [[4], [2, 2]];
    return [[4], [2, 2]];
  }
  if (h === 5) {
    if (splitPattern === 'consecutive') return [[5], [3, 2], [2, 3]];
    if (splitPattern === '2+3') return [[2, 3], [3, 2], [5]];
    if (splitPattern === '3+2') return [[3, 2], [2, 3], [5]];
    // auto: prefer 3+2 (can sit neatly around lunch break like official sample) or 5 consecutive
    return [[3, 2], [5], [2, 3]];
  }
  // For > 5 hours, split into chunks of <= 3
  const chunks = [];
  let rem = h;
  while (rem > 0) {
    const take = rem >= 3 ? 3 : rem;
    chunks.push(take);
    rem -= take;
  }
  return [chunks];
}

/**
 * Occupancy state tracker for fast O(1) Hard Constraint checking during search.
 */
class ScheduleGrid {
  constructor(rooms) {
    this.rooms = rooms;
    this.roomMap = Object.fromEntries(rooms.map((r) => [r.id, r]));
    this.teacherBusy = new Set(); // `${tId}|${day}|${p}`
    this.groupBusy = new Set();   // `${gId}|${day}|${p}`
    this.roomBusy = new Set();    // `${rId}|${day}|${p}`
    this.groupDayLoad = new Map(); // `${gId}|${day}` -> count
    this.teacherDayLoad = new Map(); // `${tId}|${day}` -> count
    this.entries = [];
  }

  canPlace({ day, startPeriod, duration, teacherId, groupIds, roomId, type = 'class' }) {
    if (startPeriod < 1 || startPeriod + duration - 1 > MAX_PERIOD) return false;

    const periods = [];
    for (let p = startPeriod; p < startPeriod + duration; p++) {
      periods.push(p);
      // Hard Constraint: Wed 8-9 reserved for activity
      if (type !== 'activity' && isReservedActivitySlot(day, p)) {
        return false;
      }
      // Teacher conflict
      if (teacherId && type !== 'activity' && this.teacherBusy.has(`${teacherId}|${day}|${p}`)) {
        return false;
      }
      // Group conflict
      for (const gid of groupIds) {
        if (this.groupBusy.has(`${gid}|${day}|${p}`)) {
          return false;
        }
      }
      // Room conflict (skip if allowOverlap)
      if (roomId && type !== 'activity') {
        const room = this.roomMap[roomId];
        if (!room || !room.allowOverlap) {
          if (this.roomBusy.has(`${roomId}|${day}|${p}`)) {
            return false;
          }
        }
      }
    }

    // Hard Constraint: Lunch break at Period 4 OR Period 5 for EVERY group on this day
    const uses4 = periods.includes(LUNCH_PERIODS[0]);
    const uses5 = periods.includes(LUNCH_PERIODS[1]);
    if (uses4 && uses5) {
      // A single block occupying both period 4 and 5 leaves no lunch break
      return false;
    }
    if (uses4 || uses5) {
      const otherLunch = uses4 ? LUNCH_PERIODS[1] : LUNCH_PERIODS[0];
      for (const gid of groupIds) {
        if (this.groupBusy.has(`${gid}|${day}|${otherLunch}`)) {
          return false;
        }
      }
    }

    return true;
  }

  place(entry) {
    this.entries.push(entry);
    for (let p = entry.startPeriod; p < entry.startPeriod + entry.duration; p++) {
      if (entry.teacherId && entry.type !== 'activity') {
        this.teacherBusy.add(`${entry.teacherId}|${entry.day}|${p}`);
        const tdKey = `${entry.teacherId}|${entry.day}`;
        this.teacherDayLoad.set(tdKey, (this.teacherDayLoad.get(tdKey) || 0) + 1);
      }
      for (const gid of entry.groupIds || []) {
        this.groupBusy.add(`${gid}|${entry.day}|${p}`);
        const gdKey = `${gid}|${entry.day}`;
        this.groupDayLoad.set(gdKey, (this.groupDayLoad.get(gdKey) || 0) + 1);
      }
      if (entry.roomId && entry.type !== 'activity') {
        const room = this.roomMap[entry.roomId];
        if (!room || !room.allowOverlap) {
          this.roomBusy.add(`${entry.roomId}|${entry.day}|${p}`);
        }
      }
    }
  }

  unplace(entry) {
    const idx = this.entries.lastIndexOf(entry);
    if (idx !== -1) this.entries.splice(idx, 1);

    for (let p = entry.startPeriod; p < entry.startPeriod + entry.duration; p++) {
      if (entry.teacherId && entry.type !== 'activity') {
        this.teacherBusy.delete(`${entry.teacherId}|${entry.day}|${p}`);
        const tdKey = `${entry.teacherId}|${entry.day}`;
        this.teacherDayLoad.set(tdKey, Math.max(0, (this.teacherDayLoad.get(tdKey) || 1) - 1));
      }
      for (const gid of entry.groupIds || []) {
        this.groupBusy.delete(`${gid}|${entry.day}|${p}`);
        const gdKey = `${gid}|${entry.day}`;
        this.groupDayLoad.set(gdKey, Math.max(0, (this.groupDayLoad.get(gdKey) || 1) - 1));
      }
      if (entry.roomId && entry.type !== 'activity') {
        const room = this.roomMap[entry.roomId];
        if (!room || !room.allowOverlap) {
          this.roomBusy.delete(`${entry.roomId}|${entry.day}|${p}`);
        }
      }
    }
  }
}

/**
 * Pick candidate rooms for an assignment.
 */
function getCandidateRooms(assignment, subject, rooms) {
  if (assignment.roomId) {
    const pref = rooms.find((r) => r.id === assignment.roomId);
    if (pref) {
      // Preferred room first, then fallback rooms of same type
      const sameType = rooms.filter((r) => r.id !== pref.id && r.type === pref.type);
      return [pref, ...sameType];
    }
  }

  const desiredType = subject?.roomType || 'lab';
  const exact = rooms.filter((r) => r.type === desiredType);
  if (desiredType === 'workplace') {
    return exact.length > 0 ? exact : rooms;
  }
  const fallback = rooms.filter(
    (r) => r.type !== desiredType && r.type !== 'workplace' && r.type !== 'activity'
  );
  return [...exact, ...fallback];
}

/**
 * Score a candidate placement (higher is better).
 */
function scorePlacement({
  grid,
  day,
  startPeriod,
  duration,
  teacher,
  groupIds,
  roomId,
  preferredRoomId,
  preferSameDayAs,
  groupTotalHours,
}) {
  let score = 0;

  // 1. Soft Constraint: Teacher Unavailability (heavy penalty!)
  const unavailable = new Set(teacher?.unavailableSlots || []);
  for (let p = startPeriod; p < startPeriod + duration; p++) {
    if (unavailable.has(`${day}-${p}`)) {
      score -= 1000;
    }
  }

  // 2. Anti-fragmentation & tight packing for heavily loaded student groups
  const endPeriod = startPeriod + duration - 1;
  const maxGroupWeekly = Math.max(0, ...groupIds.map((gid) => groupTotalHours[gid] || 0));
  const isTightGroup = maxGroupWeekly >= 35;

  // Strongly prefer canonical non-fragmenting start positions:
  // Morning: 1 (e.g. 1-3, 1-2, 1-4)
  // Post-lunch: 5 (after lunch at 4 -> 5-6 leaves 7-11 open for a full 5-hr block!)
  // Afternoon full block: 7 (7-11 fits cleanly after 5-6) or 6 (6-10)
  if (startPeriod === 1 || startPeriod === 5 || startPeriod === 7) {
    score += isTightGroup ? 35 : 15;
  } else if (startPeriod === 6) {
    score += isTightGroup ? 10 : 12;
  }

  // Penalize creating 1-period orphan gaps for any group in this class
  for (const gid of groupIds) {
    // Starting at period 2 when period 1 is free creates a 1-period orphan gap at period 1
    if (startPeriod === 2 && !grid.groupBusy.has(`${gid}|${day}|1`)) {
      score -= 40;
    }
    // Ending at period 10 when period 11 is free and duration >= 4 wastes 7..11 alignment
    if (isTightGroup && startPeriod === 6 && endPeriod === 10 && !grid.groupBusy.has(`${gid}|${day}|5`)) {
      score -= 20;
    }
    // Adjacent to an existing class (or immediately after lunch period 4) keeps schedule compact
    if (startPeriod > 1 && grid.groupBusy.has(`${gid}|${day}|${startPeriod - 1}`)) {
      score += 18;
    }
    if (startPeriod === 5 && grid.groupBusy.has(`${gid}|${day}|3`) && !grid.groupBusy.has(`${gid}|${day}|4`)) {
      // Classic 1-3, lunch 4, 5-6 pattern!
      score += 40;
    }
  }

  // 3. Prefer daytime periods (1-9) over late evening (10-11), gentler for tight groups that need 7-11
  if (endPeriod <= 9) {
    score += isTightGroup ? 12 : 40;
  } else if (endPeriod === 10) {
    score -= isTightGroup ? 5 : 25;
  } else {
    score -= isTightGroup ? 10 : 60;
  }

  // 4. Preferred room bonus
  if (preferredRoomId && roomId === preferredRoomId) {
    score += 30;
  }

  // 5. Same-day bonus for split blocks of the same 4-5 hr subject (e.g. 3+2 across lunch!)
  if (preferSameDayAs && day === preferSameDayAs) {
    score += 60;
  }

  // 6. Balance daily load for student groups (gentler when same-day pairing)
  let maxGroupDayHours = 0;
  for (const gid of groupIds) {
    const load = grid.groupDayLoad.get(`${gid}|${day}`) || 0;
    if (load > maxGroupDayHours) maxGroupDayHours = load;
  }
  if (!preferSameDayAs || day !== preferSameDayAs) {
    score -= maxGroupDayHours * (isTightGroup ? 3 : 6);
  }

  // 7. Balance teacher daily load
  const tLoad = grid.teacherDayLoad.get(`${teacher?.id}|${day}`) || 0;
  score -= tLoad * 3;

  return score;
}

/**
 * Main Auto-Scheduling Function.
 * Enforces all Hard Constraints strictly, optimizes Soft Constraints, and returns a rich report.
 */
export function generateSchedule({
  teachers = [],
  studentGroups = [],
  rooms = [],
  subjects = [],
  assignments = [],
  lockedEntries = [],
}) {
  const grid = new ScheduleGrid(rooms);
  const teacherMap = Object.fromEntries(teachers.map((t) => [t.id, t]));
  const subjectMap = Object.fromEntries(subjects.map((s) => [s.id, s]));
  const activityRoom = rooms.find((r) => r.type === 'activity') || rooms[0];

  const unplaced = [];
  const homeroomResults = [];

  // Step 1: Place reserved Wednesday Period 8-9 Activity slot (Hard Constraint)
  const activeGroupIds = new Set();
  for (const a of assignments) {
    for (const gid of a.groupIds || []) activeGroupIds.add(gid);
  }
  const allActiveGroups = activeGroupIds.size > 0
    ? studentGroups.filter((g) => activeGroupIds.has(g.id))
    : studentGroups;

  if (allActiveGroups.length > 0) {
    grid.place({
      id: `act-wed-89`,
      type: 'activity',
      day: RESERVED_ACTIVITY.day,
      startPeriod: RESERVED_ACTIVITY.periods[0],
      duration: RESERVED_ACTIVITY.periods.length,
      teacherId: '',
      groupIds: allActiveGroups.map((g) => g.id),
      subjectCode: RESERVED_ACTIVITY.code,
      subjectName: RESERVED_ACTIVITY.name,
      roomId: activityRoom?.id || '',
      locked: true,
    });
  }

  // Step 2: Place user-locked entries (excluding already-placed activity)
  const lockedAssignmentIds = new Set();
  for (const entry of lockedEntries) {
    if (entry.type === 'activity') continue;
    if (grid.canPlace(entry)) {
      grid.place({ ...entry, locked: true });
      if (entry.assignmentId) lockedAssignmentIds.add(entry.assignmentId);
    }
  }

  // Step 3: Soft Constraint — Try to place Teacher Home Room (1 period)
  const lectureOrLabRoom = rooms.find((r) => r.type === 'lecture') || rooms.find((r) => !r.allowOverlap) || rooms[0];
  for (const t of teachers) {
    if (!t.homeroom?.enabled) continue;
    const prefDay = t.homeroom.day || 'mon';
    const prefPeriod = Number(t.homeroom.period || 1);
    const hrGroupIds = t.homeroom.groupId ? [t.homeroom.groupId] : [];
    const hrRoomId = lectureOrLabRoom?.id || '';

    const exactCandidate = {
      id: `hr-${t.id}`,
      type: 'homeroom',
      day: prefDay,
      startPeriod: prefPeriod,
      duration: 1,
      teacherId: t.id,
      groupIds: hrGroupIds,
      subjectCode: 'HOMEROOM',
      subjectName: 'กิจกรรมโฮมรูม (Home Room)',
      roomId: hrRoomId,
      locked: false,
    };

    if (grid.canPlace(exactCandidate)) {
      grid.place(exactCandidate);
      homeroomResults.push({ teacherId: t.id, teacherName: t.name, status: 'fulfilled', day: prefDay, period: prefPeriod });
    } else {
      // Fallback: try another valid slot for Home Room (same day first, then any day)
      let placed = false;
      const orderedDays = [prefDay, ...DAY_IDS.filter((d) => d !== prefDay)];
      for (const d of orderedDays) {
        for (let p = 1; p <= MAX_PERIOD; p++) {
          const alt = { ...exactCandidate, day: d, startPeriod: p };
          if (grid.canPlace(alt)) {
            grid.place(alt);
            homeroomResults.push({
              teacherId: t.id,
              teacherName: t.name,
              status: 'relocated',
              requestedDay: prefDay,
              requestedPeriod: prefPeriod,
              day: d,
              period: p,
            });
            placed = true;
            break;
          }
        }
        if (placed) break;
      }
      if (!placed) {
        homeroomResults.push({
          teacherId: t.id,
          teacherName: t.name,
          status: 'unplaced',
          requestedDay: prefDay,
          requestedPeriod: prefPeriod,
        });
      }
    }
  }

  // Compute total weekly hours per group & per teacher for MRV ordering
  const groupTotalHours = {};
  const teacherTotalHours = {};
  for (const a of assignments) {
    teacherTotalHours[a.teacherId] = (teacherTotalHours[a.teacherId] || 0) + Number(a.hours || 0);
    for (const gid of a.groupIds || []) {
      groupTotalHours[gid] = (groupTotalHours[gid] || 0) + Number(a.hours || 0);
    }
  }

  // Step 4: Sort assignments by difficulty (MRV heuristic: tightest groups & longest blocks first)
  const pendingAssignments = assignments
    .filter((a) => !lockedAssignmentIds.has(a.id))
    .map((a) => {
      const teacher = teacherMap[a.teacherId];
      const subject = subjectMap[a.subjectId];
      const maxGLoad = Math.max(0, ...(a.groupIds || []).map((gid) => groupTotalHours[gid] || 0));
      const tLoad = teacherTotalHours[a.teacherId] || 0;
      const difficulty =
        maxGLoad * 8 +
        tLoad * 3 +
        Number(a.hours || 0) * 12 +
        (a.groupIds?.length || 1) * 15 +
        (teacher?.unavailableSlots?.length || 0) * 6 +
        (a.roomId ? 6 : 0);
      return { assignment: a, teacher, subject, difficulty };
    })
    .sort((x, y) => y.difficulty - x.difficulty);

  // Step 5: Place each assignment using best-scoring split & slot
  const placeAssignment = ({ assignment, teacher, subject }) => {
    const candidateRooms = getCandidateRooms(assignment, subject, rooms);
    const splitOptions = getCandidateSplits(assignment.hours, assignment.splitPattern || subject?.defaultSplitPattern || 'auto');

    let bestOverall = null;

    for (const splits of splitOptions) {
      const placedBlocks = [];
      let totalScore = 0;
      let ok = true;

      for (let bIdx = 0; bIdx < splits.length; bIdx++) {
        const dur = splits[bIdx];
        const preferSameDayAs = bIdx > 0 ? placedBlocks[0].day : null;
        let bestBlock = null;

        for (const day of DAY_IDS) {
          for (let startPeriod = 1; startPeriod <= MAX_PERIOD - dur + 1; startPeriod++) {
            for (const room of candidateRooms) {
              const candidate = {
                day,
                startPeriod,
                duration: dur,
                teacherId: assignment.teacherId,
                groupIds: assignment.groupIds || [],
                roomId: room.id,
                type: 'class',
              };
              if (!grid.canPlace(candidate)) continue;

              const sc = scorePlacement({
                grid,
                day,
                startPeriod,
                duration: dur,
                teacher,
                groupIds: assignment.groupIds || [],
                roomId: room.id,
                preferredRoomId: assignment.roomId,
                preferSameDayAs,
                groupTotalHours,
              });

              if (!bestBlock || sc > bestBlock.score) {
                bestBlock = {
                  score: sc,
                  entry: {
                    id: `cls-${assignment.id}-${bIdx}`,
                    assignmentId: assignment.id,
                    type: 'class',
                    day,
                    startPeriod,
                    duration: dur,
                    teacherId: assignment.teacherId,
                    groupIds: [...(assignment.groupIds || [])],
                    subjectCode: subject?.code || assignment.subjectId,
                    subjectName: subject?.name || '',
                    roomId: room.id,
                    locked: false,
                  },
                };
              }
              if (room.id === assignment.roomId) break;
            }
          }
        }

        if (!bestBlock) {
          ok = false;
          break;
        }

        grid.place(bestBlock.entry);
        placedBlocks.push(bestBlock.entry);
        totalScore += bestBlock.score;
      }

      // Rollback temporary blocks before trying next split option
      for (let i = placedBlocks.length - 1; i >= 0; i--) {
        grid.unplace(placedBlocks[i]);
      }

      if (ok && (!bestOverall || totalScore > bestOverall.score)) {
        bestOverall = { score: totalScore, blocks: placedBlocks };
      }
    }

    if (bestOverall) {
      for (const blk of bestOverall.blocks) {
        grid.place(blk);
      }
      return true;
    }
    return false;
  };

  for (const item of pendingAssignments) {
    const success = placeAssignment(item);
    if (!success) {
      // Repair pass: try temporarily moving a non-locked homeroom if it's blocking
      const hrEntries = grid.entries.filter((e) => e.type === 'homeroom');
      let repaired = false;
      for (const hr of hrEntries) {
        grid.unplace(hr);
        if (placeAssignment(item)) {
          // Try re-placing homeroom elsewhere
          let hrReplaced = false;
          for (const d of DAY_IDS) {
            for (let p = 1; p <= MAX_PERIOD; p++) {
              const alt = { ...hr, day: d, startPeriod: p };
              if (grid.canPlace(alt)) {
                grid.place(alt);
                hrReplaced = true;
                break;
              }
            }
            if (hrReplaced) break;
          }
          repaired = true;
          break;
        } else {
          grid.place(hr);
        }
      }

      if (!repaired) {
        unplaced.push({
          assignmentId: item.assignment.id,
          subjectCode: item.subject?.code || item.assignment.subjectId,
          subjectName: item.subject?.name || '',
          teacherName: item.teacher?.name || '',
          hours: item.assignment.hours,
          reason: 'ไม่พบช่วงเวลาหรือห้องเรียนที่ว่างโดยไม่ขัดต่อเงื่อนไขหลัก (Hard Constraints)',
        });
      }
    }
  }

  const validation = validateSchedule({
    entries: grid.entries,
    teachers,
    studentGroups,
    rooms,
  });

  return {
    entries: grid.entries,
    unplaced,
    homeroomResults,
    validation,
    stats: {
      totalAssignments: assignments.length,
      placedAssignments: assignments.length - unplaced.length,
      totalEntries: grid.entries.length,
      hardViolationCount: validation.hardViolations.length,
      softViolationCount: validation.softViolations.length,
      daysUsed: DAYS.length,
    },
  };
}
