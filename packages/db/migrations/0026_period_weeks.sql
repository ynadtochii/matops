ALTER TABLE "access_assignment" ADD COLUMN "period_weeks" smallint;--> statement-breakpoint
ALTER TABLE "membership_policy" ADD COLUMN "period_weeks" smallint;--> statement-breakpoint
ALTER TABLE "access_assignment" ADD CONSTRAINT "access_assignment_period_weeks" CHECK (period_weeks is null or (period_weeks >= 1 and period_weeks <= 8));--> statement-breakpoint
ALTER TABLE "membership_policy" ADD CONSTRAINT "membership_policy_period_weeks" CHECK (period_weeks is null or (period_weeks >= 1 and period_weeks <= 8));