ALTER TABLE "access_assignment" DROP CONSTRAINT "access_assignment_period_weeks";--> statement-breakpoint
ALTER TABLE "access_plan" ADD COLUMN "kind" text DEFAULT 'period' NOT NULL;--> statement-breakpoint
ALTER TABLE "access_plan" ADD COLUMN "pack_classes" smallint;--> statement-breakpoint
ALTER TABLE "access_plan" ADD COLUMN "pack_weeks" smallint;--> statement-breakpoint
ALTER TABLE "access_assignment" ADD CONSTRAINT "access_assignment_period_weeks" CHECK (period_weeks is null or (period_weeks >= 1 and period_weeks <= 52));--> statement-breakpoint
ALTER TABLE "access_plan" ADD CONSTRAINT "access_plan_kind_shape" CHECK ((kind = 'period' and pack_classes is null and pack_weeks is null) or (kind = 'pack' and pack_classes between 1 and 999 and pack_weeks between 1 and 52 and discount_from_months is null and min_periods = 1 and classes_per_period is null));