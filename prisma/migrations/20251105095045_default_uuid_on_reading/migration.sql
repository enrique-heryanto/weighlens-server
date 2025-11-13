/*
  Warnings:

  - The primary key for the `Reading` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - Changed the type of `id` on the `Reading` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "public"."Reading" DROP CONSTRAINT "Reading_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
ADD CONSTRAINT "Reading_pkey" PRIMARY KEY ("id");
