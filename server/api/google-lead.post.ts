import {
  googleLeadSchema,
  sendGoogleLeadEmail,
  verifyGoogleKey,
} from "../utils/googleLead";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = googleLeadSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid Google Ads lead payload",
      data: {
        issues: parsed.error.issues,
      },
    });
  }

  const config = useRuntimeConfig(event);
  const cfEnv = (
    event.context as {
      cloudflare?: { env?: { NUXT_GOOGLE_ADS_LEAD_KEY?: string } };
    }
  ).cloudflare?.env;
  const expectedKey = config.googleAdsLeadKey || cfEnv?.NUXT_GOOGLE_ADS_LEAD_KEY || "";

  if (!verifyGoogleKey(parsed.data.google_key, expectedKey)) {
    throw createError({
      statusCode: 403,
      statusMessage: "Invalid webhook key",
    });
  }

  const { delivered } = await sendGoogleLeadEmail(event, parsed.data, {
    from: config.mail.from,
    to: config.mail.to,
  });

  return {
    ok: true,
    leadId: parsed.data.lead_id,
    isTest: parsed.data.is_test,
    delivered,
  };
});
