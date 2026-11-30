import { z } from "zod";

export const createSuggestionSchema = z.object({
  authorName: z.string().trim().min(2, "ชื่อต้องยาวอย่างน้อย 2 ตัวอักษร").max(40, "ชื่อยาวเกิน 40 ตัวอักษร"),
  textTh: z.string().trim().min(1, "ต้องใส่คำแปล").max(2000),
  note: z
    .string()
    .trim()
    .max(300, "หมายเหตุยาวเกิน 300 ตัวอักษร")
    .nullish()
    .transform((v) => v || null),
});

export const listSuggestionQuerySchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).default("PENDING"),
});

/** ผู้ดูแลแก้ถ้อยคำเล็กน้อยก่อนอนุมัติได้ */
export const approveSuggestionSchema = z.object({
  textTh: z.string().trim().min(1, "คำแปลห้ามว่าง").max(2000).optional(),
});
