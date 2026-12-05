export const SEED_INSTITUTION = {
  id: 'institution',
  name: 'วิทยาลัยเทคนิคระยอง',
  subtitle: 'สำนักงานคณะกรรมการการอาชีวศึกษา กระทรวงศึกษาธิการ',
  logoUrl: '',
  signatories: [
    { role: 'หัวหน้าแผนกวิชา', name: 'นางสาวทัศนีย์ โชติภักดี' },
    { role: 'หัวหน้างานพัฒนาหลักสูตรฯ', name: 'นางสาวญาธิดา แสงรัตน์' },
    { role: 'รองผู้อำนวยการฝ่ายวิชาการ', name: 'นางรักชนก โคตรพันธ์' },
    { role: 'ผู้อำนวยการ', name: 'นายกิตติพงค์ อุตตมะเวทิน' },
  ],
};

export const SEED_DEPARTMENTS = [
  {
    id: 'dept-901',
    code: '901',
    name: 'เทคโนโลยีสารสนเทศและการสื่อสาร',
  },
];

export const SEED_SEMESTERS = [
  {
    id: 'sem-1-2569',
    term: '1',
    year: '2569',
    label: '1/2569',
    isActive: false,
  },
  {
    id: 'sem-2-2569',
    term: '2',
    year: '2569',
    label: '2/2569',
    isActive: true,
  },
];

export const SEED_TEACHERS = [
  {
    id: 't-901001',
    code: '901001',
    name: 'นางสาวทัศนีย์ โชติภักดี',
    education: 'ศึกษาศาสตรบัณฑิต',
    position: 'หัวหน้าแผนกวิชาเทคโนโลยีสารสนเทศ',
    departmentId: 'dept-901',
    loadRuleId: 'head_pvc',
    unavailableSlots: [],
    homeroom: { enabled: false, day: 'mon', period: 1, groupId: '' },
  },
  {
    id: 't-901002',
    code: '901002',
    name: 'นายปริญญา จำเนียรพล',
    education: 'วิทยาศาสตรมหาบัณฑิต',
    position: 'หัวหน้างานศูนย์ดิจิทัลและสื่อสารองค์กร',
    departmentId: 'dept-901',
    loadRuleId: 'head_pvs',
    unavailableSlots: [],
    homeroom: { enabled: false, day: 'mon', period: 1, groupId: 'g-693190101' },
  },
  {
    id: 't-901003',
    code: '901003',
    name: 'นายคมสรรค์ ภูทอง',
    education: 'ครุศาสตรอุตสาหกรรมดุษฎีบัณฑิต',
    position: '',
    departmentId: 'dept-901',
    loadRuleId: 'regular_pvs',
    unavailableSlots: [],
    homeroom: { enabled: false, day: 'mon', period: 1, groupId: '' },
  },
  {
    id: 't-901004',
    code: '901004',
    name: 'นางสาวปิติณัช พุกอ่อน',
    education: 'วิทยาศาสตรมหาบัณฑิต',
    position: 'หัวหน้างานส่งเสริมธุรกิจและการเป็นผู้ประกอบการ',
    departmentId: 'dept-901',
    loadRuleId: 'head_pvc',
    unavailableSlots: [],
    homeroom: { enabled: false, day: 'mon', period: 1, groupId: '' },
  },
  {
    id: 't-901005',
    code: '901005',
    name: 'นายสันติชัย มีชอบ',
    education: 'วิทยาศาสตรบัณฑิต',
    position: '',
    departmentId: 'dept-901',
    loadRuleId: 'regular_pvs',
    unavailableSlots: [],
    homeroom: { enabled: false, day: 'mon', period: 1, groupId: '' },
  },
  {
    id: 't-901006',
    code: '901006',
    name: 'นายจักรกฤษณ์ ทับทิมทอง',
    education: 'วิทยาศาสตรบัณฑิต',
    position: '',
    departmentId: 'dept-901',
    loadRuleId: 'regular_pvc',
    unavailableSlots: [],
    homeroom: { enabled: false, day: 'mon', period: 1, groupId: '' },
  },
  {
    id: 't-901007',
    code: '901007',
    name: 'นายภูบดี แผ่ตระกูล',
    education: 'Bachelor of Education',
    position: '',
    departmentId: 'dept-901',
    loadRuleId: 'regular_pvc',
    unavailableSlots: [],
    homeroom: { enabled: false, day: 'mon', period: 1, groupId: '' },
  },
  {
    id: 't-901008',
    code: '901008',
    name: 'นางสาวสุภัค พุ่มจำปา',
    education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
    position: '',
    departmentId: 'dept-901',
    loadRuleId: 'regular_pvc',
    unavailableSlots: [],
    homeroom: { enabled: false, day: 'mon', period: 1, groupId: '' },
  },
  {
    id: 't-901009',
    code: '901009',
    name: 'นายชนาวีร์ พรเอนก',
    education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
    position: '',
    departmentId: 'dept-901',
    loadRuleId: 'regular_pvc',
    unavailableSlots: [],
    homeroom: { enabled: false, day: 'mon', period: 1, groupId: '' },
  },
  {
    id: 't-901010',
    code: '901010',
    name: 'นางสาวศิริอาภา ทองเพ็ง',
    education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
    position: '',
    departmentId: 'dept-901',
    loadRuleId: 'regular_pvc',
    unavailableSlots: [],
    homeroom: { enabled: false, day: 'mon', period: 1, groupId: '' },
  },
];

export const SEED_STUDENT_GROUPS = [
  { id: 'g-692190101', code: '692190101', name: 'เทคโนโลยีสารสนเทศ 1/1', shortName: 'IT.1/1', level: 'ปวช. 1', departmentId: 'dept-901', studentCount: 30, note: '' },
  { id: 'g-692190102', code: '692190102', name: 'เทคโนโลยีสารสนเทศ 1/2', shortName: 'IT.1/2', level: 'ปวช. 1', departmentId: 'dept-901', studentCount: 30, note: '' },
  { id: 'g-682190101', code: '682190101', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/1', shortName: 'IT.2/1', level: 'ปวช. 2', departmentId: 'dept-901', studentCount: 28, note: '' },
  { id: 'g-682190102', code: '682190102', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/2', shortName: 'IT.2/2', level: 'ปวช. 2', departmentId: 'dept-901', studentCount: 28, note: '' },
  { id: 'g-682190103', code: '682190103', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/3', shortName: 'IT.2/3', level: 'ปวช. 2', departmentId: 'dept-901', studentCount: 25, note: '' },
  { id: 'g-672190101', code: '672190101', name: 'เทคโนโลยีสารสนเทศ 3/1', shortName: 'IT.3/1', level: 'ปวช. 3', departmentId: 'dept-901', studentCount: 26, note: '' },
  { id: 'g-672190102', code: '672190102', name: 'เทคโนโลยีสารสนเทศ 3/2', shortName: 'IT.3/2', level: 'ปวช. 3', departmentId: 'dept-901', studentCount: 26, note: '' },
  { id: 'g-672190103', code: '672190103', name: 'เทคโนโลยีสารสนเทศ 3/3', shortName: 'IT.3/3', level: 'ปวช. 3', departmentId: 'dept-901', studentCount: 24, note: '' },
  { id: 'g-693190101', code: '693190101', name: 'เทคโนโลยีสารสนเทศ 1/1', shortName: 'สIT.1/1', level: 'ปวส. 1', departmentId: 'dept-901', studentCount: 17, note: '' },
  { id: 'g-693190102', code: '693190102', name: 'เทคโนโลยีสารสนเทศ 1/2', shortName: 'สIT.1/2', level: 'ปวส. 1', departmentId: 'dept-901', studentCount: 29, note: 'จบ.ม.6,ต่างสาขา' },
  { id: 'g-683190101', code: '683190101', name: 'เทคโนโลยีสารสนเทศ 2/1', shortName: 'สIT.2/1', level: 'ปวส. 2', departmentId: 'dept-901', studentCount: 25, note: '' },
  { id: 'g-683190102', code: '683190102', name: 'เทคโนโลยีสารสนเทศ 2/2', shortName: 'สIT.2/2', level: 'ปวส. 2', departmentId: 'dept-901', studentCount: 36, note: 'ม.6,ต่างสาขา' },
];

export const SEED_ROOMS = [
  { id: 'r-it1', code: 'IT1', name: 'ห้องปฏิบัติการ IT1', type: 'lab', capacity: 40, allowOverlap: false },
  { id: 'r-it2', code: 'IT2', name: 'ห้องปฏิบัติการ IT2', type: 'lab', capacity: 40, allowOverlap: false },
  { id: 'r-it3', code: 'IT3', name: 'ห้องปฏิบัติการ IT3', type: 'lab', capacity: 40, allowOverlap: false },
  { id: 'r-it4', code: 'IT4', name: 'ห้องปฏิบัติการ IT4', type: 'lab', capacity: 40, allowOverlap: false },
  { id: 'r-it5', code: 'IT5', name: 'ห้องปฏิบัติการ IT5', type: 'lab', capacity: 40, allowOverlap: false },
  { id: 'r-it6', code: 'IT6', name: 'ห้องปฏิบัติการ IT6', type: 'lab', capacity: 40, allowOverlap: false },
  { id: 'r-lec1', code: 'LEC1', name: 'ห้องบรรยาย 1', type: 'lecture', capacity: 60, allowOverlap: false },
  { id: 'r-workplace', code: 'สถานประกอบการ', name: 'สถานประกอบการ (ทวิภาคี)', type: 'workplace', capacity: 200, allowOverlap: true },
  { id: 'r-activity', code: 'กิจกรรม', name: 'พื้นที่กิจกรรม', type: 'activity', capacity: 500, allowOverlap: true },
];

export const SEED_SUBJECTS = [
  // ปวช. 1
  { id: 's-20001-1004', code: '20001-1004', name: 'กฎหมายแรงงาน', theory: 1, practice: 0, credit: 1, hours: 1, level: 'ปวช. 1', roomType: 'lecture', defaultSplitPattern: 'consecutive' },
  { id: 's-21900-1001', code: '21900-1001', name: 'การเขียนโปรแกรมคอมพิวเตอร์', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 1', roomType: 'lab', defaultSplitPattern: 'consecutive' },
  { id: 's-21900-1004', code: '21900-1004', name: 'หลักการวิเคราะห์และออกแบบระบบเชิงวัตถุ', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 1', roomType: 'lab', defaultSplitPattern: 'consecutive' },
  { id: 's-21901-2008', code: '21901-2008', name: 'การออกแบบส่วนติดต่อผู้ใช้', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 1', roomType: 'lab', defaultSplitPattern: 'consecutive' },
  { id: 's-21901-2001', code: '21901-2001', name: 'ภาษาสอบถามข้อมูลเชิงโครงสร้างเบื้องต้น', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 1', roomType: 'lab', defaultSplitPattern: 'consecutive' },
  { id: 's-21901-2004', code: '21901-2004', name: 'การซ่อมและบำรุงรักษาคอมพิวเตอร์', theory: 1, practice: 3, credit: 2, hours: 4, level: 'ปวช. 1', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-21901-2010', code: '21901-2010', name: 'การสร้างภาพเคลื่อนไหวเบื้องต้น', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวช. 1', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-21910-2005', code: '21910-2005', name: 'โปรแกรมตารางคำนวณ', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 1', roomType: 'lab', defaultSplitPattern: 'consecutive' },

  // ปวช. 2
  { id: 's-20001-1001', code: '20001-1001', name: 'สุขภาพความปลอดภัยและสิ่งแวดล้อม', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 2', roomType: 'lecture', defaultSplitPattern: 'consecutive' },
  { id: 's-20001-1002', code: '20001-1002', name: 'การพัฒนาอย่างยั่งยืน', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 2', roomType: 'lecture', defaultSplitPattern: 'consecutive' },
  { id: 's-20001-1003', code: '20001-1003', name: 'ธุรกิจเบื้องต้น', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 2', roomType: 'lecture', defaultSplitPattern: 'consecutive' },
  { id: 's-21901-2007', code: '21901-2007', name: 'เทคโนโลยีระบบสมองกลฝังตัวและไอโอที', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 2', roomType: 'lab', defaultSplitPattern: 'consecutive' },
  { id: 's-21901-2015', code: '21901-2015', name: 'การติดตั้งระบบเครือข่ายคอมพิวเตอร์เบื้องต้น', theory: 1, practice: 3, credit: 2, hours: 4, level: 'ปวช. 2', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-21901-2017', code: '21901-2017', name: 'เทคโนโลยีการนำเข้าข้อมูลเข้าสู่ระบบคอมพิวเตอร์', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 2', roomType: 'lab', defaultSplitPattern: 'consecutive' },
  { id: 's-21910-2021', code: '21910-2021', name: 'สื่อโมชันกราฟิก', theory: 2, practice: 2, credit: 3, hours: 4, level: 'ปวช. 2', roomType: 'lab', defaultSplitPattern: 'auto' },

  // ปวช. 3
  { id: 's-21901-2019', code: '21901-2019', name: 'ปฏิบัติงานซ่อมและบำรุงรักษาคอมพิวเตอร์', theory: 0, practice: 6, credit: 2, hours: 2, level: 'ปวช. 3', roomType: 'lab', defaultSplitPattern: 'consecutive' },
  { id: 's-21901-2020', code: '21901-2020', name: 'ปฏิบัติงานบริการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ', theory: 0, practice: 6, credit: 2, hours: 2, level: 'ปวช. 3', roomType: 'lab', defaultSplitPattern: 'consecutive' },
  { id: 's-21901-2009', code: '21901-2009', name: 'การสร้างเกมคอมพิวเตอร์', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวช. 3', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-21901-2011', code: '21901-2011', name: 'การพัฒนาแอปพลิเคชันบนอุปกรณ์เคลื่อนที่', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวช. 3', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-21901-2012', code: '21901-2012', name: 'การพัฒนาระบบร่วมกันด้วยแพลตฟอร์ม', theory: 1, practice: 2, credit: 2, hours: 3, level: 'ปวช. 3', roomType: 'lab', defaultSplitPattern: 'consecutive' },
  { id: 's-21901-2021', code: '21901-2021', name: 'โครงงานด้านเทคโนโลยีสารสนเทศ', theory: 0, practice: 12, credit: 4, hours: 4, level: 'ปวช. 3', roomType: 'lab', defaultSplitPattern: 'auto' },

  // ปวส. 1
  { id: 's-31901-2002', code: '31901-2002', name: 'ระบบปฏิบัติการเครื่องแม่ข่าย', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวส. 1', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-31901-2005', code: '31901-2005', name: 'การพัฒนาซอฟต์แวร์ด้วยเทคโนโลยี Back-End', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวส. 1', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-31901-2006', code: '31901-2006', name: 'การพัฒนาซอฟต์แวร์เชิงวัตถุ', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวส. 1', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-31901-2011', code: '31901-2011', name: 'การจัดการระบบเครือข่าย', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวส. 1', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-31901-2013', code: '31901-2013', name: 'การพัฒนาไฮบริดแอพพลิเคชั่น', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวส. 1', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-31901-2008', code: '31901-2008', name: 'การพัฒนาซอฟต์แวร์รูปแบบเดฟออฟส์ (DevOps)', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวส. 1', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-31906-2014', code: '31906-2014', name: 'การสร้างสรรค์งานศิลปะด้วยเจเนอเรทีฟเอไอ', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวส. 1', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-31900-0003', code: '31900-0003', name: 'ระบบฐานข้อมูลและการประยุกต์', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวส. 1', roomType: 'lab', defaultSplitPattern: 'auto' },
  { id: 's-31900-0004', code: '31900-0004', name: 'ระบบเครือข่ายคอมพิวเตอร์', theory: 1, practice: 4, credit: 3, hours: 5, level: 'ปวส. 1', roomType: 'lab', defaultSplitPattern: 'auto' },

  // ปวส. 2 (ทวิภาคี / สถานประกอบการ 2 ชม.)
  { id: 's-31900-1003', code: '31900-1003', name: 'การสร้างสื่อดิจิทัล', theory: 1, practice: 4, credit: 3, hours: 2, level: 'ปวส. 2', roomType: 'workplace', defaultSplitPattern: 'consecutive' },
  { id: 's-31901-2003', code: '31901-2003', name: 'การวิเคราะห์และออกแบบระบบเชิงวัตถุ', theory: 1, practice: 4, credit: 3, hours: 2, level: 'ปวส. 2', roomType: 'workplace', defaultSplitPattern: 'consecutive' },
  { id: 's-31901-2008-dve', code: '31901-2008', name: 'การพัฒนาซอฟต์แวร์รูปแบบเดฟออฟส์ (DevOps) [ทวิภาคี]', theory: 1, practice: 4, credit: 3, hours: 2, level: 'ปวส. 2', roomType: 'workplace', defaultSplitPattern: 'consecutive' },
  { id: 's-31901-2012', code: '31901-2012', name: 'การวิเคราะห์และนำเสนอข้อมูล', theory: 1, practice: 4, credit: 3, hours: 2, level: 'ปวส. 2', roomType: 'workplace', defaultSplitPattern: 'consecutive' },
  { id: 's-31901-2017', code: '31901-2017', name: 'โครงงานด้านเทคโนโลยีสารสนเทศ 2', theory: 0, practice: 6, credit: 2, hours: 2, level: 'ปวส. 2', roomType: 'workplace', defaultSplitPattern: 'consecutive' },
];

// Build Teaching Assignments for Semester 2/2569 based on วิชา+ครูผู้สอน
function buildSeedAssignments() {
  const sem = 'sem-2-2569';
  const list = [];
  let idx = 1;

  const add = (subjectId, teacherId, groupIds, hours, roomId = '', splitPattern = 'auto') => {
    list.push({
      id: `a-${String(idx++).padStart(3, '0')}`,
      semesterId: sem,
      subjectId,
      teacherId,
      groupIds,
      hours,
      roomId,
      splitPattern,
      isCombined: groupIds.length > 1,
    });
  };

  // ปวช. 1 — แยกสอน 2 กลุ่ม (IT.1/1, IT.1/2) เพื่อให้ชั่วโมงรวมตรงกับชีต (คูณ 2)
  const pvc1 = [
    ['s-20001-1004', 't-901001', 1, 'r-lec1'],
    ['s-21900-1001', 't-901006', 3, ''],
    ['s-21900-1004', 't-901008', 3, ''],
    ['s-21901-2008', 't-901008', 3, ''],
    ['s-21901-2001', 't-901004', 3, ''],
    ['s-21901-2004', 't-901006', 4, ''],
    ['s-21901-2010', 't-901007', 5, ''],
    ['s-21910-2005', 't-901004', 3, ''],
  ];
  for (const [s, t, h, r] of pvc1) {
    add(s, t, ['g-692190101'], h, r);
    add(s, t, ['g-692190102'], h, r);
  }

  // ปวช. 2 — แยกสอน 2 กลุ่ม (IT.2/1, IT.2/2) ตามชีต วิชา+ครูผู้สอน
  const pvc2 = [
    ['s-20001-1001', 't-901006', 3, 'r-lec1'],
    ['s-20001-1002', 't-901001', 3, 'r-lec1'],
    ['s-20001-1003', 't-901004', 3, 'r-lec1'],
    ['s-21901-2001', 't-901004', 3, ''],
    ['s-21901-2007', 't-901009', 3, ''],
    ['s-21901-2015', 't-901006', 4, ''],
    ['s-21901-2017', 't-901001', 3, ''],
    ['s-21910-2021', 't-901001', 4, ''],
  ];
  for (const [s, t, h, r] of pvc2) {
    add(s, t, ['g-682190101'], h, r);
    add(s, t, ['g-682190102'], h, r);
  }

  // ปวช. 3 — เรียนรวม (IT.3/1 + IT.3/2) ตามชีต (ชม.รวมไม่คูณ 2)
  const pvc3 = [
    ['s-21901-2019', 't-901001', 2, ''],
    ['s-21901-2020', 't-901007', 2, ''],
    ['s-20001-1004', 't-901001', 1, 'r-lec1'],
    ['s-21901-2009', 't-901008', 5, ''],
    ['s-21901-2011', 't-901009', 5, ''],
    ['s-21901-2012', 't-901009', 3, ''],
    ['s-21901-2021', 't-901001', 4, ''],
  ];
  for (const [s, t, h, r] of pvc3) {
    add(s, t, ['g-672190101', 'g-672190102'], h, r);
  }

  // ปวส. 1 — เรียนแยก 2 กลุ่ม (สIT.1/1, สIT.1/2)
  const pvs1Both = [
    ['s-31901-2002', 't-901005', 5, ''],
    ['s-31901-2005', 't-901002', 5, 'r-it4'],
    ['s-31901-2006', 't-901003', 5, ''],
    ['s-31901-2011', 't-901003', 5, ''],
    ['s-31901-2013', 't-901005', 5, ''],
    ['s-31901-2008', 't-901002', 5, 'r-it5'],
    ['s-31906-2014', 't-901002', 5, 'r-it4'],
  ];
  for (const [s, t, h, r] of pvs1Both) {
    add(s, t, ['g-693190101'], h, r === 'r-it5' ? 'r-it4' : r);
    add(s, t, ['g-693190102'], h, r === 'r-it4' ? 'r-it5' : r);
  }
  // 2 วิชาปรับพื้นฐาน ปวส.1/2 (ม.6/ต่างสาขา)
  add('s-31900-0003', 't-901003', ['g-693190102'], 5, '');
  add('s-31900-0004', 't-901005', ['g-693190102'], 5, '');

  // ปวส. 2 — เรียนแยก 2 กลุ่ม (สถานประกอบการ)
  const pvs2Both = [
    ['s-31900-1003', 't-901005', 2, 'r-workplace'],
    ['s-31901-2003', 't-901003', 2, 'r-workplace'],
    ['s-31901-2008-dve', 't-901002', 2, 'r-workplace'],
    ['s-31901-2012', 't-901005', 2, 'r-workplace'],
  ];
  for (const [s, t, h, r] of pvs2Both) {
    add(s, t, ['g-683190101'], h, r, 'consecutive');
    add(s, t, ['g-683190102'], h, r, 'consecutive');
  }
  // โครงงาน 2 ปวส. 2 แยกกลุ่มให้ อ.คมสรรค์ และ อ.สันติชัย
  add('s-31901-2017', 't-901003', ['g-683190101'], 2, 'r-workplace', 'consecutive');
  add('s-31901-2017', 't-901005', ['g-683190102'], 2, 'r-workplace', 'consecutive');

  return list;
}

export const SEED_ASSIGNMENTS = buildSeedAssignments();
