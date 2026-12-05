import React, { useState, useMemo } from 'react';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';
import { useData } from '../context/DataContext';
import { COLLECTIONS, saveRecord, removeRecord } from '../services/firestoreService';
import { SPLIT_PATTERNS, HARD_LOAD_LIMITS } from '../lib/constants';
import { calculateTeacherLoads } from '../scheduler/constraints';
import {
  PageHeader,
  Card,
  Button,
  Badge,
  Modal,
  ConfirmDialog,
  FormField,
  SearchInput,
  inputClass,
} from '../components/common/UI';

const EMPTY = {
  subjectId: '',
  teacherId: '',
  groupIds: [],
  hours: 3,
  roomId: '',
  splitPattern: 'auto',
};

export default function AssignmentsPage() {
  const {
    activeSemesterId,
    activeSemester,
    teachers,
    subjects,
    studentGroups,
    rooms,
    semesterAssignments,
    notify,
  } = useData();

  const [search, setSearch] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const teacherMap = useMemo(() => Object.fromEntries(teachers.map((t) => [t.id, t])), [teachers]);
  const groupMap = useMemo(() => Object.fromEntries(studentGroups.map((g) => [g.id, g])), [studentGroups]);
  const roomMap = useMemo(() => Object.fromEntries(rooms.map((r) => [r.id, r])), [rooms]);

  const teacherLoads = useMemo(
    () =>
      calculateTeacherLoads({
        teachers,
        assignments: semesterAssignments,
        includeActivity: true,
        includeHomeroom: true,
      }),
    [teachers, semesterAssignments]
  );

  const filtered = semesterAssignments.filter((a) => {
    if (teacherFilter !== 'ALL' && a.teacherId !== teacherFilter) return false;
    const subj = subjectMap[a.subjectId];
    const teacher = teacherMap[a.teacherId];
    const groupsText = (a.groupIds || []).map((id) => groupMap[id]?.shortName || id).join(' ');
    return `${subj?.code || ''} ${subj?.name || ''} ${teacher?.name || ''} ${groupsText}`
      .toLowerCase()
      .includes(search.toLowerCase());
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY,
      subjectId: subjects[0]?.id || '',
      teacherId: teachers[0]?.id || '',
      hours: subjects[0]?.hours || 3,
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      subjectId: item.subjectId || '',
      teacherId: item.teacherId || '',
      groupIds: [...(item.groupIds || [])],
      hours: item.hours || 3,
      roomId: item.roomId || '',
      splitPattern: item.splitPattern || 'auto',
    });
    setModalOpen(true);
  };

  const toggleGroup = (gid) => {
    setForm((prev) => ({
      ...prev,
      groupIds: prev.groupIds.includes(gid)
        ? prev.groupIds.filter((x) => x !== gid)
        : [...prev.groupIds, gid],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!activeSemesterId) return notify('กรุณาสร้างและเลือกภาคเรียนก่อน', 'error');
    if (!form.subjectId || !form.teacherId || form.groupIds.length === 0) {
      return notify('กรุณาเลือกรายวิชา ครูผู้สอน และกลุ่มเรียนอย่างน้อย 1 กลุ่ม', 'error');
    }
    try {
      setSaving(true);
      await saveRecord(COLLECTIONS.assignments, {
        id: editing?.id || `a-${Date.now()}`,
        semesterId: activeSemesterId,
        subjectId: form.subjectId,
        teacherId: form.teacherId,
        groupIds: form.groupIds,
        hours: Number(form.hours || 1),
        roomId: form.roomId || '',
        splitPattern: form.splitPattern || 'auto',
        isCombined: form.groupIds.length > 1,
      });
      notify(editing ? 'แก้ไขการมอบหมายงานสอนเรียบร้อย' : 'เพิ่มการมอบหมายงานสอนเรียบร้อย');
      setModalOpen(false);
    } catch (err) {
      notify(`ผิดพลาด: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await removeRecord(COLLECTIONS.assignments, deleting.id);
      notify('ลบรายการมอบหมายงานสอนเรียบร้อย');
      setDeleting(null);
    } catch (err) {
      notify(`ลบไม่สำเร็จ: ${err.message}`, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="มอบหมายงานสอน (วิชา + ครูผู้สอน)"
        subtitle={`ภาคเรียนที่ ${activeSemester?.label || '-'} • กำหนดรายวิชา ครูผู้สอน กลุ่มเรียน (แยกหรือเรียนรวม) และตรวจสอบภาระงาน 18–50 คาบ`}
        actions={
          <Button onClick={openAdd}>
            <Plus className="w-4 h-4" /> เพิ่มรายการสอน
          </Button>
        }
      />

      {/* Teacher Load Chips */}
      <Card padding="p-4">
        <div className="text-xs font-semibold text-slate-500 mb-2.5 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          กรองตามครูผู้สอน พร้อมสรุปชั่วโมงรวม (เกณฑ์ {HARD_LOAD_LIMITS.min}–{HARD_LOAD_LIMITS.max} คาบ/สัปดาห์)
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTeacherFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              teacherFilter === 'ALL'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            ทั้งหมด ({semesterAssignments.length} รายการ)
          </button>
          {teacherLoads.map((tl) => {
            const active = teacherFilter === tl.teacher.id;
            const statusDot =
              tl.status === 'ok'
                ? 'bg-emerald-500'
                : tl.status === 'over'
                ? 'bg-rose-500'
                : 'bg-amber-400';
            return (
              <button
                key={tl.teacher.id}
                type="button"
                onClick={() => setTeacherFilter(tl.teacher.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : statusDot}`} />
                <span>{tl.teacher.name.replace(/^(นาย|นางสาว|นาง)/, '')}</span>
                <span className={active ? 'text-indigo-200' : 'text-slate-400'}>
                  ({tl.totalHours} ชม.)
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="flex justify-between items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="ค้นหารหัสวิชา ชื่อวิชา ครู หรือกลุ่ม..." />
        <div className="text-xs text-slate-500">
          แสดง {filtered.length} จาก {semesterAssignments.length} รายการ (รวม{' '}
          {filtered.reduce((s, x) => s + Number(x.hours || 0), 0)} คาบ)
        </div>
      </div>

      <Card padding="p-0" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">รหัสวิชา / ชื่อวิชา</th>
                <th className="px-4 py-3 font-semibold">กลุ่มเรียน</th>
                <th className="px-4 py-3 font-semibold text-center">คาบ/สัปดาห์</th>
                <th className="px-4 py-3 font-semibold">ครูผู้สอน</th>
                <th className="px-4 py-3 font-semibold">ห้องเรียนเริ่มต้น</th>
                <th className="px-4 py-3 font-semibold text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    ยังไม่มีรายการมอบหมายงานสอน
                  </td>
                </tr>
              ) : (
                filtered.map((a) => {
                  const subj = subjectMap[a.subjectId];
                  const teacher = teacherMap[a.teacherId];
                  const room = roomMap[a.roomId];
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs text-indigo-700 font-semibold">
                          {subj?.code || a.subjectId}
                        </div>
                        <div className="font-medium text-slate-900">{subj?.name || '-'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(a.groupIds || []).map((gid) => (
                            <Badge key={gid} color={a.groupIds.length > 1 ? 'purple' : 'blue'}>
                              {groupMap[gid]?.shortName || gid}
                            </Badge>
                          ))}
                          {a.groupIds?.length > 1 && (
                            <span className="text-[11px] text-purple-600 self-center">(เรียนรวม)</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-slate-900">
                        {a.hours}
                      </td>
                      <td className="px-4 py-3 text-slate-800">{teacher?.name || '-'}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {room ? `${room.code} (${room.name})` : <span className="text-slate-400">จัดอัตโนมัติ</span>}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(a)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-500 hover:bg-rose-50"
                          onClick={() => setDeleting(a)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'แก้ไขการมอบหมายงานสอน' : 'เพิ่มรายการมอบหมายงานสอน'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="รายวิชา" required>
            <select
              className={inputClass}
              value={form.subjectId}
              onChange={(e) => {
                const subj = subjectMap[e.target.value];
                setForm({
                  ...form,
                  subjectId: e.target.value,
                  hours: subj?.hours || form.hours,
                  splitPattern: subj?.defaultSplitPattern || 'auto',
                });
              }}
            >
              <option value="">-- เลือกรายวิชา --</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.level}] {s.code} {s.name} ({s.hours} ชม.)
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="ครูผู้สอน" required>
            <select
              className={inputClass}
              value={form.teacherId}
              onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
            >
              <option value="">-- เลือกครูผู้สอน --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} - {t.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="กลุ่มเรียน (เลือกมากกว่า 1 กลุ่มหากเป็นการเรียนรวมในคลาสเดียวกัน)"
            required
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 max-h-44 overflow-y-auto">
              {studentGroups.map((g) => {
                const checked = form.groupIds.includes(g.id);
                return (
                  <label
                    key={g.id}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-800 font-medium'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleGroup(g.id)}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span>{g.shortName}</span>
                    <span className="text-[10px] text-slate-400">({g.level})</span>
                  </label>
                );
              })}
            </div>
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="จำนวนคาบ/สัปดาห์" required>
              <input
                type="number"
                min={1}
                max={10}
                className={inputClass}
                value={form.hours}
                onChange={(e) => setForm({ ...form, hours: Number(e.target.value) })}
              />
            </FormField>

            <FormField label="ห้องเรียนเริ่มต้น (ถ้าต้องการระบุ)">
              <select
                className={inputClass}
                value={form.roomId}
                onChange={(e) => setForm({ ...form, roomId: e.target.value })}
              >
                <option value="">จัดห้องอัตโนมัติ</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} - {r.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="รูปแบบการแบ่งคาบ">
              <select
                className={inputClass}
                value={form.splitPattern}
                onChange={(e) => setForm({ ...form, splitPattern: e.target.value })}
              >
                {SPLIT_PATTERNS.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              ยกเลิก
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'กำลังบันทึก...' : 'บันทึก'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        message="ต้องการลบรายการมอบหมายงานสอนนี้ใช่หรือไม่?"
      />
    </div>
  );
}
