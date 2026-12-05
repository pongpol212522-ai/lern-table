import React, { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { COLLECTIONS, saveRecord, removeRecord } from '../services/firestoreService';
import { ROOM_TYPES } from '../lib/constants';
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

const EMPTY = { code: '', name: '', type: 'lab', capacity: 40, allowOverlap: false };

export default function RoomsPage() {
  const { rooms, notify } = useData();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const filtered = rooms.filter((r) =>
    `${r.code} ${r.name} ${r.type}`.toLowerCase().includes(search.toLowerCase())
  );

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
      type: item.type || 'lab',
      capacity: item.capacity ?? 40,
      allowOverlap: Boolean(item.allowOverlap),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      return notify('กรุณากรอกรหัสและชื่อห้องเรียน', 'error');
    }
    try {
      setSaving(true);
      await saveRecord(COLLECTIONS.rooms, {
        id: editing?.id || `r-${Date.now()}`,
        code: form.code.trim(),
        name: form.name.trim(),
        type: form.type,
        capacity: Number(form.capacity || 40),
        allowOverlap: Boolean(form.allowOverlap),
      });
      notify(editing ? 'แก้ไขห้องเรียนเรียบร้อย' : 'เพิ่มห้องเรียนเรียบร้อย');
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
      await removeRecord(COLLECTIONS.rooms, deleting.id);
      notify('ลบห้องเรียนเรียบร้อย');
      setDeleting(null);
    } catch (err) {
      notify(`ลบไม่สำเร็จ: ${err.message}`, 'error');
    }
  };

  const typeLabel = (t) => ROOM_TYPES.find((x) => x.id === t)?.label || t;
  const typeColor = (t) => {
    if (t === 'lab') return 'indigo';
    if (t === 'lecture') return 'blue';
    if (t === 'workplace') return 'amber';
    return 'purple';
  };

  return (
    <div>
      <PageHeader
        title="ข้อมูลห้องเรียนและสถานที่เรียน"
        subtitle="จัดการห้องปฏิบัติการ ห้องบรรยาย สถานประกอบการ และพื้นที่กิจกรรม"
        actions={
          <Button onClick={openAdd}>
            <Plus className="w-4 h-4" /> เพิ่มห้องเรียน
          </Button>
        }
      />

      <div className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="ค้นหารหัสหรือชื่อห้อง..." />
      </div>

      <Card padding="p-0" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-semibold">รหัสห้อง</th>
                <th className="px-5 py-3 font-semibold">ชื่อห้อง / สถานที่</th>
                <th className="px-5 py-3 font-semibold">ประเภท</th>
                <th className="px-5 py-3 font-semibold">ความจุ</th>
                <th className="px-5 py-3 font-semibold">การใช้ซ้อนพร้อมกัน</th>
                <th className="px-5 py-3 font-semibold text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    ไม่พบข้อมูลห้องเรียน
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-semibold text-indigo-700">{r.code}</td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">{r.name}</td>
                    <td className="px-5 py-3.5">
                      <Badge color={typeColor(r.type)}>{typeLabel(r.type)}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{r.capacity} ที่นั่ง</td>
                    <td className="px-5 py-3.5">
                      {r.allowOverlap ? (
                        <Badge color="emerald">อนุญาต (นอกสถานที่/กิจกรรม)</Badge>
                      ) : (
                        <Badge color="slate">ห้ามใช้ซ้อน (ห้องปกติ)</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(r)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-500 hover:bg-rose-50"
                        onClick={() => setDeleting(r)}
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
        title={editing ? 'แก้ไขข้อมูลห้องเรียน' : 'เพิ่มห้องเรียนใหม่'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="รหัสห้อง (แสดงในตารางสอน)" required>
            <input
              type="text"
              className={inputClass}
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="เช่น IT4, IT5, สถานประกอบการ"
            />
          </FormField>

          <FormField label="ชื่อห้องเรียน / สถานที่" required>
            <input
              type="text"
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="เช่น ห้องปฏิบัติการคอมพิวเตอร์ IT4"
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="ประเภทห้อง">
              <select
                className={inputClass}
                value={form.type}
                onChange={(e) => {
                  const type = e.target.value;
                  setForm({
                    ...form,
                    type,
                    allowOverlap: type === 'workplace' || type === 'activity',
                  });
                }}
              >
                {ROOM_TYPES.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="ความจุ (คน)">
              <input
                type="number"
                min={1}
                className={inputClass}
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              />
            </FormField>
          </div>

          <label className="flex items-start gap-2 text-sm text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.allowOverlap}
              onChange={(e) => setForm({ ...form, allowOverlap: e.target.checked })}
              className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              อนุญาตให้หลายกลุ่มใช้พร้อมกันได้
              <span className="block text-xs text-slate-400">
                เปิดไว้เฉพาะสถานที่ เช่น สถานประกอบการ หรือ พื้นที่กิจกรรม
              </span>
            </span>
          </label>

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
        message={`ต้องการลบห้องเรียน "${deleting?.code} — ${deleting?.name}" ใช่หรือไม่?`}
      />
    </div>
  );
}
