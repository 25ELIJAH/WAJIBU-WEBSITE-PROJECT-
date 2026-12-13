-- AlterTable
ALTER TABLE "User" ADD COLUMN     "totpEnabledAt" TIMESTAMP(3),
ADD COLUMN     "totpLastStep" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "totpRecovery" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "totpSecret" TEXT NOT NULL DEFAULT '';

