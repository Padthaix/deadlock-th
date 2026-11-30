-- CreateEnum
CREATE TYPE "SuggestionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "suggestions" (
    "id" SERIAL NOT NULL,
    "textTh" TEXT NOT NULL,
    "authorName" VARCHAR(40) NOT NULL,
    "note" VARCHAR(300),
    "status" "SuggestionStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "changeId" INTEGER NOT NULL,

    CONSTRAINT "suggestions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "suggestions_status_createdAt_idx" ON "suggestions"("status", "createdAt");

-- CreateIndex
CREATE INDEX "suggestions_changeId_idx" ON "suggestions"("changeId");

-- AddForeignKey
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_changeId_fkey" FOREIGN KEY ("changeId") REFERENCES "changes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
