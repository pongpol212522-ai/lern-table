import React, { useState, useMemo, useEffect } from 'react';
import {
  Wand2,
  Save,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Lock,
  Unlock,
  Users,
  GraduationCap,
  DoorOpen,
  Printer,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { DAYS, PERIODS, HARD_LOAD_LIMITS } from '../lib/constants';
import { validatePreFlight, validateSchedule } from '../scheduler/constraints';
import { generateSchedule } from '../scheduler/solver';
import TimetableGrid from '../components/timetable/TimetableGrid';
import {
  PageHeader,
  Card,
  Button,
  Badge,
  Modal,
  FormField,
  inputClass,
} from '../components/common/UI';

export default function SchedulerPage({ onNavigate }) {
  const {
    activeSemester,
    teachers,
    studentGroups,
    rooms,
    subjects,
    semesterAssignments,
    schedule,
    updateSchedule,
    notify,
  } = useData();

  const [entries, setEntries] = useState([]);
  const [lastResult, setLastResult] = useState(null);
  const [strictLoadMode, setStrictLoadMode] = useState(false);
  const [viewMode, setViewMode] = useState('teacher'); // 'teacher' | 'group' | 'room'
  const [selectedId, setSelectedId] = useState('');
  const [editingEntry, setEditingEntry] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const teacherMap = useMemo(() => Object.fromEntries(teachers.map((t) => [t.id, t])), [teachers]);
  const groupMap = useMemo(() => Object.fromEntries(studentGroups.map((g) => [g.id, g])), [studentGroups]);
  const roomMap = useMemo(() => Object.fromEntries(rooms.map((r) => [r.id, r])), [rooms]);

  // Sync entries from Firestore schedule
  useEffect(() => {
    if (schedule?.entries) {
      setEntries(schedule.entries);
      setDirty(false);
    } else {
      setEntries([]);
      setDirty(false);
    }
  }, [schedule]);

  // Default selected entity when viewMode or entities change
  useEffect(() => {
    const list =
      viewMode === 'teacher' ? teachers : viewMode === 'group' ? studentGroups : rooms;
    if (list.length > 0 && !list.some((x) => x.id === selectedId)) {
      setSelectedId(list[0].id);
    }
  }, [viewMode, teachers, studentGroups, rooms, selectedId]);

  const preFlight = useMemo(
    () =>
      validatePreFlight({
        teachers,
        studentGroups,
        rooms,
        subjects,
        assignments: semesterAssignments,
        includeActivity: true,
        includeHomeroom: true,
      }),
    [teachers, studentGroups, rooms, subjects, semesterAssignments]
  );

  const liveValidation = useMemo(
    () =>
      validateSchedule({
        entries,
        teachers,
        studentGroups,
        rooms,
      }),
    [entries, teachers, studentGroups, rooms]
  );

  const handleAutoSchedule = () => {
    if (preFlight.hardErrors.length > 0) {
      return notify('ไม่สามารถจัดตารางได้ เนื่องจากมีข้อผิดพลาดหลัก กรุณาตรวจสอบรายการแจ้งเตือน', 'error');
    }
    if (strictLoadMode && preFlight.warnings.length > 0) {
      return notify(
        `โหมดเคร่งครัด: มีครู ${preFlight.warnings.length} คนที่ภาระงานต่ำกว่า ${HARD_LOAD_LIMITS.min} คาบ`,
        'error'
      );
    }

    const lockedEntries = entries.filter((e) => e.locked && e.type !== 'activity');
    const result = generateSchedule({
      teachers,
      studentGroups,
      rooms,
      subjects,
      assignments: semesterAssignments,
      lockedEntries,
    });

    setEntries(result.entries);
    setLastResult(result);
    setDirty(true);

    if (result.unplaced.length === 0 && result.validation.isValidHard) {
      notify(`จัดตารางสอนอัตโนมัติสำเร็จครบ ${result.stats.placedAssignments} รายการ!`);
    } else {
      notify(
        `จัดตารางเสร็จสิ้น (จัดได้ ${result.stats.placedAssignments}/${result.stats.totalAssignments} รายการ)`,
        result.unplaced.length > 0 ? 'error' : 'success'
      );
    }
  };

  const handleSaveSchedule = async () => {
    try {
      setSaving(true);
      await updateSchedule({
        entries,
        unplaced: lastResult?.unplaced || [],
        homeroomResults: lastResult?.homeroomResults || [],
        stats: {
          totalEntries: entries.length,
          hardViolationCount: liveValidation.hardViolations.length,
          softViolationCount: liveValidation.softViolations.length,
        },
      });
      setDirty(false);
      notify('บันทึกตารางสอนลง Firebase Firestore เรียบร้อยแล้ว');
    } catch (err) {
      notify(`บันทึกไม่สำเร็จ: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClearUnlocked = () => {
    const kept = entries.filter((e) => e.locked);
    setEntries(kept);
    setDirty(true);
    notify('ล้างรายการที่ไม่ได้ล็อกออกแล้ว');
  };

  const openEntryModal = (entry) => {
    if (entry.type === 'activity') {
      notify('วันพุธ คาบ 8–9 สงวนไว้สำหรับคาบกิจกรรมตามเงื่อนไขหลัก (ไม่สามารถย้ายได้)', 'error');
      return;
    }
    setEditingEntry(entry);
    setEditForm({
      day: entry.day,
      startPeriod: entry.startPeriod,
      roomId: entry.roomId || '',
      locked: Boolean(entry.locked),
    });
  };

  const handleSaveEntryEdit = (e) => {
    e.preventDefault();
    if (!editingEntry || !editForm) return;
    const updated = {
      ...editingEntry,
      day: editForm.day,
      startPeriod: Number(editForm.startPeriod),
      roomId: editForm.roomId,
      locked: Boolean(editForm.locked),
    };

    const nextEntries = entries.map((x) => (x.id === editingEntry.id ? updated : x));
    const check = validateSchedule({
      entries: nextEntries,
      teachers,
      studentGroups,
      rooms,
    });

    if (!check.isValidHard) {
      const firstErr = check.hardViolations[0]?.message || 'ขัดต่อเงื่อนไขหลัก (Hard Constraint)';
      return notify(`ไม่สามารถย้ายได้: ${firstErr}`, 'error');
    }

    setEntries(nextEntries);
    setDirty(true);
    setEditingEntry(null);
    notify('อัปเดตคาบสอนเรียบร้อย (อย่าลืมกดบันทึกตาราง)');
  };

  const handleDeleteEntry = () => {
    if (!editingEntry) return;
    setEntries((prev) => prev.filter((x) => x.id !== editingEntry.id));
    setDirty(true);
    setEditingEntry(null);
    notify('ลบคาบสอนนี้ออกจากตารางแล้ว');
  };

  // Filter entries for current viewMode & selectedId
  const visibleEntries = useMemo(() => {
    if (!selectedId) return [];
    if (viewMode === 'teacher') {
      return entries.filter((e) => e.teacherId === selectedId || e.type === 'activity');
    }
    if (viewMode === 'group') {
      return entries.filter((e) => (e.groupIds || []).includes(selectedId));
    }
    return entries.filter((e) => e.roomId === selectedId);
  }, [entries, viewMode, selectedId]);

  const entityList =
    viewMode === 'teacher' ? teachers : viewMode === 'group' ? studentGroups : rooms;
  const selectedTeacher = viewMode === 'teacher' ? teacherMap[selectedId] : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="จัดตารางสอนอัตโนมัติ (Timetable Scheduler)"
        subtitle={`ภาคเรียนที่ ${activeSemester?.label || '-'} • จันทร์–ศุกร์ 11 คาบ (08:30–19:30) • พักเที่ยงคาบ 4/5 • พุธคาบ 8–9 กิจกรรม`}
        actions={
          <>
            <Button variant="primary" onClick={handleAutoSchedule}>
              <Wand2 className="w-4 h-4" /> จัดตารางอัตโนมัติ
            </Button>
            <Button
              variant="success"
              onClick={handleSaveSchedule}
              disabled={saving || entries.length === 0}
            >
              <Save className="w-4 h-4" /> {saving ? 'กำลังบันทึก...' : dirty ? 'บันทึกตาราง*' : 'บันทึกตาราง'}
            </Button>
            {entries.length > 0 && (
              <Button variant="secondary" onClick={() => onNavigate('print')}>
                <Printer className="w-4 h-4" /> พิมพ์ฟอร์มทางการ
              </Button>
            )}
          </>
        }
      />

      {/* Pre-flight & Validation Status Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card padding="p-4" className="lg:col-span-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
              {liveValidation.isValidHard && preFlight.hardErrors.length === 0 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-rose-600" />
              )}
              <span>สถานะตรวจสอบเงื่อนไข (Hard & Soft Constraints)</span>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={strictLoadMode}
                onChange={(e) => setStrictLoadMode(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              <span>โหมดเคร่งครัด (บล็อกหากครูสอนต่ำกว่า 18 คาบ)</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge color={liveValidation.isValidHard ? 'emerald' : 'rose'}>
              Hard Constraints: {liveValidation.isValidHard ? 'ผ่านทั้งหมด' : `พบปัญหา ${liveValidation.hardViolations.length} จุด`}
            </Badge>
            <Badge color={liveValidation.softViolations.length === 0 ? 'emerald' : 'amber'}>
              Soft Constraints: {liveValidation.softViolations.length === 0 ? 'ตรงเงื่อนไขครบ' : `มีข้อจำกัด ${liveValidation.softViolations.length} จุด`}
            </Badge>
            <Badge color="indigo">
              คาบในตาราง: {entries.length} ช่วง ({semesterAssignments.length} รายการสอน)
            </Badge>
          </div>

          {preFlight.hardErrors.length > 0 && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 space-y-1">
              <div className="font-semibold">ข้อผิดพลาดหลักที่ต้องแก้ไขก่อนจัดตาราง:</div>
              {preFlight.hardErrors.map((err, i) => (
                <div key={i}>• {err.message}</div>
              ))}
            </div>
          )}

          {preFlight.warnings.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                แจ้งเตือนภาระงานครูต่ำกว่าเกณฑ์ {HARD_LOAD_LIMITS.min} คาบ/สัปดาห์ ({preFlight.warnings.length} คน):
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {preFlight.warnings.map((w, i) => (
                  <span key={i}>• {w.message}</span>
                ))}
              </div>
            </div>
          )}

          {lastResult?.unplaced?.length > 0 && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 space-y-1">
              <div className="font-semibold">รายวิชาที่ไม่สามารถจัดลงตารางได้ ({lastResult.unplaced.length} รายการ):</div>
              {lastResult.unplaced.map((u, i) => (
                <div key={i}>
                  • {u.subjectCode} {u.subjectName} ({u.teacherName}, {u.hours} ชม.) — {u.reason}
                </div>
              ))}
            </div>
          )}

          {liveValidation.softViolations.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-amber-800 space-y-1">
              <div className="font-semibold">รายละเอียดเงื่อนไขรอง (Soft Constraints) ที่ไม่สามารถจัดตามความต้องการได้:</div>
              {liveValidation.softViolations.map((s, i) => (
                <div key={i}>• {s.message}</div>
              ))}
            </div>
          )}
        </Card>

        <Card padding="p-4" className="flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-2">มุมมองตารางสอน</div>
            <div className="grid grid-cols-3 gap-1.5 mb-3">
              {[
                { id: 'teacher', label: 'รายครู', icon: Users },
                { id: 'group', label: 'รายกลุ่ม', icon: GraduationCap },
                { id: 'room', label: 'รายห้อง', icon: DoorOpen },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                      viewMode === m.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className={inputClass}
            >
              {entityList.map((item) => (
                <option key={item.id} value={item.id}>
                  {viewMode === 'teacher'
                    ? `${item.code} - ${item.name}`
                    : viewMode === 'group'
                    ? `${item.shortName} (${item.level}) - ${item.name}`
                    : `${item.code} - ${item.name}`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-[11px] text-slate-400">คลิกที่คาบเรียนเพื่อย้าย/ล็อก</span>
            {entries.length > 0 && (
              <button
                type="button"
                onClick={handleClearUnlocked}
                className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> ล้างคาบไม่ล็อก
              </button>
            )}
          </div>
        </Card>
      </div>

      {/* Main Timetable Grid */}
      {entries.length === 0 ? (
        <Card className="py-16 text-center">
          <Wand2 className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-800">ยังไม่มีตารางสอนในภาคเรียนนี้</h3>
          <p className="text-sm text-slate-500 mt-1 mb-4">
            กดปุ่ม &quot;จัดตารางอัตโนมัติ&quot; เพื่อสร้างตารางสอนตาม Hard &amp; Soft Constraints ทันที
          </p>
          <Button onClick={handleAutoSchedule}>
            <Wand2 className="w-4 h-4" /> เริ่มจัดตารางสอนอัตโนมัติ
          </Button>
        </Card>
      ) : (
        <TimetableGrid
          entries={visibleEntries}
          viewMode={viewMode}
          selectedEntity={selectedTeacher}
          teacherMap={teacherMap}
          groupMap={groupMap}
          roomMap={roomMap}
          onSelectEntry={openEntryModal}
          unavailableSlots={selectedTeacher?.unavailableSlots || []}
        />
      )}

      {/* Edit / Move Entry Modal */}
      <Modal
        open={Boolean(editingEntry)}
        onClose={() => setEditingEntry(null)}
        title={`ปรับแก้คาบสอน: ${editingEntry?.subjectCode || ''}`}
        subtitle={editingEntry?.subjectName}
        maxWidth="max-w-md"
      >
        {editForm && (
          <form onSubmit={handleSaveEntryEdit} className="space-y-4">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <div>
                <strong>ครูผู้สอน:</strong> {teacherMap[editingEntry.teacherId]?.name || '-'}
              </div>
              <div>
                <strong>กลุ่มเรียน:</strong>{' '}
                {(editingEntry.groupIds || []).map((gid) => groupMap[gid]?.shortName || gid).join(', ') || '-'}
              </div>
              <div>
                <strong>ความยาวคาบ:</strong> {editingEntry.duration} คาบต่อเนื่อง
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="วัน">
                <select
                  className={inputClass}
                  value={editForm.day}
                  onChange={(e) => setEditForm({ ...editForm, day: e.target.value })}
                >
                  {DAYS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="คาบเริ่มต้น">
                <select
                  className={inputClass}
                  value={editForm.startPeriod}
                  onChange={(e) => setEditForm({ ...editForm, startPeriod: Number(e.target.value) })}
                >
                  {PERIODS.filter((p) => p.num + editingEntry.duration - 1 <= PERIODS.length).map(
                    (p) => (
                      <option key={p.num} value={p.num}>
                        คาบ {p.num} ({p.start}–{PERIODS[p.num + editingEntry.duration - 2]?.end})
                      </option>
                    )
                  )}
                </select>
              </FormField>
            </div>

            <FormField label="ห้องเรียน / สถานที่">
              <select
                className={inputClass}
                value={editForm.roomId}
                onChange={(e) => setEditForm({ ...editForm, roomId: e.target.value })}
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} — {r.name}
                  </option>
                ))}
              </select>
            </FormField>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editForm.locked}
                onChange={(e) => setEditForm({ ...editForm, locked: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600"
              />
              {editForm.locked ? <Lock className="w-4 h-4 text-indigo-600" /> : <Unlock className="w-4 h-4 text-slate-400" />}
              <span>ปักหมุดล็อกคาบนี้ (ไม่ให้จัดใหม่อัตโนมัติย้าย)</span>
            </label>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <Button variant="danger" size="sm" onClick={handleDeleteEntry}>
                <Trash2 className="w-4 h-4" /> ลบคาบนี้
              </Button>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setEditingEntry(null)}>
                  ยกเลิก
                </Button>
                <Button type="submit">ยืนยันการย้าย</Button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
