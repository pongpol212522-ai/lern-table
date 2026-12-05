import React, { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { COLLECTIONS, saveRecord, removeRecord } from '../services/firestoreService';
import { LEVELS, ROOM_TYPES, SPLIT_PATTERNS } from '../lib/constants';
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
  theory: 1,
  practice: 2,
  credit: 2,
  hours: 3,
  level: 'ปวช. 1',
  roomType: 'lab',
  defaultSplitPattern: 'auto',
};

export default function SubjectsPage() {
  const { subjects, notify } = useData();
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const filtered = subjects.filter((s) => {
    const matchLevel = levelFilter === 'ALL' || s.level === levelFilter;
    const matchSearch = `${s.code} ${s.name} ${s.level}`
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchLevel && matchSearch;
  });

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      code: item.code || '',
      name: item.name || '',
      theory: item.theory ?? 1,
      practice: item.practice ?? 2,
      credit: item.credit ?? 2,
      hours: item.hours ?? 3,
      level: item.level || 'ปวช. 1',
      roomType: item.roomType || 'lab',
      defaultSplitPattern: item.defaultSplitPattern || 'auto',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      return notify('กรุณากรอกรหัสวิชาและชื่อวิชา', 'error');
    }
    try {
      setSaving(true);
      await saveRecord(COLLECTIONS.subjects, {
        id: editing?.id || `s-${form.code.trim()}-${Date.now().toString(36).slice(-3)}`,
        code: form.code.trim(),
        name: form.name.trim(),
        theory: Number(form.theory || 0),
        practice: Number(form.practice || 0),
        credit: Number(form.credit || 0),
        hours: Number(form.hours || 1),
        level: form.level,
        roomType: form.roomType,
        defaultSplitPattern: form.defaultSplitPattern,
      });
      notify(editing ? 'แก้ไขรายวิชาเรียบร้อย' : 'เพิ่มรายวิชาเรียบร้อย');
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
      await removeRecord(COLLECTIONS.subjects, deleting.id);
      notify('ลบรายวิชาเรียบร้อย');
      setDeleting(null);
    } catch (err) {
      notify(`ลบไม่สำเร็จ: ${err.message}`, 'error');
    }
  };

  const roomTypeLabel = (id) => ROOM_TYPES.find((r) => r.id === id)?.label || id;

  return (
    <div>
      <PageHeader
        title="ข้อมูลรายวิชา"
        subtitle="จัดการรายวิชา ทฤษฎี ปฏิบัติ หน่วยกิต ชั่วโมงสอนต่อสัปดาห์ และประเภทห้องเรียน"
        actions={
          <Button onClick={openAdd}>
            <Plus className="w-4 h-4" /> เพิ่มรายวิชา
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', ...LEVELS].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                levelFilter === lvl
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {lvl === 'ALL' ? `ทั้งหมด (${subjects.length})` : lvl}
            </button>
          ))}
        </div>
        <SearchInput value={search} onChange={setSearch} placeholder="ค้นหารหัสหรือชื่อวิชา..." />
      </div>

      <Card padding="p-0" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">รหัสวิชา</th>
                <th className="px-4 py-3 font-semibold">ชื่อรายวิชา</th>
                <th className="px-4 py-3 font-semibold">ระดับชั้น</th>
                <th className="px-4 py-3 font-semibold text-center">ท-ป-น</th>
                <th className="px-4 py-3 font-semibold text-center">ชม./สัปดาห์</th>
                <th className="px-4 py-3 font-semibold">ประเภทห้อง</th>
                <th className="px-4 py-3 font-semibold text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    ไม่พบข้อมูลรายวิชา
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono font-medium text-indigo-700">{s.code}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">{s.name}</td>
                    <td className="px-4 py-3.5">
                      <Badge color={s.level?.startsWith('ปวส') ? 'purple' : 'blue'}>{s.level}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono text-slate-600">
                      {s.theory}-{s.practice}-{s.credit}
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-900">
                      {s.hours} ชม.
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {roomTypeLabel(s.roomType)}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-500 hover:bg-rose-50"
                        onClick={() => setDeleting(s)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'แก้ไขข้อมูลรายวิชา' : 'เพิ่มรายวิชาใหม่'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="รหัสวิชา" required>
              <input
                type="text"
                className={inputClass}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="เช่น 31901-2005"
              />
            </FormField>

            <FormField label="ระดับชั้น">
              <select
                className={inputClass}
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="ชื่อรายวิชา" required>
            <input
              type="text"
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="เช่น การพัฒนาซอฟต์แวร์ด้วยเทคโนโลยี Back-End"
            />
          </FormField>

          <div className="grid grid-cols-4 gap-3">
            <FormField label="ทฤษฎี (ท.)">
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.theory}
                onChange={(e) => {
                  const theory = Number(e.target.value);
                  setForm({ ...form, theory, hours: Math.max(1, theory + Number(form.practice)) });
                }}
              />
            </FormField>
            <FormField label="ปฏิบัติ (ป.)">
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.practice}
                onChange={(e) => {
                  const practice = Number(e.target.value);
                  setForm({ ...form, practice, hours: Math.max(1, Number(form.theory) + practice) });
                }}
              />
            </FormField>
            <FormField label="หน่วยกิต (น.)">
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.credit}
                onChange={(e) => setForm({ ...form, credit: Number(e.target.value) })}
              />
            </FormField>
            <FormField label="ชม.จัดตาราง">
              <input
                type="number"
                min={1}
                max={10}
                className={inputClass}
                value={form.hours}
                onChange={(e) => setForm({ ...form, hours: Number(e.target.value) })}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="ประเภทห้องที่ต้องการ">
              <select
                className={inputClass}
                value={form.roomType}
                onChange={(e) => setForm({ ...form, roomType: e.target.value })}
              >
                {ROOM_TYPES.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="รูปแบบการแบ่งคาบเริ่มต้น">
              <select
                className={inputClass}
                value={form.defaultSplitPattern}
                onChange={(e) => setForm({ ...form, defaultSplitPattern: e.target.value })}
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
        message={`ต้องการลบรายวิชา "${deleting?.code} ${deleting?.name}" ใช่หรือไม่?`}
      />
    </div>
  );
}
