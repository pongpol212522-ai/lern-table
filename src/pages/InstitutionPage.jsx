import React, { useEffect, useState } from 'react';
import { Save, Building2, Plus, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { saveInstitution } from '../services/firestoreService';
import { PageHeader, Card, Button, FormField, inputClass } from '../components/common/UI';

const DEFAULT_FORM = {
  name: 'วิทยาลัยเทคนิคระยอง',
  subtitle: 'สำนักงานคณะกรรมการการอาชีวศึกษา',
  logoUrl: '',
  signatories: [
    { role: 'หัวหน้าแผนกวิชา', name: '' },
    { role: 'หัวหน้างานพัฒนาหลักสูตรฯ', name: '' },
    { role: 'รองผู้อำนวยการฝ่ายวิชาการ', name: '' },
    { role: 'ผู้อำนวยการ', name: '' },
  ],
};

export default function InstitutionPage() {
  const { institution, notify } = useData();
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (institution) {
      setForm({
        name: institution.name || '',
        subtitle: institution.subtitle || '',
        logoUrl: institution.logoUrl || '',
        signatories:
          institution.signatories?.length > 0
            ? institution.signatories
            : DEFAULT_FORM.signatories,
      });
    }
  }, [institution]);

  const handleSigChange = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.signatories];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, signatories: next };
    });
  };

  const addSignatory = () => {
    setForm((prev) => ({
      ...prev,
      signatories: [...prev.signatories, { role: '', name: '' }],
    }));
  };

  const removeSignatory = (idx) => {
    setForm((prev) => ({
      ...prev,
      signatories: prev.signatories.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      notify('กรุณาระบุชื่อสถานศึกษา', 'error');
      return;
    }
    try {
      setSaving(true);
      await saveInstitution(form);
      notify('บันทึกข้อมูลสถานศึกษาเรียบร้อยแล้ว');
    } catch (err) {
      notify(`บันทึกไม่สำเร็จ: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="ข้อมูลชื่อสถานศึกษา"
        subtitle="ตั้งค่าชื่อสถานศึกษา โลโก้ และรายชื่อผู้ลงนามสำหรับแสดงบนแบบฟอร์มพิมพ์ตารางสอน"
      />

      <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
        <Card>
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
            <Building2 className="w-5 h-5 text-indigo-600" />
            <h2 className="font-semibold text-slate-800">ข้อมูลทั่วไปของสถานศึกษา</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="ชื่อสถานศึกษา" required>
              <input
                type="text"
                className={inputClass}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="เช่น วิทยาลัยเทคนิคระยอง"
              />
            </FormField>

            <FormField label="หน่วยงานต้นสังกัด / คำอธิบายรอง">
              <input
                type="text"
                className={inputClass}
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="เช่น สำนักงานคณะกรรมการการอาชีวศึกษา"
              />
            </FormField>

            <div className="md:col-span-2">
              <FormField
                label="ลิงก์รูปภาพโลโก้สถานศึกษา (URL)"
                hint="เว้นว่างได้ หากใส่ URL รูปโลโก้จะแสดงที่มุมซ้ายบนของแบบฟอร์มพิมพ์ตารางสอน"
              >
                <div className="flex items-center gap-4">
                  <input
                    type="url"
                    className={inputClass}
                    value={form.logoUrl}
                    onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                    placeholder="https://example.com/logo.png"
                  />
                  {form.logoUrl && (
                    <img
                      src={form.logoUrl}
                      alt="Logo preview"
                      className="w-12 h-12 object-contain border border-slate-200 rounded-lg p-1 bg-white shrink-0"
                    />
                  )}
                </div>
              </FormField>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-semibold text-slate-800">รายชื่อผู้ลงนามท้ายตารางสอน</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                แสดงที่ส่วนล่างของเอกสารตารางสอนเมื่อสั่งพิมพ์ (ค่าเริ่มต้น 4 ตำแหน่งตามแบบฟอร์ม)
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={addSignatory}>
              <Plus className="w-4 h-4" /> เพิ่มตำแหน่ง
            </Button>
          </div>

          <div className="space-y-3">
            {form.signatories.map((sig, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-3 rounded-lg bg-slate-50 border border-slate-200/70"
              >
                <div className="sm:col-span-5">
                  <FormField label={`ตำแหน่งที่ ${idx + 1}`}>
                    <input
                      type="text"
                      className={inputClass}
                      value={sig.role}
                      onChange={(e) => handleSigChange(idx, 'role', e.target.value)}
                      placeholder="เช่น หัวหน้าแผนกวิชา"
                    />
                  </FormField>
                </div>
                <div className="sm:col-span-6">
                  <FormField label="ชื่อ-สกุลผู้ลงนาม">
                    <input
                      type="text"
                      className={inputClass}
                      value={sig.name}
                      onChange={(e) => handleSigChange(idx, 'name', e.target.value)}
                      placeholder="เช่น นางสาวทัศนีย์ โชติภักดี"
                    />
                  </FormField>
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSignatory(idx)}
                    className="text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            <Save className="w-4 h-4" /> {saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลสถานศึกษา'}
          </Button>
        </div>
      </form>
    </div>
  );
}
