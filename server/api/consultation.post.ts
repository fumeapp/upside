import { consultationSchema, type LeadSource } from "~~/shared/schemas/consultation";
import { sendConsultationEmail } from "../utils/email";
import { getLeadsDb, insertLead, updateLeadEmailStatus } from "../utils/leadsDb";

const inferLeadSource = (
  explicitSource: LeadSource | undefined,
  productInterest: string,
  comments: string,
): LeadSource => {
  if (explicitSource) return explicitSource;
  if (productInterest === "2026 Stiltz Spec & Pricing Guide") return "spec_guide";
  if (comments.startsWith("[30-Second Price Estimator]")) return "price_estimator";
  return "website_form";
};

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = consultationSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: "Validation failed",
      data: {
        issues: parsed.error.issues,
      },
    });
  }

  // Silently accept honeypot bot submissions without storing or sending email
  if (parsed.data.website.length > 0) {
    return {
      ok: true,
      stored: false,
      delivered: false,
    };
  }

  const data = parsed.data;
  const source = inferLeadSource(data.source, data.productInterest, data.comments);
  const db = getLeadsDb(event);
  let leadId: number | null = null;

  if (db) {
    try {
      const inserted = await insertLead(db, {
        source,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email,
        zipCode: data.zipCode,
        contactMethod: data.contactMethod,
        productInterest: data.productInterest,
        veteranSpecial: data.veteranSpecial,
        smsOptIn: data.smsOptIn,
        comments: data.comments,
        pageUrl: data.pageUrl,
        referrer: data.referrer,
        utmSource: data.utmSource,
        utmMedium: data.utmMedium,
        utmCampaign: data.utmCampaign,
        utmTerm: data.utmTerm,
        gclid: data.gclid,
      });
      leadId = inserted.id;
    } catch (err) {
      console.error("[upside] Failed to store consultation lead in D1:", err);
    }
  }

  const config = useRuntimeConfig(event);
  const mailResult = await sendConsultationEmail(event, data, {
    from: config.mail.from,
    to: config.mail.to,
  });

  if (db && leadId !== null) {
    try {
      await updateLeadEmailStatus(
        db,
        leadId,
        mailResult.delivered,
        mailResult.errors.join("; "),
      );
    } catch (err) {
      console.error("[upside] Failed to update lead email status in D1:", err);
    }
  }

  return {
    ok: true,
    leadId,
    stored: leadId !== null,
    delivered: mailResult.delivered,
  };
});
