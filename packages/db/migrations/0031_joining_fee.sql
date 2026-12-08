ALTER TABLE "access_plan" DROP CONSTRAINT "access_plan_kind_shape";--> statement-breakpoint
ALTER TABLE "access_plan" ADD COLUMN "joining_fee_minor" integer;--> statement-breakpoint
ALTER TABLE "membership_purchase" ADD COLUMN "joining_fee_minor" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "membership_purchase" ADD COLUMN "joining_fee_waived" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "access_plan" ADD CONSTRAINT "access_plan_joining_fee_sane" CHECK (joining_fee_minor is null or joining_fee_minor > 0);--> statement-breakpoint
ALTER TABLE "access_plan" ADD CONSTRAINT "access_plan_kind_shape" CHECK ((kind = 'period' and pack_classes is null and pack_weeks is null) or (kind = 'pack' and pack_classes between 1 and 999 and pack_weeks between 1 and 52 and discount_from_months is null and min_periods = 1 and classes_per_period is null and joining_fee_minor is null));--> statement-breakpoint
ALTER TABLE "membership_purchase" ADD CONSTRAINT "membership_purchase_joining_fee_sane" CHECK (joining_fee_minor >= 0 and (not joining_fee_waived or joining_fee_minor = 0));