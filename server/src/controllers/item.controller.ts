import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../utils/asyncHandler";

const querySchema = z.object({ slot: z.enum(["WEAPON", "VITALITY", "SPIRIT"]).optional() });

/** GET /api/items?slot= */
export const listItems = asyncHandler(async (req, res) => {
  const { slot } = querySchema.parse(req.query);
  const items = await prisma.item.findMany({
    where: slot ? { slot } : {},
    orderBy: [{ slot: "asc" }, { tier: "asc" }, { name: "asc" }],
  });
  res.json(items);
});
