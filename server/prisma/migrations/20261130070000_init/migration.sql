-- CreateEnum
CREATE TYPE "ChangeType" AS ENUM ('BUFF', 'NERF', 'CHANGE', 'FIX', 'NEW');

-- CreateEnum
CREATE TYPE "ChangeCategory" AS ENUM ('GENERAL', 'HERO', 'ITEM');

-- CreateEnum
CREATE TYPE "ItemSlot" AS ENUM ('WEAPON', 'VITALITY', 'SPIRIT');

-- CreateEnum
CREATE TYPE "PatchStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateTable
CREATE TABLE "heroes" (
    "id" SERIAL NOT NULL,
    "gameId" INTEGER NOT NULL,
    "className" VARCHAR(60) NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "heroType" VARCHAR(30),
    "complexity" INTEGER NOT NULL DEFAULT 1,
    "roleEn" VARCHAR(200),
    "imageUrl" VARCHAR(300),
    "colorHex" VARCHAR(7) NOT NULL DEFAULT '#888888',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "heroes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "items" (
    "id" SERIAL NOT NULL,
    "className" VARCHAR(80) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "slot" "ItemSlot" NOT NULL,
    "tier" INTEGER NOT NULL,
    "cost" INTEGER NOT NULL,
    "imageUrl" VARCHAR(300),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patches" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "sourceUrl" VARCHAR(300),
    "summaryTh" TEXT,
    "status" "PatchStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "changes" (
    "id" SERIAL NOT NULL,
    "category" "ChangeCategory" NOT NULL DEFAULT 'GENERAL',
    "changeType" "ChangeType" NOT NULL DEFAULT 'CHANGE',
    "textEn" TEXT NOT NULL,
    "textTh" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "patchId" INTEGER NOT NULL,
    "heroId" INTEGER,
    "itemId" INTEGER,

    CONSTRAINT "changes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" SERIAL NOT NULL,
    "nickname" VARCHAR(30) NOT NULL,
    "authorKey" VARCHAR(64) NOT NULL,
    "body" VARCHAR(500) NOT NULL,
    "edited" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "patchId" INTEGER NOT NULL,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "heroes_gameId_key" ON "heroes"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "heroes_className_key" ON "heroes"("className");

-- CreateIndex
CREATE UNIQUE INDEX "heroes_name_key" ON "heroes"("name");

-- CreateIndex
CREATE UNIQUE INDEX "items_className_key" ON "items"("className");

-- CreateIndex
CREATE UNIQUE INDEX "items_name_key" ON "items"("name");

-- CreateIndex
CREATE UNIQUE INDEX "patches_sourceUrl_key" ON "patches"("sourceUrl");

-- CreateIndex
CREATE INDEX "patches_publishedAt_idx" ON "patches"("publishedAt");

-- CreateIndex
CREATE INDEX "changes_patchId_sortOrder_idx" ON "changes"("patchId", "sortOrder");

-- CreateIndex
CREATE INDEX "changes_heroId_idx" ON "changes"("heroId");

-- CreateIndex
CREATE INDEX "changes_itemId_idx" ON "changes"("itemId");

-- CreateIndex
CREATE INDEX "messages_patchId_createdAt_idx" ON "messages"("patchId", "createdAt");

-- AddForeignKey
ALTER TABLE "changes" ADD CONSTRAINT "changes_patchId_fkey" FOREIGN KEY ("patchId") REFERENCES "patches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "changes" ADD CONSTRAINT "changes_heroId_fkey" FOREIGN KEY ("heroId") REFERENCES "heroes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "changes" ADD CONSTRAINT "changes_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_patchId_fkey" FOREIGN KEY ("patchId") REFERENCES "patches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
