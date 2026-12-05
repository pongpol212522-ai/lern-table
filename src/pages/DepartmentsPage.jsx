import React, { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { COLLECTIONS, saveRecord, removeRecord } from '../services/firestoreService';
import {
  PageHeader,
  Card,
  Button,
  Modal,
  ConfirmDialog,
  FormField,
  SearchInput,
  inputClass,
} from '../components/common/UI';

const EMPTY = { code: '', name: '' };

export default function DepartmentsPage() {
  const { departments, notify } = useData();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const filtered = departments.filter((d) =>
    `${d.code} ${d.name}`.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({ code: item.code || '', name: item.name || '' });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      return notify('กรุณากรอกรหัสและชื่อแผนกวิชา', 'error');
    }
    try {
      setSaving(true);
      await saveRecord(COLLECTIONS.departments, {
        id: editing?.id || `dept-${form.code.trim()}`,
        code: form.code.trim(),
        name: form.name.trim(),
      });
      notify(editing ? 'แก้ไขแผนกวิชาเรียบร้อย' : 'เพิ่มแผนกวิชาเรียบร้อย');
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
      await removeRecord(COLLECTIONS.departments, deleting.id);
      notify('ลบแผนกวิชาเรียบร้อย');
      setDeleting(null);
    } catch (err) {
      notify(`ลบไม่สำเร็จ: ${err.message}`, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="ข้อมูลแผนกวิชา"
        subtitle="จัดการรหัสและชื่อแผนกวิชาภายในสถานศึกษา"
        actions={
          <Button onClick={openAdd}>
            <Plus className="w-4 h-4" /> เพิ่มแผนกวิชา
          </Button>
        }
      />

      <div className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="ค้นหารหัสหรือชื่อแผนก..." />
      </div>

      <Card padding="p-0" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-semibold w-36">รหัสแผนกวิชา</th>
                <th className="px-5 py-3 font-semibold">ชื่อแผนกวิชา</th>
                <th className="px-5 py-3 font-semibold text-right w-32">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-10 text-center text-slate-400">
                    ไม่พบข้อมูลแผนกวิชา
                  </td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-medium text-indigo-700">{d.code}</td>
                    <td className="px-5 py-3.5 text-slate-900 font-medium">{d.name}</td>
                    <td className="px-5 py-3.5 text-right space-x-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(d)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-500 hover:bg-rose-50"
                        onClick={() => setDeleting(d)}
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
        title={editing ? 'แก้ไขข้อมูลแผนกวิชา' : 'เพิ่มแผนกวิชาใหม่'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="รหัสแผนกวิชา" required>
            <input
              type="text"
              className={inputClass}
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="เช่น 901"
            />
          </FormField>

          <FormField label="ชื่อแผนกวิชา" required>
            <input
              type="text"
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="เช่น เทคโนโลยีสารสนเทศและการสื่อสาร"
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
        message={`ต้องการลบแผนกวิชา "${deleting?.name}" (${deleting?.code}) ใช่หรือไม่?`}
      />
    </div>
  );
}
