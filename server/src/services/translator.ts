/**
 * แปลบรรทัดแพตช์ภาษาอังกฤษเป็นไทยอัตโนมัติ (Google Translate แบบฟรี ไม่ต้องใช้ key)
 *
 * หลักการ:
 *  1. ชื่อฮีโร่/ไอเทม/สกิลที่อยู่หน้าบรรทัด ("Abrams: Siphon Life - ...") เก็บเป็นภาษาอังกฤษเหมือนในเกม
 *     ส่งไปแปลเฉพาะเนื้อความ
 *  2. แปลหลายบรรทัดในคำขอเดียว (คั่นด้วยขึ้นบรรทัดใหม่) เพื่อไม่ยิงถี่เกินไป
 *  3. แก้ศัพท์เกมที่ Google แปลผิดด้วยคลังศัพท์ของเราเอง (GLOSSARY)
 *  4. ตัวเลขในคำแปลต้องครบเท่าต้นฉบับ ถ้าไม่ครบถือว่าแปลไม่ผ่าน (ปล่อยเป็นต้นฉบับไว้ก่อน)
 *
 * หมายเหตุ: endpoint นี้ Google ไม่ได้เปิดให้ใช้อย่างเป็นทางการ อาจโดนจำกัดหรือเลิกใช้ได้
 * ถ้าแปลไม่ได้ ระบบจะลองใหม่รอบถัดไปเอง เว็บยังแสดงต้นฉบับอังกฤษระหว่างนั้น
 */

const ENDPOINT = "https://translate.googleapis.com/translate_a/single";
/** จำกัดความยาวต่อคำขอ (ตัวอักษรภาษาอังกฤษ) */
const MAX_CHARS_PER_REQUEST = 3500;

interface GlossaryRule {
  /** คำที่ Google แปลออกมา */
  th: RegExp;
  /** คำที่ผู้เล่นไทยใช้จริง (ศัพท์เฉพาะในเกมใช้ทับศัพท์อังกฤษ) */
  use: string;
  /** ใช้กฎนี้เฉพาะเมื่อต้นฉบับอังกฤษมีคำนี้ (กันแปลงผิดความหมาย) */
  when?: RegExp;
}

/** คลังศัพท์ของเรา: แก้ศัพท์เกมที่ Google แปลผิด (เรียงจากวลียาวไปสั้น) */
const GLOSSARY: GlossaryRule[] = [
  { th: /สุขภาพ/g, use: "พลังชีวิต" },
  { th: /บุญ|ประโยชน์/g, use: " Boon ", when: /\bboons?\b/i },
  { th: /ความเสียหาย/g, use: "ดาเมจ" },
  { th: /พลังวิญญาณ/g, use: " Spirit Power ", when: /spirit power/i },
  // Google แปลทั้ง Spirit (สายพลัง) และ Soul (เงินในเกม) เป็น "วิญญาณ" → ดูจากต้นฉบับ
  { th: /วิญญาณ/g, use: " Spirit ", when: /\bspirit/i },
  { th: /วิญญาณ/g, use: " Soul ", when: /\bsouls?\b/i },
  { th: /การขโมยชีวิต|ขโมยชีวิต|ดูดเลือด/g, use: " Lifesteal ", when: /lifesteal/i },
  { th: /ต่อต้านการรักษา/g, use: " Anti-Heal ", when: /anti-?heal/i },
  { th: /ระยะประชิด/g, use: " Melee ", when: /melee/i },
];

/** ใช้คลังศัพท์ แล้วจัดช่องว่างรอบคำอังกฤษให้อ่านง่าย */
function applyGlossary(th: string, en: string): string {
  const out = GLOSSARY.reduce((t, rule) => (rule.when && !rule.when.test(en) ? t : t.replace(rule.th, rule.use)), th);
  return out
    .replace(/([฀-๿])([A-Za-z])/g, "$1 $2")
    .replace(/([A-Za-z%])([฀-๿])/g, "$1 $2")
    .replace(/ {2,}/g, " ")
    .replace(/ ([),.])/g, "$1")
    .trim();
}

/** ตัวเลขทั้งหมดในข้อความ (ใช้ตรวจว่าแปลแล้วตัวเลขไม่หาย/ไม่เพี้ยน) */
function numbersIn(text: string): string[] {
  return (text.replace(/(\d),(\d{3})/g, "$1$2").match(/\d+(?:\.\d+)?/g) ?? []).sort();
}

/** แยก "หัว" ที่ไม่ต้องแปล (ชื่อฮีโร่/ไอเทม/สกิล) ออกจากเนื้อความ */
export function splitSubject(textEn: string): { head: string; body: string } {
  const line = textEn.replace(/^[-–•]\s*/, "");
  const colon = line.indexOf(": ");
  if (colon <= 0 || colon > 40) return { head: "", body: line };
  let headEnd = colon + 2;
  // "Abrams: Siphon Life - T3 ..." → เก็บชื่อสกิลไว้ด้วย
  const dash = line.indexOf(" - ", headEnd);
  if (dash > 0 && dash - headEnd <= 30) headEnd = dash + 3;
  return { head: line.slice(0, headEnd), body: line.slice(headEnd) };
}

async function googleTranslate(text: string): Promise<string> {
  const res = await fetch(`${ENDPOINT}?client=gtx&sl=en&tl=th&dt=t`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: new URLSearchParams({ q: text }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Google Translate ตอบกลับ ${res.status}`);
  const data = (await res.json()) as [Array<[string, string]>];
  return data[0].map((part) => part[0]).join("");
}

/** แบ่งบรรทัดเป็นกลุ่ม ไม่ให้เกินความยาวต่อคำขอ */
function chunk(bodies: string[]): number[][] {
  const groups: number[][] = [];
  let current: number[] = [];
  let size = 0;
  bodies.forEach((body, i) => {
    if (current.length > 0 && size + body.length > MAX_CHARS_PER_REQUEST) {
      groups.push(current);
      current = [];
      size = 0;
    }
    current.push(i);
    size += body.length + 1;
  });
  if (current.length > 0) groups.push(current);
  return groups;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * แปลหลายบรรทัด คืนค่าเป็น array ขนาดเท่ากัน (null = แปลไม่ผ่าน ให้ลองใหม่รอบหน้า)
 * ถ้า Google ปฏิเสธ (โดนจำกัด) จะ throw เพื่อให้ระบบหยุดรอบนี้แล้วค่อยลองใหม่
 */
export async function translateLines(lines: string[]): Promise<(string | null)[]> {
  const parts = lines.map(splitSubject);
  const results: (string | null)[] = lines.map(() => null);

  for (const group of chunk(parts.map((p) => p.body))) {
    const joined = group.map((i) => parts[i].body.replace(/\n/g, " ")).join("\n");
    const translated = (await googleTranslate(joined)).split("\n");

    // จำนวนบรรทัดไม่ตรง → แปลทีละบรรทัดแทน
    const perLine =
      translated.length === group.length
        ? translated
        : await group.reduce<Promise<string[]>>(async (accP, i) => {
            const acc = await accP;
            await sleep(300);
            acc.push(await googleTranslate(parts[i].body));
            return acc;
          }, Promise.resolve([]));

    group.forEach((lineIndex, k) => {
      const body = applyGlossary((perLine[k] ?? "").trim(), parts[lineIndex].body);
      const { head } = parts[lineIndex];
      const full = `${head}${body}`.trim();
      const ok = body.length > 0 && numbersIn(full).join() === numbersIn(lines[lineIndex].replace(/^[-–•]\s*/, "")).join();
      results[lineIndex] = ok ? full : null;
    });
    await sleep(800); // เว้นจังหวะระหว่างคำขอ
  }
  return results;
}
