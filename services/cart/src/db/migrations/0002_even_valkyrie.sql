ALTER TABLE "cart" ADD COLUMN "new_id" uuid;--> statement-breakpoint
UPDATE "cart" SET "new_id" = gen_random_uuid();--> statement-breakpoint
ALTER TABLE "cart" DROP CONSTRAINT "cart_pkey";--> statement-breakpoint
ALTER TABLE "cart" DROP COLUMN "id";--> statement-breakpoint
ALTER TABLE "cart" RENAME COLUMN "new_id" TO "id";--> statement-breakpoint
ALTER TABLE "cart" ALTER COLUMN "id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "cart" ADD PRIMARY KEY ("id");--> statement-breakpoint
ALTER TABLE "cart" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();