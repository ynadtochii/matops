ALTER TABLE "access_plan" ADD COLUMN "on_sale_from" date;--> statement-breakpoint
ALTER TABLE "access_plan" ADD COLUMN "on_sale_until" date;--> statement-breakpoint
ALTER TABLE "access_plan" ADD COLUMN "members_keep_until" date;--> statement-breakpoint
ALTER TABLE "access_plan" ADD CONSTRAINT "access_plan_sale_dates" CHECK (on_sale_from is null or on_sale_until is null or on_sale_from <= on_sale_until);