import React, { useState } from 'react';
import { Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { COLLECTIONS, saveRecord, removeRecord } from '../services/firestoreService';
import {
  PageHeader,
  Card,
  Button,
  Badge,
  Modal,
  ConfirmDialog,
  FormField,
  inputClass,
} from '../components/common/UI';

const EMPTY = { term: '1', year: '2569', isActive: false };

export default function SemestersPage() {
  const { semesters, notify } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({ term: item.term, year: item.year, isActive: Boolean(item.isActive) });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.term || !form.year) return notify('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
    try {
      setSaving(true);
      const id = editing?.id || `sem-${form.term}-${form.year}`;
      if (form.isActive) {
        for (const s of semesters) {
          if (s.id !== id && s.isActive) {
            await saveRecord(COLLECTIONS.semesters, { ...s, isActive: false });
          }
        }
      }
      await saveRecord(COLLECTIONS.semesters, {
        id,
        term: String(form.term).trim(),
        year: String(form.year).trim(),
        label: `${String(form.term).trim()}/${String(form.year).trim()}`,
        isActive: Boolean(form.isActive),
      });
      notify(editing ? 'แก้ไขภาคเรียนเรียบร้อย' : 'เพิ่มภาคเรียนเรียบร้อย');
      setModalOpen(false);
    } catch (err) {
      notify(`ผิดพลาด: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const setAsActive = async (item) => {
    try {
      for (const s of semesters) {
        await saveRecord(COLLECTIONS.semesters, { ...s, isActive: s.id === item.id });
      }
      notify(`ตั้งภาคเรียนที่ ${item.term}/${item.year} เป็นภาคเรียนปัจจุบันแล้ว`);
    } catch (err) {
      notify(`ผิดพลาด: ${err.message}`, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await removeRecord(COLLECTIONS.semesters, deleting.id);
      notify('ลบภาคเรียนเรียบร้อย');
      setDeleting(null);
    } catch (err) {
      notify(`ลบไม่สำเร็จ: ${err.message}`, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="ข้อมูลภาคเรียน"
        subtitle="จัดการภาคเรียนและปีการศึกษาสำหรับจัดตารางสอน"
        actions={
          <Button onClick={openAdd}>
            <Plus className="w-4 h-4" /> เพิ่มภาคเรียน
          </Button>
        }
      />

      <Card padding="p-0" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-semibold">ภาคเรียนที่</th>
                <th className="px-5 py-3 font-semibold">ปีการศึกษา</th>
                <th className="px-5 py-3 font-semibold">สถานะ</th>
                <th className="px-5 py-3 font-semibold text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {semesters.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-400">
                    ยังไม่มีข้อมูลภาคเรียน
                  </td>
                </tr>
              ) : (
                semesters.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-medium text-slate-900">ภาคเรียนที่ {s.term}</td>
                    <td className="px-5 py-3.5 text-slate-700">{s.year}</td>
                    <td className="px-5 py-3.5">
                      {s.isActive ? (
                        <Badge color="emerald">
                          <CheckCircle2 className="w-3 h-3" /> ภาคเรียนปัจจุบัน
                        </Badge>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAsActive(s)}
                          className="text-xs text-indigo-600 hover:underline cursor-pointer"
                        >
                          ตั้งเป็นภาคเรียนปัจจุบัน
                        </button>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-1">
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
        title={editing ? 'แก้ไขข้อมูลภาคเรียน' : 'เพิ่มภาคเรียนใหม่'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="ภาคเรียนที่" required>
            <select
              className={inputClass}
              value={form.term}
              onChange={(e) => setForm({ ...form, term: e.target.value })}
            >
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="ฤดูร้อน">ฤดูร้อน</option>
            </select>
          </FormField>

          <FormField label="ปีการศึกษา (พ.ศ.)" required>
            <input
              type="text"
              className={inputClass}
              value={form.year}
              onChange={(e) => setForm({ ...form, year: e.target.value })}
              placeholder="เช่น 2569"
            />
          </FormField>

          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>ตั้งเป็นภาคเรียนปัจจุบัน</span>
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
        message={`ต้องการลบภาคเรียนที่ ${deleting?.term}/${deleting?.year} ใช่หรือไม่?`}
      />
    </div>
  );
}
