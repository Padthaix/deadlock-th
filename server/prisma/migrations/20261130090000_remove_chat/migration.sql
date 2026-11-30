-- DropForeignKey
ALTER TABLE "messages" DROP CONSTRAINT "messages_patchId_fkey";

-- DropTable
DROP TABLE "messages";
