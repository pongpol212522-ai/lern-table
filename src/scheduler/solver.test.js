import { describe, it, expect } from 'vitest';
import {
  SEED_TEACHERS,
  SEED_STUDENT_GROUPS,
  SEED_ROOMS,
  SEED_SUBJECTS,
  SEED_ASSIGNMENTS,
} from '../lib/seedData';
import { generateSchedule } from './solver';
import { validateSchedule, isReservedActivitySlot } from './constraints';

describe('Timetable Auto-Scheduler (Hard & Soft Constraints)', () => {
  it('schedules all seed assignments with ZERO hard constraint violations', () => {
    const result = generateSchedule({
      teachers: SEED_TEACHERS,
      studentGroups: SEED_STUDENT_GROUPS,
      rooms: SEED_ROOMS,
      subjects: SEED_SUBJECTS,
      assignments: SEED_ASSIGNMENTS,
    });

    expect(result.unplaced).toEqual([]);
    expect(result.validation.isValidHard).toBe(true);
    expect(result.validation.hardViolations).toEqual([]);

    // Verify Wednesday periods 8-9 are strictly reserved for activity
    const wed89NonActivity = result.entries.filter(
      (e) =>
        e.type !== 'activity' &&
        e.day === 'wed' &&
        Array.from({ length: e.duration }, (_, i) => e.startPeriod + i).some((p) =>
          isReservedActivitySlot(e.day, p)
        )
    );
    expect(wed89NonActivity).toEqual([]);

    // Verify activity entry exists on Wednesday 8-9
    const activity = result.entries.find((e) => e.type === 'activity');
    expect(activity).toBeDefined();
    expect(activity.day).toBe('wed');
    expect(activity.startPeriod).toBe(8);
    expect(activity.duration).toBe(2);

    // Verify all entries fall within Mon-Fri, periods 1-11
    for (const e of result.entries) {
      expect(['mon', 'tue', 'wed', 'thu', 'fri']).toContain(e.day);
      expect(e.startPeriod).toBeGreaterThanOrEqual(1);
      expect(e.startPeriod + e.duration - 1).toBeLessThanOrEqual(11);
    }
  });

  it('respects Soft Constraints (teacher unavailability and Home Room)', () => {
    const customTeachers = SEED_TEACHERS.map((t) => {
      if (t.id === 't-901002') {
        return {
          ...t,
          unavailableSlots: ['mon-1', 'mon-2', 'mon-3'],
          homeroom: { enabled: true, day: 'tue', period: 1, groupId: 'g-693190101' },
        };
      }
      return t;
    });

    const result = generateSchedule({
      teachers: customTeachers,
      studentGroups: SEED_STUDENT_GROUPS,
      rooms: SEED_ROOMS,
      subjects: SEED_SUBJECTS,
      assignments: SEED_ASSIGNMENTS,
    });

    expect(result.validation.isValidHard).toBe(true);
    expect(result.unplaced).toEqual([]);

    // Home Room placed at requested Tuesday period 1
    const hr = result.entries.find((e) => e.type === 'homeroom' && e.teacherId === 't-901002');
    expect(hr).toBeDefined();
    expect(hr.day).toBe('tue');
    expect(hr.startPeriod).toBe(1);
    expect(hr.duration).toBe(1);

    // Teacher t-901002 avoided mon-1, mon-2, mon-3
    const monMorning = result.entries.filter(
      (e) =>
        e.teacherId === 't-901002' &&
        e.day === 'mon' &&
        e.startPeriod <= 3
    );
    expect(monMorning).toEqual([]);
  });

  it('detects manual lunch break violation when a group is booked at both period 4 and 5', () => {
    const badEntries = [
      {
        id: 'e1',
        type: 'class',
        day: 'mon',
        startPeriod: 4,
        duration: 1,
        teacherId: 't-901001',
        groupIds: ['g-692190101'],
        subjectCode: 'TEST-1',
        roomId: 'r-it1',
      },
      {
        id: 'e2',
        type: 'class',
        day: 'mon',
        startPeriod: 5,
        duration: 1,
        teacherId: 't-901002',
        groupIds: ['g-692190101'],
        subjectCode: 'TEST-2',
        roomId: 'r-it2',
      },
    ];

    const check = validateSchedule({
      entries: badEntries,
      teachers: SEED_TEACHERS,
      studentGroups: SEED_STUDENT_GROUPS,
      rooms: SEED_ROOMS,
    });

    expect(check.isValidHard).toBe(false);
    expect(check.hardViolations.some((v) => v.type === 'NO_LUNCH_BREAK')).toBe(true);
  });
});
