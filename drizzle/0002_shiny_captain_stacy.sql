-- 0001 was generated empty, so admin_notes never reached a migrated database.
-- IF NOT EXISTS keeps this safe for databases that were synced with db:push.
ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "admin_notes" text;--> statement-breakpoint
ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "order_amount" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "advance_amount" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "delivery_date" varchar(40);--> statement-breakpoint
ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "order_source" varchar(50) DEFAULT 'Website Form';--> statement-breakpoint
ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "measurements" text;--> statement-breakpoint
ALTER TABLE "gallery_images" ADD COLUMN IF NOT EXISTS "price" varchar(60);--> statement-breakpoint
ALTER TABLE "gallery_images" ADD COLUMN IF NOT EXISTS "tags" varchar(255);
