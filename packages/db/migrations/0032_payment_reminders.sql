CREATE TABLE "payment_reminder" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"assignment_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"kind" text NOT NULL,
	"target_date" date NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_reminder_kind_known" CHECK (kind in ('expires_soon', 'expired'))
);
--> statement-breakpoint
ALTER TABLE "payment_reminder" ADD CONSTRAINT "payment_reminder_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_reminder" ADD CONSTRAINT "payment_reminder_assignment_same_org" FOREIGN KEY ("organization_id","assignment_id") REFERENCES "public"."access_assignment"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "payment_reminder_once" ON "payment_reminder" USING btree ("organization_id","assignment_id","period_start","kind","target_date");--> statement-breakpoint
CREATE INDEX "payment_reminder_by_assignment" ON "payment_reminder" USING btree ("assignment_id");--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "payment_reminder" TO matops_app;--> statement-breakpoint
ALTER TABLE "payment_reminder" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "payment_reminder_isolation" ON "payment_reminder" USING ("organization_id" = current_setting('app.organization_id', true)) WITH CHECK ("organization_id" = current_setting('app.organization_id', true));