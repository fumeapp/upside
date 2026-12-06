import {
  extractGoogleLeadFields,
  googleLeadSchema,
  sendGoogleLeadEmail,
  verifyGoogleKey,
} from "../utils/googleLead";
import { getLeadsDb, insertLead, updateLeadEmailStatus } from "../utils/leadsDb";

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

  const fields = extractGoogleLeadFields(parsed.data);
  const nameParts = fields.fullName.trim().split(/\s+/);
  const firstName = nameParts[0] || "Google Ads Lead";
  const lastName = nameParts.slice(1).join(" ");
  const extraComments = fields.extras.map((e) => `${e.label}: ${e.value}`).join("\n");

  const db = getLeadsDb(event);
  let storedId: number | null = null;

  if (db) {
    try {
      const inserted = await insertLead(db, {
        source: "google_lead_form",
        firstName,
        lastName,
        phone: fields.phone,
        email: fields.email,
        zipCode: fields.zipCode,
        city: fields.city,
        contactMethod: "Google Ads Lead Form",
        productInterest: "Stiltz Home Elevator (Google Search Lead Form)",
        comments: extraComments,
        utmSource: "google",
        utmMedium: "cpc",
        utmCampaign: parsed.data.campaign_id ? String(parsed.data.campaign_id) : "",
        gclid: parsed.data.gcl_id ?? "",
        externalId: parsed.data.lead_id,
        isTest: Boolean(parsed.data.is_test),
      });
      storedId = inserted.id;
    } catch (err) {
      console.error("[upside] Failed to store Google Ads lead in D1:", err);
    }
  }

  const mailResult = await sendGoogleLeadEmail(event, parsed.data, {
    from: config.mail.from,
    to: config.mail.to,
  });

  if (db && storedId !== null) {
    try {
      await updateLeadEmailStatus(
        db,
        storedId,
        mailResult.delivered,
        mailResult.errors.join("; "),
      );
    } catch (err) {
      console.error("[upside] Failed to update Google Ads lead email status in D1:", err);
    }
  }

  return {
    ok: true,
    leadId: parsed.data.lead_id,
    storedId,
    stored: storedId !== null,
    isTest: parsed.data.is_test,
    delivered: mailResult.delivered,
  };
});
