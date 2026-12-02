# Deadlock TH — แพตช์โน้ต Deadlock ภาษาไทย

เว็บแอปสำหรับ **ชุมชนผู้เล่น Deadlock ชาวไทย** แปลแพตช์โน้ตของเกม Deadlock (Valve) เป็นภาษาไทยทีละบรรทัด
ติดป้ายบัฟ/เนิร์ฟ เห็นตัวเลขก่อน/หลังชัดเจน และติดตามเฉพาะฮีโร่ที่เล่น — ทำไว้แชร์ลิงก์ในกลุ่ม Facebook ของผู้เล่นไทย

> โปรเจกต์ Final CS319 · แฟนเมด ไม่เกี่ยวข้องกับ Valve
>
> **เว็บออนไลน์:** https://deadlock-th.onrender.com

## สมาชิกกลุ่ม

| ชื่อ | รหัสนักศึกษา |
|---|---|
| Chayapol Chuaibamrung | 1660701705 |
| Teerapat Sawangdee | 1660703495 |
| Pichet Saelor | 1660704634 |
| Worapin Thongthi | 1660702943 |

## สถาปัตยกรรม (Modern Decoupled SPA)

```
client/  React + TypeScript (Vite) ── REST API (JSON) ──▶ server/  Express + TypeScript
  ├─ React Router v7  (routing)                             ├─ Prisma ORM 7 ──▶ PostgreSQL
  ├─ Zustand          (Client State: ฮีโร่ที่ติดตาม, การแสดงต้นฉบับ, ธีม, รหัสผู้ดูแล)  └─ เรียก API ภายนอก: Deadlock API (แพตช์จาก Steam News)
  ├─ TanStack Query   (Server Cache: แพตช์, ฮีโร่, คำแปลที่รอตรวจ)
  └─ Tailwind CSS + DaisyUI
```

## ฟีเจอร์หลัก

| ฟีเจอร์ | รายละเอียด |
|---|---|
| หน้ารายการแพตช์ `/patches` | ค้นหาได้ทั้งไทย/อังกฤษ (ค้นฝั่ง server) |
| หน้ารายละเอียด `/patches/:id` | คำแปลทีละบรรทัด ตัวเลขก่อน/หลังแบบ diff กรองบัฟ/เนิร์ฟ ดูต้นฉบับอังกฤษ จัดกลุ่มตามฮีโร่ |
| ฮีโร่ `/heroes`, `/heroes/:id` | ฮีโร่ 44 ตัว ประวัติการเปลี่ยนแปลงทุกแพตช์ อัตราชนะ/อัตราการเลือกจาก Deadlock API |
| ติดตามฮีโร่ | เก็บใน Zustand + LocalStorage หน้าแรกสรุปให้ว่าแพตช์ล่าสุดแตะฮีโร่ที่ติดตามอย่างไร |
| อัปเดตอัตโนมัติ (ไม่ต้องมีคนดูแล) | server ดึงแพตช์จาก Steam News ทุก 30 นาที (ย้อนหลังตั้งแต่ 30 พ.ย. 2025) แปลเป็นไทยอัตโนมัติ เดาป้ายบัฟ/เนิร์ฟ ผูกฮีโร่/ไอเทม แล้วเผยแพร่เอง + เพิ่มฮีโร่/ไอเทมใหม่จาก Deadlock API |
| เสนอคำแปล | ผู้เล่นทุกคนกด "เสนอคำแปล" ใต้บรรทัดไหนก็ได้ คำแปลเดิมยังแสดงอยู่จนกว่าผู้ดูแลจะอนุมัติ |
| หน้าผู้ดูแล `/manage` | ต้องใส่รหัสผู้ดูแล (`ADMIN_KEY`) — สถานะการอัปเดตอัตโนมัติ + ปุ่มเช็กทันที, อนุมัติ/แก้/ไม่อนุมัติคำแปลที่เสนอ, Full CRUD แพตช์และบรรทัดแปล |
| UI/UX | Responsive, Skeleton Loader, Error Alert พร้อมปุ่มลองใหม่, ธีมมืด/สว่าง, ฟอนต์ Trirong + Anuphan |

## วิธีรัน (คำสั่งเดียว)

ต้องมีแค่ **Node.js 20+** — ไม่ต้องติดตั้ง PostgreSQL เอง

```bash
npm install      # ติดตั้ง package ทั้งโปรเจกต์ (root + server + client)
npm run dev      # เปิดทุกอย่างแล้วเปิดเบราว์เซอร์ที่ http://localhost:5173
```

`npm run dev` (ไฟล์ `scripts/dev.mjs`) จะทำให้อัตโนมัติ:

1. เปิด **PostgreSQL 17 ที่ฝังในโปรเจกต์** (แพ็กเกจ `embedded-postgres`, เก็บข้อมูลไว้ที่ `.pgdata/`, port 54329)
2. เขียน `server/.env` ให้ พร้อมสุ่ม `ADMIN_KEY` (รหัสผู้ดูแล) ครั้งแรก — รหัสจะแสดงในหน้าต่างตอนเปิดเว็บ
3. สร้างตารางด้วย **Prisma Migrate** (`prisma migrate deploy`)
4. ใส่ข้อมูลตั้งต้นด้วย `prisma db seed` เฉพาะครั้งแรก (ฮีโร่ 44, ไอเทม 156, แพตช์ 3, บรรทัดแปล 74)
5. เปิด API (port 4000) และเว็บ (port 5173) พร้อมกันในหน้าต่างเดียว กด `Ctrl+C` ปิดทั้งหมด
6. API เริ่มระบบอัปเดตอัตโนมัติ: ครั้งแรกจะดึงแพตช์ย้อนหลัง 1 ปี (~2,900 บรรทัด) และแปลให้ ใช้เวลาประมาณ 2–3 นาที (ต้องต่อเน็ต)

ตั้งค่าใน `server/.env` ได้: `AUTO_SYNC=false` ปิดระบบอัตโนมัติ, `SYNC_SINCE=2025-11-30` วันเริ่มดึงย้อนหลัง, `SYNC_INTERVAL_MINUTES=30` ความถี่ในการเช็ก

คำสั่งอื่น ๆ

| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `npm run db:reset` | ล้างฐานข้อมูลแล้ว seed ใหม่ |
| `npm run studio` | เปิด Prisma Studio ดูข้อมูลในตาราง (ต้องเปิด `npm run dev` ค้างไว้) |

**ใช้ PostgreSQL ของตัวเองแทน:** แก้ `DATABASE_URL` ใน `server/.env` ให้ชี้ไป PostgreSQL ของคุณ (port อื่นที่ไม่ใช่ 54329)
แล้วรัน `npm run dev` ตามปกติ ระบบจะใช้ฐานข้อมูลนั้นแทนตัวที่ฝังมา

## REST API

🔒 = ต้องส่งรหัสผู้ดูแลใน header `x-admin-key`

| Method | Endpoint | คำอธิบาย |
|---|---|---|
| GET | `/api/patches?search=&status=` | รายการแพตช์ |
| POST 🔒 | `/api/patches` | สร้างแพตช์ (201) |
| GET | `/api/patches/:id` | รายละเอียดแพตช์ + บรรทัดทั้งหมด |
| PATCH 🔒 | `/api/patches/:id` | แก้ไขแพตช์ |
| DELETE 🔒 | `/api/patches/:id` | ลบแพตช์ (204, ลบบรรทัดตาม Cascade) |
| POST 🔒 | `/api/patches/:patchId/changes` | เพิ่มบรรทัด |
| PATCH / DELETE 🔒 | `/api/changes/:id` | แก้ไข / ลบบรรทัด |
| POST | `/api/changes/:id/suggestions` | เสนอคำแปล (201, สถานะ PENDING) |
| GET 🔒 | `/api/suggestions?status=PENDING` | คำแปลที่เสนอ (PENDING / APPROVED / REJECTED) |
| POST 🔒 | `/api/suggestions/:id/approve` | อนุมัติ (แก้ถ้อยคำก่อนได้) → คำแปลขึ้นเว็บ |
| POST 🔒 | `/api/suggestions/:id/reject` | ไม่อนุมัติ |
| GET 🔒 | `/api/admin/check` | เช็กรหัสผู้ดูแล (204) |
| GET | `/api/heroes`, `/api/heroes/:id`, `/api/heroes/:id/stats` | ฮีโร่, ประวัติ, สถิติภายนอก |
| GET | `/api/items?slot=` | ไอเทม |
| GET | `/api/stats` | ตัวเลขสรุปหน้าแรก |
| GET | `/api/sync/status` | สถานะระบบอัปเดตอัตโนมัติ |
| POST 🔒 | `/api/sync/run` | สั่งเช็กแพตช์ใหม่และแปลทันที |

Validation ด้วย Zod → 400, รหัสผู้ดูแลผิด → 401, ไม่พบข้อมูล → 404, ข้อมูลซ้ำ/ตรวจไปแล้ว → 409, API ภายนอกล่ม → 502

## โครงสร้างโฟลเดอร์

```
scripts/dev.mjs             คำสั่ง npm run dev (เปิด DB + migrate + seed + API + เว็บ)
server/
  prisma/schema.prisma, migrations/, seed.ts, data/*.json (snapshot ข้อมูล seed ใช้ได้แม้ไม่มีเน็ต)
  src/config, lib, routes, controllers, validators, middlewares, services, utils
client/
  src/pages, components, features/{patches,heroes,items,external,suggestions}, stores, lib, types
docs/schema.png              ภาพ Schema ฐานข้อมูล
```

## แหล่งข้อมูลและเครดิต

- แพตช์: Steam News API (`ISteamNews/GetNewsForApp` ไม่ต้องใช้ key) — แพตช์ที่ Valve ลงเฉพาะในฟอรัมยังดึงไม่ได้ (ฟอรัมมีระบบกันบอท)
- คำแปลอัตโนมัติ: Google Translate (endpoint ฟรีที่ไม่เป็นทางการ อาจโดนจำกัดได้ ระบบจะลองใหม่รอบถัดไปเอง) + คลังศัพท์เกมของเราเองใน `server/src/services/translator.ts`
- ฮีโร่ ไอเทม และสถิติ: [Deadlock API](https://deadlock-api.com) (ชุมชนทำ ไม่ได้รับการรับรองจาก Valve)
- เดิมเคยแสดงจำนวนผู้เล่นออนไลน์จาก Steam Web API แต่ Steam ไม่เปิดตัวเลขนี้ของ Deadlock (`GetNumberOfCurrentPlayers` ตอบ 404) จึงเอาออก
- Deadlock เป็นเครื่องหมายการค้าของ Valve Corporation
