import { paymentRemindersCronResponse } from "@matops/api/payment-reminders";

import { env } from "~/env";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const appUrl =
    env.APP_URL ??
    (env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
      : env.VERCEL_URL
        ? `https://${env.VERCEL_URL}`
        : undefined);

  return paymentRemindersCronResponse(request, {
    secret: env.CRON_SECRET,
    appUrl,
  });
}
