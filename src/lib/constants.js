export const DAYS = [
  { id: 'mon', label: 'วันจันทร์', short: 'จ.' },
  { id: 'tue', label: 'วันอังคาร', short: 'อ.' },
  { id: 'wed', label: 'วันพุธ', short: 'พ.' },
  { id: 'thu', label: 'วันพฤหัสบดี', short: 'พฤ.' },
  { id: 'fri', label: 'วันศุกร์', short: 'ศ.' },
];

export const FLAG_CEREMONY_TIME = '08:00-08:30';

export const PERIODS = [
  { num: 1, start: '08:30', end: '09:30', label: '08:30-09:30' },
  { num: 2, start: '09:30', end: '10:30', label: '09:30-10:30' },
  { num: 3, start: '10:30', end: '11:30', label: '10:30-11:30' },
  { num: 4, start: '11:30', end: '12:30', label: '11:30-12:30', isLunchOption: true },
  { num: 5, start: '12:30', end: '13:30', label: '12:30-13:30', isLunchOption: true },
  { num: 6, start: '13:30', end: '14:30', label: '13:30-14:30' },
  { num: 7, start: '14:30', end: '15:30', label: '14:30-15:30' },
  { num: 8, start: '15:30', end: '16:30', label: '15:30-16:30', wedActivity: true },
  { num: 9, start: '16:30', end: '17:30', label: '16:30-17:30', wedActivity: true },
  { num: 10, start: '17:30', end: '18:30', label: '17:30-18:30' },
  { num: 11, start: '18:30', end: '19:30', label: '18:30-19:30' },
];

export const LUNCH_PERIODS = [4, 5];

export const RESERVED_ACTIVITY = {
  day: 'wed',
  periods: [8, 9],
  code: '30000-2002',
  name: 'กิจกรรมองค์การวิชาชีพ / คาบกิจกรรม',
};

export const HARD_LOAD_LIMITS = {
  min: 18,
  max: 50,
};

export const SPECIAL_LOAD_RULES = [
  { id: 'regular_pvc', label: 'ครูปกติ สอน ปวช.', minHours: 18, twoLevel: 'ช. 12 ส. 6' },
  { id: 'regular_pvs', label: 'ครูปกติ สอน ปวส.', minHours: 15, twoLevel: 'ส. 10 ช. 5' },
  { id: 'head_pvc', label: 'หน.งาน/หน.แผนก สอน ปวช.', minHours: 12, twoLevel: 'ช. 8 ส. 4' },
  { id: 'head_pvs', label: 'หน.งาน/หน.แผนก สอน ปวส.', minHours: 10, twoLevel: 'ส. 7 ช. 3' },
];

export const LEVELS = ['ปวช. 1', 'ปวช. 2', 'ปวช. 3', 'ปวส. 1', 'ปวส. 2'];

export const ROOM_TYPES = [
  { id: 'lab', label: 'ห้องปฏิบัติการคอมพิวเตอร์' },
  { id: 'lecture', label: 'ห้องบรรยาย / ทฤษฎี' },
  { id: 'workplace', label: 'สถานประกอบการ (ทวิภาคี)' },
  { id: 'activity', label: 'พื้นที่กิจกรรม' },
];

export const SPLIT_PATTERNS = [
  { id: 'auto', label: 'อัตโนมัติ (แนะนำ)' },
  { id: 'consecutive', label: 'เรียนติดกันทั้งหมด' },
  { id: '3+2', label: 'แบ่ง 3 + 2 คาบ (คั่นพัก/แยกช่วง)' },
  { id: '2+3', label: 'แบ่ง 2 + 3 คาบ' },
  { id: '2+2', label: 'แบ่ง 2 + 2 คาบ' },
  { id: '2+1', label: 'แบ่ง 2 + 1 คาบ' },
];

export function getRuleById(ruleId) {
  return SPECIAL_LOAD_RULES.find((r) => r.id === ruleId) || SPECIAL_LOAD_RULES[0];
}
