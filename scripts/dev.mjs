#!/usr/bin/env node
/**
 * คำสั่งเดียวรันทั้งโปรเจกต์:  npm run dev
 *
 *  1. ติดตั้ง package ของ server / client ถ้ายังไม่ได้ติดตั้ง
 *  2. เปิด PostgreSQL แบบฝังในโปรเจกต์ (embedded-postgres) ไม่ต้องติดตั้ง PostgreSQL เอง
 *     - ถ้าอยากใช้ PostgreSQL ของตัวเอง ให้ใส่ DATABASE_URL ใน server/.env (port อื่นที่ไม่ใช่ 54329)
 *  3. สร้างตารางด้วย Prisma Migrate และใส่ข้อมูลตั้งต้น (seed) ครั้งแรก
 *  4. เปิด API (port 4000) และเว็บ (port 5173) แล้วเปิดเบราว์เซอร์ให้
 *
 * ตัวเลือก:  --reset  ล้างฐานข้อมูลแล้ว seed ใหม่
 *            --no-start  เตรียมฐานข้อมูลอย่างเดียว ไม่เปิดเว็บ
 *            --no-open   ไม่ต้องเปิดเบราว์เซอร์
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SERVER = path.join(ROOT, "server");
const CLIENT = path.join(ROOT, "client");
const ENV_FILE = path.join(SERVER, ".env");
const EMBEDDED_PORT = 54329;
const DB_NAME = "deadlock_th";
const EMBEDDED_URL = `postgresql://postgres:postgres@localhost:${EMBEDDED_PORT}/${DB_NAME}?schema=public`;

const args = new Set(process.argv.slice(2));
const isWin = process.platform === "win32";
const npmCmd = isWin ? "npm.cmd" : "npm";
const npxCmd = isWin ? "npx.cmd" : "npx";

const c = {
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  ok: (s) => `\x1b[32m${s}\x1b[0m`,
  warn: (s) => `\x1b[33m${s}\x1b[0m`,
  err: (s) => `\x1b[31m${s}\x1b[0m`,
  cyan: (s) => `\x1b[36m${s}\x1b[0m`,
  mag: (s) => `\x1b[35m${s}\x1b[0m`,
};
/** ข้อความ error ที่อ่านได้ (AggregateError ของ pg มักมี message ว่าง) */
function describe(e) {
  if (e instanceof AggregateError && e.errors?.length) return e.errors.map((x) => x.message || x.code).join(", ");
  if (e instanceof Error) return e.message || e.code || e.name;
  return String(e);
}
const step = (msg) => console.log(`${c.cyan("›")} ${msg}`);
const done = (msg) => console.log(`${c.ok("✓")} ${msg}`);

function run(cmd, cmdArgs, cwd, { quiet = false, env } = {}) {
  // Windows ต้องใช้ shell เพื่อรัน npm.cmd/npx.cmd → ส่งเป็นคำสั่งเดียว (ไม่มี argument ที่มาจากผู้ใช้)
  const res = spawnSync(isWin ? [cmd, ...cmdArgs].join(" ") : cmd, isWin ? [] : cmdArgs, {
    cwd,
    stdio: quiet ? "pipe" : "inherit",
    shell: isWin,
    env: { ...process.env, ...env },
    encoding: "utf8",
  });
  return { ok: res.status === 0, output: `${res.stdout ?? ""}${res.stderr ?? ""}` };
}

/* ---------------------------- 1) dependencies ---------------------------- */
function ensureInstalled(dir, label) {
  if (existsSync(path.join(dir, "node_modules"))) return;
  step(`ติดตั้ง package ของ ${label} (ครั้งแรกใช้เวลาสักครู่)`);
  if (!run(npmCmd, ["install"], dir).ok) {
    console.error(c.err(`ติดตั้ง package ของ ${label} ไม่สำเร็จ`));
    process.exit(1);
  }
}

/* ------------------------------ 2) database ------------------------------ */
function readEnvUrl() {
  if (!existsSync(ENV_FILE)) return null;
  const m = readFileSync(ENV_FILE, "utf8").match(/^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m);
  return m ? m[1] : null;
}

function readEnvAdminKey() {
  if (!existsSync(ENV_FILE)) return null;
  const m = readFileSync(ENV_FILE, "utf8").match(/^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m);
  return m ? m[1].trim() : null;
}

function writeEnv(url, adminKey) {
  const lines = [
    "# สร้างโดย scripts/dev.mjs — ถ้าจะใช้ PostgreSQL ของตัวเอง แก้ DATABASE_URL ได้เลย",
    `DATABASE_URL="${url}"`,
    "PORT=4000",
    'CLIENT_ORIGIN="http://localhost:5173"',
    "# รหัสผู้ดูแล ใช้เข้าหน้า /manage เพื่ออนุมัติคำแปล (เปลี่ยนเป็นอะไรก็ได้)",
    `ADMIN_KEY="${adminKey}"`,
    "",
  ];
  writeFileSync(ENV_FILE, lines.join("\n"));
}

/** ใช้ ADMIN_KEY เดิมใน server/.env ถ้ามี ไม่มีก็สุ่มให้ใหม่ */
function ensureAdminKey() {
  const existing = readEnvAdminKey();
  if (existing) return existing;
  const key = randomUUID().replace(/-/g, "").slice(0, 16);
  // ใช้ฐานข้อมูลของตัวเอง → ต่อท้ายไฟล์เดิม ไม่เขียนทับ
  if (existsSync(ENV_FILE)) {
    const text = readFileSync(ENV_FILE, "utf8");
    writeFileSync(ENV_FILE, `${text.replace(/\s*$/, "\n")}ADMIN_KEY="${key}"\n`);
  }
  return key;
}

async function startEmbeddedPostgres() {
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const dataDir = path.join(ROOT, ".pgdata");
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: "postgres",
    password: "postgres",
    port: EMBEDDED_PORT,
    persistent: true,
    autoRehydrateSymlinks: true,
    // บังคับ UTF-8 ไม่งั้น Windows ภาษาไทยจะได้ WIN874 แล้วบันทึกอีโมจิ/อักขระพิเศษไม่ได้
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    // บน Linux ถ้ารันด้วย root ต้องสร้าง user แยกให้ PostgreSQL
    createPostgresUser: process.platform === "linux" && process.getuid?.() === 0,
    onLog: () => {},
    onError: () => {},
  });
  if (!existsSync(path.join(dataDir, "PG_VERSION"))) {
    step("สร้างฐานข้อมูล PostgreSQL ในโปรเจกต์ (.pgdata)");
    mkdirSync(dataDir, { recursive: true });
    await pg.initialise();
  }
  step(`เปิด PostgreSQL ที่ port ${EMBEDDED_PORT}`);
  try {
    await pg.start();
  } catch (e) {
    console.error(c.err(`เปิด PostgreSQL ไม่สำเร็จ: ${describe(e)}`));
    console.error(c.dim("ลองปิดหน้าต่าง npm run dev อันเก่าที่ยังเปิดอยู่ แล้วรันใหม่"));
    process.exit(1);
  }
  const client = pg.getPgClient();
  await client.connect();
  const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [DB_NAME]);
  if (exists.rowCount === 0) {
    // template0 + locale C → สร้างเป็น UTF-8 ได้เสมอ ไม่ว่า cluster จะเป็น encoding อะไร
    await client.query(`CREATE DATABASE ${DB_NAME} ENCODING 'UTF8' TEMPLATE template0 LC_COLLATE 'C' LC_CTYPE 'C'`);
  }
  const enc = await client.query("SELECT pg_encoding_to_char(encoding) AS enc FROM pg_database WHERE datname = $1", [DB_NAME]);
  if (enc.rows[0]?.enc !== "UTF8") {
    console.log(c.warn(`  ฐานข้อมูลเป็น ${enc.rows[0]?.enc} ไม่ใช่ UTF-8 → อีโมจิ/อักขระพิเศษจะบันทึกไม่ได้`));
    console.log(c.warn("  แก้: ปิด npm run dev แล้วลบโฟลเดอร์ .pgdata จากนั้นรันใหม่ (ข้อมูลจะกลับเป็นค่าตั้งต้น)"));
  }
  await client.end();
  done("PostgreSQL พร้อมใช้งาน");
  return pg;
}

/** pg client จาก node_modules ของ server (ใช้เช็กตาราง / migration สำรอง) */
async function connect(url) {
  const require = createRequire(path.join(SERVER, "package.json"));
  const { Client } = require("pg");
  const client = new Client({ connectionString: url.replace(/\?schema=public$/, "") });
  await client.connect();
  return client;
}

/**
 * ใช้ `prisma migrate deploy` เป็นหลัก
 * ถ้าเครื่องดาวน์โหลด migration engine ของ Prisma ไม่ได้ (เช่น ออฟไลน์)
 * จะ apply ไฟล์ migration.sql เองและบันทึกลง _prisma_migrations แบบเดียวกับ Prisma
 */
/** เช็กว่าต่อฐานข้อมูลได้ไหม (ลองต่อกับ database postgres ถ้า database ปลายทางยังไม่ถูกสร้าง) */
async function canConnect(url) {
  try {
    const client = await connect(url.replace(/\/[^/?]+(\?|$)/, "/postgres$1"));
    await client.end();
    return true;
  } catch {
    return false;
  }
}

async function migrate(url) {
  step("สร้าง/อัปเดตตารางด้วย Prisma Migrate");
  const res = run(npxCmd, ["prisma", "migrate", "deploy"], SERVER, { quiet: true });
  if (res.ok) {
    done("ตารางพร้อม (prisma migrate deploy)");
    return;
  }
  console.log(c.warn("  prisma migrate deploy ใช้ไม่ได้ในเครื่องนี้ → apply ไฟล์ migration โดยตรง"));
  console.log(c.dim(res.output.split("\n").filter(Boolean).slice(-3).join("\n")));

  const client = await connect(url);
  await client.query(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" VARCHAR(36) PRIMARY KEY NOT NULL,
    "checksum" VARCHAR(64) NOT NULL,
    "finished_at" TIMESTAMPTZ,
    "migration_name" VARCHAR(255) NOT NULL,
    "logs" TEXT,
    "rolled_back_at" TIMESTAMPTZ,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "applied_steps_count" INTEGER NOT NULL DEFAULT 0
  )`);
  const applied = new Set((await client.query(`SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL`)).rows.map((r) => r.migration_name));
  const dir = path.join(SERVER, "prisma", "migrations");
  for (const name of readdirSync(dir).filter((n) => existsSync(path.join(dir, n, "migration.sql"))).sort()) {
    if (applied.has(name)) continue;
    const sql = readFileSync(path.join(dir, name, "migration.sql"), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(
        `INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count) VALUES ($1, $2, now(), $3, 1)`,
        [randomUUID(), createHash("sha256").update(sql).digest("hex"), name],
      );
      await client.query("COMMIT");
      done(`apply ${name}`);
    } catch (e) {
      await client.query("ROLLBACK");
      await client.end();
      throw e;
    }
  }
  await client.end();
}

async function resetSchema(url) {
  step("ล้างฐานข้อมูลเดิม");
  const client = await connect(url);
  await client.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  await client.end();
}

async function seedIfEmpty(url, force) {
  const client = await connect(url);
  const { rows } = await client.query(`SELECT count(*)::int AS n FROM heroes`);
  await client.end();
  if (rows[0].n > 0 && !force) {
    done(`มีข้อมูลอยู่แล้ว (ฮีโร่ ${rows[0].n} ตัว) — ข้ามการ seed`);
    return;
  }
  step("ใส่ข้อมูลตั้งต้น (prisma db seed)");
  if (run(npxCmd, ["prisma", "db", "seed"], SERVER, { quiet: true }).ok) {
    done("seed เสร็จ");
    return;
  }
  // สำรอง: รัน seed script ตรง ๆ (กรณี Prisma CLI ออฟไลน์)
  if (!run(npxCmd, ["tsx", "prisma/seed.ts"], SERVER).ok) throw new Error("seed ไม่สำเร็จ");
}

/* ------------------------------- 3) start ------------------------------- */
const children = [];

function startProcess(label, color, dir, onLine) {
  const child = spawn(isWin ? `${npmCmd} run dev` : npmCmd, isWin ? [] : ["run", "dev"], {
    cwd: dir,
    shell: isWin,
    env: { ...process.env, FORCE_COLOR: "1" },
  });
  children.push(child);
  const prefix = color(`[${label}]`);
  const pipe = (stream) => {
    let buf = "";
    stream.on("data", (chunk) => {
      buf += chunk.toString();
      const lines = buf.split(/\r?\n/);
      buf = lines.pop() ?? "";
      for (const line of lines) {
        if (line.trim()) console.log(`${prefix} ${line}`);
        onLine?.(line);
      }
    });
  };
  pipe(child.stdout);
  pipe(child.stderr);
  child.on("exit", (code) => {
    if (!shuttingDown) console.log(c.warn(`${prefix} หยุดทำงาน (code ${code})`));
  });
}

function openBrowser(url) {
  if (args.has("--no-open")) return;
  const cmd = isWin ? "cmd" : process.platform === "darwin" ? "open" : "xdg-open";
  const cmdArgs = isWin ? ["/c", "start", "", url] : [url];
  spawn(cmd, cmdArgs, { detached: true, stdio: "ignore" }).on("error", () => {}).unref();
}

let shuttingDown = false;
let embedded = null;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(c.dim("\nกำลังปิด..."));
  for (const child of children) {
    if (!child.pid) continue;
    if (isWin) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else child.kill("SIGTERM");
  }
  if (embedded) await embedded.stop().catch(() => {});
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

/* -------------------------------- main -------------------------------- */
async function main() {
  console.log(c.mag("\n  Deadlock TH — แพตช์โน้ต Deadlock ภาษาไทย\n"));
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 20) {
    console.error(c.err(`ต้องใช้ Node.js 20 ขึ้นไป (ตอนนี้ ${process.versions.node})`));
    process.exit(1);
  }

  ensureInstalled(SERVER, "server");
  ensureInstalled(CLIENT, "client");

  const existing = readEnvUrl();
  let useOwnDb = Boolean(existing) && !existing.includes(`:${EMBEDDED_PORT}/`);
  if (useOwnDb && !(await canConnect(existing))) {
    console.log(c.warn(`  ต่อ PostgreSQL ตาม server/.env ไม่ได้ (${existing.replace(/:[^:@/]*@/, ":***@")})`));
    console.log(c.warn("  → ใช้ PostgreSQL ที่ฝังมากับโปรเจกต์แทน (ไฟล์เดิมเก็บไว้ที่ server/.env.backup)"));
    copyFileSync(ENV_FILE, path.join(SERVER, ".env.backup"));
    useOwnDb = false;
  }
  let url;
  const adminKey = ensureAdminKey();
  if (useOwnDb) {
    url = existing;
    done("ใช้ PostgreSQL ตาม DATABASE_URL ใน server/.env");
  } else {
    embedded = await startEmbeddedPostgres();
    url = EMBEDDED_URL;
    writeEnv(url, adminKey);
  }

  if (!existsSync(path.join(SERVER, "src", "generated", "prisma", "client.ts"))) {
    step("สร้าง Prisma Client");
    run(npxCmd, ["prisma", "generate"], SERVER);
  }

  try {
    if (args.has("--reset")) await resetSchema(url);
    await migrate(url);
    await seedIfEmpty(url, args.has("--reset"));
  } catch (e) {
    console.error(c.err(`เตรียมฐานข้อมูลไม่สำเร็จ: ${describe(e)}`));
    if (useOwnDb) console.error(c.dim("ตรวจสอบ DATABASE_URL ใน server/.env (รหัสผ่าน / PostgreSQL เปิดอยู่หรือไม่)"));
    await shutdown();
    return;
  }

  if (args.has("--no-start")) {
    done("เตรียมฐานข้อมูลเสร็จแล้ว");
    await shutdown();
    return;
  }

  step("เปิด API และเว็บ (กด Ctrl+C เพื่อหยุดทั้งหมด)");
  startProcess("api", c.cyan, SERVER);
  let opened = false;
  startProcess("web", c.mag, CLIENT, (line) => {
    if (!opened && /localhost:5173/.test(line.replace(/\x1b\[[0-9;]*m/g, ""))) {
      opened = true;
      console.log(c.ok("\n  ✓ เปิดเว็บที่ http://localhost:5173"));
      console.log(`  รหัสผู้ดูแล (หน้า /manage): ${c.cyan(adminKey)} ${c.dim("— แก้ได้ที่ ADMIN_KEY ใน server/.env")}\n`);
      setTimeout(() => openBrowser("http://localhost:5173"), 1500);
    }
  });
}

main().catch(async (e) => {
  console.error(c.err(e instanceof Error ? e.stack ?? e.message : String(e)));
  await shutdown();
});
