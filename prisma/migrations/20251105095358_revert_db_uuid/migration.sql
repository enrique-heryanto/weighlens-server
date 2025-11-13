/*
  Warnings:

  - The primary key for the `Reading` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- AlterTable
ALTER TABLE "public"."Reading" DROP CONSTRAINT "Reading_pkey",
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "Reading_pkey" PRIMARY KEY ("id");
