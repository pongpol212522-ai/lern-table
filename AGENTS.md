---
description: Workspace rules for lern-table project
---

# กฎการทำงานของโปรเจกต์ lern-table

## 1. การส่งโค้ดขึ้น GitHub ทุกครั้งหลังแก้ไข
- **ทุกครั้งที่มีการแก้ไขหรือเพิ่มโค้ดในโปรเจกต์นี้** หลังจากทดสอบ/Build เรียบร้อยแล้ว **ต้องส่งโค้ดล่าสุดขึ้น GitHub repository (`https://github.com/pongpol212522-ai/lern-table`, branch `main`) ทุกครั้งทันที** โดยไม่ต้องรอให้ผู้ใช้สั่งซ้ำ
- เครื่องนี้ไม่มี `git` CLI ติดตั้งใน PATH ให้ใช้สคริปต์ `node scripts/push-github.mjs "<commit message>"` (อ่าน Token จากไฟล์ `github.md` ในเครื่อง) เพื่ออัปโหลดการเปลี่ยนแปลงล่าสุดขึ้น GitHub

## 2. ความปลอดภัยของข้อมูลลับ (ห้ามส่งขึ้น GitHub เด็ดขาด)
- ห้ามอัปโหลดไฟล์ความลับขึ้น GitHub เด็ดขาด ได้แก่: `github.md`, `firebase.md`, `.env`, `.env.local` รวมถึงโฟลเดอร์ `node_modules` และ `dist`
- ตรวจสอบให้แน่ใจว่าโค้ดที่ส่งขึ้น GitHub ไม่มี Personal Access Token หรือรหัสผ่านฝังอยู่
