import React, { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { COLLECTIONS, saveRecord, removeRecord } from '../services/firestoreService';
import { LEVELS } from '../lib/constants';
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
  shortName: '',
  level: 'ปวช. 1',
  departmentId: '',
  studentCount: 30,
  note: '',
};

export default function StudentGroupsPage() {
  const { studentGroups, departments, notify } = useData();
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const deptMap = Object.fromEntries(departments.map((d) => [d.id, d.name]));

  const filtered = studentGroups.filter((g) => {
    const matchLevel = levelFilter === 'ALL' || g.level === levelFilter;
    const matchSearch = `${g.code} ${g.name} ${g.shortName} ${g.note}`
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchLevel && matchSearch;
  });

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
      shortName: item.shortName || '',
      level: item.level || 'ปวช. 1',
      departmentId: item.departmentId || departments[0]?.id || '',
      studentCount: item.studentCount ?? 30,
      note: item.note || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.shortName.trim() || !form.name.trim()) {
      return notify('กรุณากรอกรหัส ชื่อ และชื่อย่อกลุ่มเรียน', 'error');
    }
    try {
      setSaving(true);
      await saveRecord(COLLECTIONS.studentGroups, {
        id: editing?.id || `g-${form.code.trim()}`,
        code: form.code.trim(),
        name: form.name.trim(),
        shortName: form.shortName.trim(),
        level: form.level,
        departmentId: form.departmentId,
        studentCount: Number(form.studentCount || 0),
        note: form.note.trim(),
      });
      notify(editing ? 'แก้ไขข้อมูลกลุ่มเรียนเรียบร้อย' : 'เพิ่มข้อมูลกลุ่มเรียนเรียบร้อย');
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
      await removeRecord(COLLECTIONS.studentGroups, deleting.id);
      notify('ลบกลุ่มเรียนเรียบร้อย');
      setDeleting(null);
    } catch (err) {
      notify(`ลบไม่สำเร็จ: ${err.message}`, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="ข้อมูลกลุ่มเรียน"
        subtitle="จัดการกลุ่มผู้เรียนระดับ ปวช. และ ปวส. พร้อมจำนวนผู้เรียนและหมายเหตุกลุ่ม"
        actions={
          <Button onClick={openAdd}>
            <Plus className="w-4 h-4" /> เพิ่มกลุ่มเรียน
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
              {lvl === 'ALL' ? `ทั้งหมด (${studentGroups.length})` : lvl}
            </button>
          ))}
        </div>
        <SearchInput value={search} onChange={setSearch} placeholder="ค้นหารหัสหรือชื่อกลุ่ม..." />
      </div>

      <Card padding="p-0" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">รหัสกลุ่มเรียน</th>
                <th className="px-4 py-3 font-semibold">ชื่อย่อ</th>
                <th className="px-4 py-3 font-semibold">ชื่อกลุ่มเรียน</th>
                <th className="px-4 py-3 font-semibold">ระดับชั้น</th>
                <th className="px-4 py-3 font-semibold">จำนวนนักศึกษา</th>
                <th className="px-4 py-3 font-semibold">หมายเหตุ</th>
                <th className="px-4 py-3 font-semibold text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    ไม่พบข้อมูลกลุ่มเรียน
                  </td>
                </tr>
              ) : (
                filtered.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-slate-600">{g.code}</td>
                    <td className="px-4 py-3.5 font-semibold text-indigo-700">{g.shortName}</td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">{g.name}</div>
                      <div className="text-xs text-slate-400">{deptMap[g.departmentId] || ''}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge color={g.level?.startsWith('ปวส') ? 'purple' : 'blue'}>
                        {g.level}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{g.studentCount || 0} คน</td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">{g.note || '-'}</td>
                    <td className="px-4 py-3.5 text-right space-x-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(g)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-500 hover:bg-rose-50"
                        onClick={() => setDeleting(g)}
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
        title={editing ? 'แก้ไขข้อมูลกลุ่มเรียน' : 'เพิ่มกลุ่มเรียนใหม่'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="รหัสกลุ่มเรียน" required>
              <input
                type="text"
                className={inputClass}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="เช่น 692190101"
              />
            </FormField>

            <FormField label="ชื่อย่อกลุ่มเรียน" required>
              <input
                type="text"
                className={inputClass}
                value={form.shortName}
                onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                placeholder="เช่น IT.1/1 หรือ สIT.1/1"
              />
            </FormField>
          </div>

          <FormField label="ชื่อกลุ่มเรียน" required>
            <input
              type="text"
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="เช่น เทคโนโลยีสารสนเทศ 1/1"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="ระดับชั้น" required>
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

            <FormField label="แผนกวิชา">
              <select
                className={inputClass}
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
              >
                <option value="">-- เลือกแผนก --</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="จำนวนผู้เรียน (คน)">
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.studentCount}
                onChange={(e) => setForm({ ...form, studentCount: e.target.value })}
              />
            </FormField>
          </div>

          <FormField label="หมายเหตุ (เช่น จบ.ม.6,ต่างสาขา)">
            <input
              type="text"
              className={inputClass}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="ระบุหากเป็นกลุ่มพิเศษ"
            />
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

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        message={`ต้องการลบกลุ่มเรียน "${deleting?.shortName} — ${deleting?.name}" ใช่หรือไม่?`}
      />
    </div>
  );
}
