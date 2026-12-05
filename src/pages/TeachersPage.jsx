import React, { useState } from 'react';
import { Plus, Pencil, Trash2, SlidersHorizontal, Clock, Home } from 'lucide-react';
import { useData } from '../context/DataContext';
import { COLLECTIONS, saveRecord, removeRecord } from '../services/firestoreService';
import { DAYS, PERIODS, SPECIAL_LOAD_RULES, RESERVED_ACTIVITY, getRuleById } from '../lib/constants';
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
  code: '',
  name: '',
  education: '',
  position: '',
  departmentId: '',
  loadRuleId: 'regular_pvc',
  unavailableSlots: [],
  homeroom: { enabled: false, day: 'mon', period: 1, groupId: '' },
};

export default function TeachersPage() {
  const { teachers, departments, studentGroups, notify } = useData();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [softModalTeacher, setSoftModalTeacher] = useState(null);
  const [softForm, setSoftForm] = useState({ unavailableSlots: [], homeroom: EMPTY.homeroom });
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const deptMap = Object.fromEntries(departments.map((d) => [d.id, d.name]));
  const groupMap = Object.fromEntries(studentGroups.map((g) => [g.id, g.shortName]));

  const filtered = teachers.filter((t) =>
    `${t.code} ${t.name} ${t.position} ${t.education}`.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY, departmentId: departments[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      code: item.code || '',
      name: item.name || '',
      education: item.education || '',
      position: item.position || '',
      departmentId: item.departmentId || departments[0]?.id || '',
      loadRuleId: item.loadRuleId || 'regular_pvc',
      unavailableSlots: item.unavailableSlots || [],
      homeroom: item.homeroom || EMPTY.homeroom,
    });
    setModalOpen(true);
  };

  const openSoftModal = (item) => {
    setSoftModalTeacher(item);
    setSoftForm({
      unavailableSlots: [...(item.unavailableSlots || [])],
      homeroom: {
        enabled: Boolean(item.homeroom?.enabled),
        day: item.homeroom?.day || 'mon',
        period: Number(item.homeroom?.period || 1),
        groupId: item.homeroom?.groupId || '',
      },
    });
  };

  const toggleUnavailableSlot = (dayId, periodNum) => {
    const key = `${dayId}-${periodNum}`;
    setSoftForm((prev) => {
      const exists = prev.unavailableSlots.includes(key);
      return {
        ...prev,
        unavailableSlots: exists
          ? prev.unavailableSlots.filter((s) => s !== key)
          : [...prev.unavailableSlots, key],
      };
    });
  };

  const toggleWholeDay = (dayId) => {
    const dayKeys = PERIODS.map((p) => `${dayId}-${p.num}`);
    setSoftForm((prev) => {
      const allSelected = dayKeys.every((k) => prev.unavailableSlots.includes(k));
      if (allSelected) {
        return {
          ...prev,
          unavailableSlots: prev.unavailableSlots.filter((k) => !dayKeys.includes(k)),
        };
      }
      const next = new Set([...prev.unavailableSlots, ...dayKeys]);
      return { ...prev, unavailableSlots: Array.from(next) };
    });
  };

  const handleSaveSoft = async () => {
    if (!softModalTeacher) return;
    if (
      softForm.homeroom.enabled &&
      softForm.homeroom.day === RESERVED_ACTIVITY.day &&
      RESERVED_ACTIVITY.periods.includes(Number(softForm.homeroom.period))
    ) {
      return notify('ไม่สามารถตั้ง Home Room ในวันพุธ คาบ 8–9 ได้ (สงวนไว้สำหรับคาบกิจกรรม)', 'error');
    }
    try {
      setSaving(true);
      await saveRecord(COLLECTIONS.teachers, {
        ...softModalTeacher,
        unavailableSlots: softForm.unavailableSlots,
        homeroom: {
          ...softForm.homeroom,
          period: Number(softForm.homeroom.period),
        },
      });
      notify(`บันทึกเงื่อนไขรองของ ${softModalTeacher.name} เรียบร้อย`);
      setSoftModalTeacher(null);
    } catch (err) {
      notify(`บันทึกไม่สำเร็จ: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      return notify('กรุณากรอกรหัสและชื่อ-สกุลครู', 'error');
    }
    try {
      setSaving(true);
      await saveRecord(COLLECTIONS.teachers, {
        id: editing?.id || `t-${form.code.trim()}`,
        code: form.code.trim(),
        name: form.name.trim(),
        education: form.education.trim(),
        position: form.position.trim(),
        departmentId: form.departmentId,
        loadRuleId: form.loadRuleId,
        unavailableSlots: form.unavailableSlots || [],
        homeroom: form.homeroom || EMPTY.homeroom,
      });
      notify(editing ? 'แก้ไขข้อมูลครูเรียบร้อย' : 'เพิ่มข้อมูลครูเรียบร้อย');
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
      await removeRecord(COLLECTIONS.teachers, deleting.id);
      notify('ลบข้อมูลครูเรียบร้อย');
      setDeleting(null);
    } catch (err) {
      notify(`ลบไม่สำเร็จ: ${err.message}`, 'error');
    }
  };

  const dayLabel = (dayId) => DAYS.find((d) => d.id === dayId)?.label || dayId;

  return (
    <div>
      <PageHeader
        title="ข้อมูลครูและเงื่อนไขรอง (Soft Constraints)"
        subtitle="จัดการรายชื่อครู ตำแหน่ง เกณฑ์ภาระงาน วัน/คาบที่ไม่สะดวกสอน และคาบ Home Room"
        actions={
          <Button onClick={openAdd}>
            <Plus className="w-4 h-4" /> เพิ่มข้อมูลครู
          </Button>
        }
      />

      <div className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="ค้นหารหัส ชื่อครู หรือตำแหน่ง..." />
      </div>

      <Card padding="p-0" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">รหัส</th>
                <th className="px-4 py-3 font-semibold">ชื่อ-สกุล / วุฒิการศึกษา</th>
                <th className="px-4 py-3 font-semibold">ตำแหน่ง / แผนก</th>
                <th className="px-4 py-3 font-semibold">เกณฑ์ขั้นต่ำ</th>
                <th className="px-4 py-3 font-semibold">เงื่อนไขรอง (Soft)</th>
                <th className="px-4 py-3 font-semibold text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    ไม่พบข้อมูลครู
                  </td>
                </tr>
              ) : (
                filtered.map((t) => {
                  const rule = getRuleById(t.loadRuleId);
                  const unavailCount = t.unavailableSlots?.length || 0;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-mono text-indigo-700 font-medium">{t.code}</td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{t.name}</div>
                        <div className="text-xs text-slate-500">{t.education || '-'}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-slate-800">{t.position || 'ครูผู้สอน'}</div>
                        <div className="text-xs text-slate-400">{deptMap[t.departmentId] || '-'}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge color="blue">
                          {rule.label} ({rule.minHours} ชม.)
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {unavailCount > 0 && (
                            <Badge color="amber">
                              <Clock className="w-3 h-3" /> งดสอน {unavailCount} คาบ
                            </Badge>
                          )}
                          {t.homeroom?.enabled && (
                            <Badge color="purple">
                              <Home className="w-3 h-3" /> HR {dayLabel(t.homeroom.day)} คาบ {t.homeroom.period}
                              {t.homeroom.groupId ? ` (${groupMap[t.homeroom.groupId] || ''})` : ''}
                            </Badge>
                          )}
                          {unavailCount === 0 && !t.homeroom?.enabled && (
                            <span className="text-xs text-slate-400">ไม่ระบุเงื่อนไข</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openSoftModal(t)}
                          title="ตั้งค่าวัน/คาบไม่สะดวก และ Home Room"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" /> เงื่อนไขรอง
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(t)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-500 hover:bg-rose-50"
                          onClick={() => setDeleting(t)}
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

      {/* Add / Edit Teacher Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'แก้ไขข้อมูลครู' : 'เพิ่มข้อมูลครูใหม่'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="รหัสครู" required>
              <input
                type="text"
                className={inputClass}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="เช่น 901001"
              />
            </FormField>

            <FormField label="แผนกวิชา">
              <select
                className={inputClass}
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
              >
                <option value="">-- เลือกแผนกวิชา --</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} - {d.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="ชื่อ-สกุล" required>
            <input
              type="text"
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="เช่น นายปริญญา จำเนียรพล"
            />
          </FormField>

          <FormField label="วุฒิการศึกษา">
            <input
              type="text"
              className={inputClass}
              value={form.education}
              onChange={(e) => setForm({ ...form, education: e.target.value })}
              placeholder="เช่น วิทยาศาสตรมหาบัณฑิต"
            />
          </FormField>

          <FormField label="ตำแหน่ง / หน้าที่พิเศษ">
            <input
              type="text"
              className={inputClass}
              value={form.position}
              onChange={(e) => setForm({ ...form, position: e.target.value })}
              placeholder="เว้นว่างหากเป็นครูผู้สอนปกติ"
            />
          </FormField>

          <FormField label="เกณฑ์ชั่วโมงสอนขั้นต่ำ (เงื่อนไขพิเศษ)">
            <select
              className={inputClass}
              value={form.loadRuleId}
              onChange={(e) => setForm({ ...form, loadRuleId: e.target.value })}
            >
              {SPECIAL_LOAD_RULES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} — ขั้นต่ำ {r.minHours} ชม./สัปดาห์ (2 ระดับ: {r.twoLevel})
                </option>
              ))}
            </select>
          </FormField>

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

      {/* Soft Constraints Modal */}
      <Modal
        open={Boolean(softModalTeacher)}
        onClose={() => setSoftModalTeacher(null)}
        title={`ตั้งค่าเงื่อนไขรอง: ${softModalTeacher?.name || ''}`}
        subtitle="เงื่อนไขรอง (Soft Constraints) ระบบจะพยายามจัดให้ตรงที่สุด หากทำไม่ได้โดยไม่ชนเงื่อนไขหลักจะแจ้งให้ทราบ"
        maxWidth="max-w-4xl"
      >
        <div className="space-y-6">
          {/* 1. Home Room */}
          <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200/80 space-y-3">
            <label className="flex items-center gap-2 font-semibold text-purple-900 cursor-pointer">
              <input
                type="checkbox"
                checked={softForm.homeroom.enabled}
                onChange={(e) =>
                  setSoftForm((prev) => ({
                    ...prev,
                    homeroom: { ...prev.homeroom, enabled: e.target.checked },
                  }))
                }
                className="rounded border-purple-300 text-purple-600 focus:ring-purple-500"
              />
              <Home className="w-4 h-4" />
              <span>กำหนดคาบ Home Room (จำนวน 1 คาบ/สัปดาห์)</span>
            </label>

            {softForm.homeroom.enabled && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <FormField label="วัน">
                  <select
                    className={inputClass}
                    value={softForm.homeroom.day}
                    onChange={(e) =>
                      setSoftForm((prev) => ({
                        ...prev,
                        homeroom: { ...prev.homeroom, day: e.target.value },
                      }))
                    }
                  >
                    {DAYS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="คาบที่">
                  <select
                    className={inputClass}
                    value={softForm.homeroom.period}
                    onChange={(e) =>
                      setSoftForm((prev) => ({
                        ...prev,
                        homeroom: { ...prev.homeroom, period: Number(e.target.value) },
                      }))
                    }
                  >
                    {PERIODS.map((p) => (
                      <option key={p.num} value={p.num}>
                        คาบ {p.num} ({p.label})
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="กลุ่มที่ปรึกษา (ถ้ามี)">
                  <select
                    className={inputClass}
                    value={softForm.homeroom.groupId}
                    onChange={(e) =>
                      setSoftForm((prev) => ({
                        ...prev,
                        homeroom: { ...prev.homeroom, groupId: e.target.value },
                      }))
                    }
                  >
                    <option value="">-- ไม่ระบุกลุ่ม --</option>
                    {studentGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.shortName} ({g.level})
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
            )}
          </div>

          {/* 2. Unavailable Slots */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h4 className="font-semibold text-slate-800 text-sm">
                  เลือกวันและคาบที่ต้องการงดสอน (คลิกเพื่อเปิด/ปิด)
                </h4>
                <p className="text-xs text-slate-500">
                  สีส้ม = ต้องการไม่สอนในช่วงเวลานี้ (คลิกชื่อวันเพื่อเลือกทั้งวัน)
                </p>
              </div>
              {softForm.unavailableSlots.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSoftForm((prev) => ({ ...prev, unavailableSlots: [] }))}
                >
                  ล้างทั้งหมด
                </Button>
              )}
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-center border-collapse">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-2 border-b border-r border-slate-200 text-left min-w-[90px]">
                      วัน / คาบ
                    </th>
                    {PERIODS.map((p) => (
                      <th key={p.num} className="p-2 border-b border-r border-slate-200 last:border-r-0">
                        <div className="font-bold">{p.num}</div>
                        <div className="text-[10px] font-normal text-slate-400">{p.start}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((d) => (
                    <tr key={d.id} className="border-b border-slate-200 last:border-b-0">
                      <td className="p-2 border-r border-slate-200 text-left font-medium bg-slate-50/70">
                        <button
                          type="button"
                          onClick={() => toggleWholeDay(d.id)}
                          className="hover:text-indigo-600 cursor-pointer"
                          title="คลิกเพื่อเลือก/ยกเลิกทั้งวัน"
                        >
                          {d.label}
                        </button>
                      </td>
                      {PERIODS.map((p) => {
                        const key = `${d.id}-${p.num}`;
                        const isWedAct =
                          d.id === RESERVED_ACTIVITY.day && RESERVED_ACTIVITY.periods.includes(p.num);
                        const selected = softForm.unavailableSlots.includes(key);
                        if (isWedAct) {
                          return (
                            <td
                              key={p.num}
                              className="p-1.5 border-r border-slate-200 last:border-r-0 bg-slate-100 text-slate-400 text-[10px]"
                            >
                              กิจกรรม
                            </td>
                          );
                        }
                        return (
                          <td
                            key={p.num}
                            className="p-1 border-r border-slate-200 last:border-r-0"
                          >
                            <button
                              type="button"
                              onClick={() => toggleUnavailableSlot(d.id, p.num)}
                              className={`w-full h-8 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-amber-500 text-white shadow-xs'
                                  : 'bg-white hover:bg-slate-100 text-slate-400'
                              }`}
                            >
                              {selected ? 'งด' : 'ว่าง'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setSoftModalTeacher(null)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSaveSoft} disabled={saving}>
              {saving ? 'กำลังบันทึก...' : 'บันทึกเงื่อนไขรอง'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        message={`ต้องการลบข้อมูลครู "${deleting?.name}" (${deleting?.code}) ใช่หรือไม่?`}
      />
    </div>
  );
}
