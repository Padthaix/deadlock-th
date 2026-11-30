/** ชนิดข้อมูลที่ได้จาก API (ตรงกับ Prisma schema ฝั่ง server) */

export type ChangeType = "BUFF" | "NERF" | "CHANGE" | "FIX" | "NEW";
export type ChangeCategory = "GENERAL" | "HERO" | "ITEM";
export type ItemSlot = "WEAPON" | "VITALITY" | "SPIRIT";
export type PatchStatus = "DRAFT" | "PUBLISHED";

export interface HeroRef {
  id: number;
  name: string;
  imageUrl: string | null;
  colorHex: string;
}

export interface ItemRef {
  id: number;
  name: string;
  imageUrl: string | null;
  slot: ItemSlot;
}

export interface Change {
  id: number;
  patchId: number;
  category: ChangeCategory;
  changeType: ChangeType;
  textEn: string;
  textTh: string | null;
  /** คำแปลมาจากระบบแปลอัตโนมัติ (ยังไม่มีคนตรวจ) */
  machineTranslated: boolean;
  sortOrder: number;
  updatedAt: string;
  heroId: number | null;
  itemId: number | null;
  hero: HeroRef | null;
  item: ItemRef | null;
}

export interface PatchStats {
  total: number;
  translated: number;
  buffs: number;
  nerfs: number;
}

export interface PatchSummary {
  id: number;
  title: string;
  publishedAt: string;
  sourceUrl: string | null;
  summaryTh: string | null;
  status: PatchStatus;
  createdAt: string;
  updatedAt: string;
  stats: PatchStats;
}

export interface PatchDetail extends PatchSummary {
  changes: Change[];
}

export interface PatchInput {
  title: string;
  publishedAt: string;
  sourceUrl?: string | null;
  summaryTh?: string | null;
  status: PatchStatus;
}

export interface ChangeInput {
  textEn: string;
  textTh?: string | null;
  changeType?: ChangeType;
  category?: ChangeCategory;
  heroId?: number | null;
  itemId?: number | null;
}

export interface Hero {
  id: number;
  gameId: number;
  className: string;
  name: string;
  heroType: string | null;
  complexity: number;
  roleEn: string | null;
  imageUrl: string | null;
  colorHex: string;
}

export interface HeroListItem extends Hero {
  changeCount: number;
  buffs: number;
  nerfs: number;
}

export interface HeroChange extends Omit<Change, "hero" | "item"> {
  patch: { id: number; title: string; publishedAt: string; status: PatchStatus };
}

export interface HeroDetail extends Hero {
  changes: HeroChange[];
}

export interface HeroStatsResponse {
  heroId: number;
  source: string;
  stats: { winRate: number; pickRate: number; matches: number } | null;
}

export interface Item {
  id: number;
  className: string;
  name: string;
  slot: ItemSlot;
  tier: number;
  cost: number;
  imageUrl: string | null;
}


export interface Overview {
  patches: number;
  changes: number;
  translated: number;
  heroes: number;
}

export type SuggestionStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface SuggestionInput {
  authorName: string;
  textTh: string;
  note?: string | null;
}

/** คำแปลที่ผู้ใช้เสนอ พร้อมบรรทัดต้นทาง (สำหรับผู้ดูแลตรวจ) */
export interface Suggestion {
  id: number;
  textTh: string;
  authorName: string;
  note: string | null;
  status: SuggestionStatus;
  createdAt: string;
  reviewedAt: string | null;
  changeId: number;
  change: {
    id: number;
    textEn: string;
    textTh: string | null;
    changeType: ChangeType;
    hero: { id: number; name: string } | null;
    item: { id: number; name: string } | null;
    patch: { id: number; title: string };
  };
}

/** สถานะระบบอัปเดตอัตโนมัติ (ดึงแพตช์จาก Steam + แปลอัตโนมัติ) */
export interface SyncStatus {
  running: boolean;
  lastRunAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  importedPatches: number;
  translatedLines: number;
  pendingLines: number;
  nextRunAt: string | null;
}
