ALTER TABLE "orders" ADD COLUMN "new_id" uuid;--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "new_id" uuid;--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "new_order_id" uuid;--> statement-breakpoint
UPDATE "orders" SET "new_id" = gen_random_uuid();--> statement-breakpoint
UPDATE "order_items" SET "new_id" = gen_random_uuid();--> statement-breakpoint
UPDATE "order_items" oi SET "new_order_id" = o.new_id FROM "orders" o WHERE oi.order_id = o.id;--> statement-breakpoint
ALTER TABLE "order_items" DROP CONSTRAINT "order_items_order_id_orders_id_fk";--> statement-breakpoint
ALTER TABLE "orders" DROP CONSTRAINT "orders_pkey";--> statement-breakpoint
ALTER TABLE "order_items" DROP CONSTRAINT "order_items_pkey";--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN "id";--> statement-breakpoint
ALTER TABLE "order_items" DROP COLUMN "id";--> statement-breakpoint
ALTER TABLE "order_items" DROP COLUMN "order_id";--> statement-breakpoint
ALTER TABLE "orders" RENAME COLUMN "new_id" TO "id";--> statement-breakpoint
ALTER TABLE "order_items" RENAME COLUMN "new_id" TO "id";--> statement-breakpoint
ALTER TABLE "order_items" RENAME COLUMN "new_order_id" TO "order_id";--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "order_items" ALTER COLUMN "id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "order_items" ALTER COLUMN "order_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD PRIMARY KEY ("id");--> statement-breakpoint
ALTER TABLE "order_items" ADD PRIMARY KEY ("id");--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "order_items" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;