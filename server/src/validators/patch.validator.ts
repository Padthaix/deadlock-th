import { z } from "zod";

const changeType = z.enum(["BUFF", "NERF", "CHANGE", "FIX", "NEW"]);
const category = z.enum(["GENERAL", "HERO", "ITEM"]);
const status = z.enum(["DRAFT", "PUBLISHED"]);

const optionalUrl = z
  .string()
  .trim()
  .url("ลิงก์ต้นฉบับไม่ถูกต้อง")
  .max(300)
  .nullish()
  .or(z.literal("").transform(() => null));

export const createPatchSchema = z.object({
  title: z.string().trim().min(3, "ชื่อแพตช์ต้องยาวอย่างน้อย 3 ตัวอักษร").max(150),
  publishedAt: z.coerce.date({ invalid_type_error: "วันที่ไม่ถูกต้อง" }),
  sourceUrl: optionalUrl,
  summaryTh: z.string().trim().max(2000).nullish(),
  status: status.default("DRAFT"),
});
export const updatePatchSchema = createPatchSchema.partial();

export const listPatchQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: status.optional(),
});

export const createChangeSchema = z.object({
  textEn: z.string().trim().min(1, "ต้องมีข้อความต้นฉบับ").max(2000),
  textTh: z.string().trim().max(2000).nullish(),
  changeType: changeType.optional(),
  category: category.optional(),
  heroId: z.number().int().positive().nullish(),
  itemId: z.number().int().positive().nullish(),
  sortOrder: z.number().int().min(0).optional(),
});
export const updateChangeSchema = createChangeSchema.partial();

export type CreatePatchInput = z.infer<typeof createPatchSchema>;
export type CreateChangeInput = z.infer<typeof createChangeSchema>;
