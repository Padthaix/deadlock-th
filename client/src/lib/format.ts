const dateFmt = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const numberFmt = new Intl.NumberFormat("th-TH");

export const formatDate = (iso: string): string => dateFmt.format(new Date(iso));
export const formatDateTime = (iso: string): string => dateTimeFmt.format(new Date(iso));
export const formatNumber = (n: number): string => numberFmt.format(n);
export const formatPercent = (ratio: number): string => `${(ratio * 100).toFixed(1)}%`;

/** แปลง ISO เป็นค่าสำหรับ <input type="date"> */
export const toDateInput = (iso: string): string => iso.slice(0, 10);

/** เวลาแบบ "5 นาทีที่แล้ว" */
export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "เมื่อสักครู่";
  if (diff < 3600) return `${Math.floor(diff / 60)} นาทีที่แล้ว`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ชั่วโมงที่แล้ว`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} วันที่แล้ว`;
  return formatDate(iso);
}

/** ตัด "- " ด้านหน้าบรรทัดแพตช์ภาษาอังกฤษออก */
export const cleanLine = (text: string): string => text.replace(/^[-–•\s]+/, "");
