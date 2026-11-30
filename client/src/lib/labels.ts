import type { ChangeCategory, ChangeType, ItemSlot, PatchStatus } from "../types/api";

export const changeTypeLabel: Record<ChangeType, string> = {
  BUFF: "บัฟ",
  NERF: "เนิร์ฟ",
  CHANGE: "ปรับ",
  FIX: "แก้บั๊ก",
  NEW: "ใหม่",
};

export const changeTypeClass: Record<ChangeType, string> = {
  BUFF: "badge-success",
  NERF: "badge-error",
  CHANGE: "badge-info",
  FIX: "badge-warning",
  NEW: "badge-secondary",
};

export const categoryLabel: Record<ChangeCategory, string> = {
  GENERAL: "ระบบ / แมพ",
  HERO: "ฮีโร่",
  ITEM: "ไอเทม",
};

export const slotLabel: Record<ItemSlot, string> = {
  WEAPON: "Weapon",
  VITALITY: "Vitality",
  SPIRIT: "Spirit",
};

export const statusLabel: Record<PatchStatus, string> = {
  DRAFT: "ร่าง",
  PUBLISHED: "เผยแพร่แล้ว",
};

export const heroTypeLabel: Record<string, string> = {
  assassin: "Assassin",
  brawler: "Brawler",
  marksman: "Marksman",
  mystic: "Mystic",
  healer: "Support",
};

export const CHANGE_TYPES: ChangeType[] = ["BUFF", "NERF", "CHANGE", "FIX", "NEW"];
export const CATEGORIES: ChangeCategory[] = ["HERO", "ITEM", "GENERAL"];
