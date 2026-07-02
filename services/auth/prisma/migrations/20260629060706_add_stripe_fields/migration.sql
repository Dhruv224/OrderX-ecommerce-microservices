-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isStripeAccountVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "stripeAccountId" TEXT;
