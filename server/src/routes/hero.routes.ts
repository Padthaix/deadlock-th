import { Router } from "express";
import { getHero, getHeroStatsHandler, listHeroes } from "../controllers/hero.controller";

export const heroRouter = Router();
heroRouter.get("/", listHeroes);
heroRouter.get("/:id", getHero);
heroRouter.get("/:id/stats", getHeroStatsHandler);
