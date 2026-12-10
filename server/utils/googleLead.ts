import type { H3Event } from "h3";
import { z } from "zod";
import { sanitizeSingleLine } from "../../shared/schemas/consultation";
import {
  dispatchEmailToRecipients,
  escapeHtml,
  type SendEmailBinding,
} from "./email";

export const googleLeadColumnSchema = z.object({
  column_name: z.string().optional().default(""),
  string_value: z.string().optional().default(""),
  column_id: z.string().optional().default(""),
});

export const googleLeadSchema = z.object({
  lead_id: z.string().min(1),
  api_version: z.string().optional().default("1.0"),
  form_id: z.union([z.number(), z.string()]).optional(),
  campaign_id: z.union([z.number(), z.string()]).optional(),
  adgroup_id: z.union([z.number(), z.string()]).optional(),
  creative_id: z.union([z.number(), z.string()]).optional(),
  gcl_id: z.string().optional().default(""),
  google_key: z.string().min(1),
  is_test: z.boolean().optional().default(false),
  user_column_data: z.array(googleLeadColumnSchema).default([]),
});

export type GoogleLeadPayload = z.output<typeof googleLeadSchema>;

export const verifyGoogleKey = (provided: string, expected: string): boolean => {
  if (!expected || provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
};

export interface ParsedGoogleLead {
  fullName: string;
  phone: string;
  email: string;
  zipCode: string;
  city: string;
  extras: { label: string; value: string }[];
}

export const extractGoogleLeadFields = (payload: GoogleLeadPayload): ParsedGoogleLead => {
  const byId = new Map<string, string>();
  const extras: { label: string; value: string }[] = [];
  const knownIds = new Set([
    "FULL_NAME",
    "FIRST_NAME",
    "LAST_NAME",
    "PHONE_NUMBER",
    "EMAIL",
    "POSTAL_CODE",
    "CITY",
  ]);

  for (const col of payload.user_column_data) {
    const id = sanitizeSingleLine(col.column_id).toUpperCase();
    const val = sanitizeSingleLine(col.string_value);
    if (!val) continue;
    if (knownIds.has(id)) {
      byId.set(id, val);
    } else {
      extras.push({ label: sanitizeSingleLine(col.column_name) || id || "Detail", value: val });
    }
  }

  const fullName =
    byId.get("FULL_NAME") ||
    [byId.get("FIRST_NAME"), byId.get("LAST_NAME")].filter(Boolean).join(" ") ||
    "Google Search Lead";

  return {
    fullName,
    phone: byId.get("PHONE_NUMBER") || "",
    email: byId.get("EMAIL") || "",
    zipCode: byId.get("POSTAL_CODE") || "",
    city: byId.get("CITY") || "",
    extras,
  };
};

export const buildGoogleLeadEmail = (payload: GoogleLeadPayload) => {
  const lead = extractGoogleLeadFields(payload);
  const testPrefix = payload.is_test ? "[TEST] " : "";
  const zipPart = lead.zipCode ? ` (${lead.zipCode})` : "";
  const subject = `${testPrefix}New Google Ads 1-Tap Lead: ${lead.fullName}${zipPart}`;
  const phoneDigits = lead.phone.replace(/[^\d+]/g, "");

  const testBannerHtml = payload.is_test
    ? `<div style="margin-bottom: 16px; padding: 12px 14px; background: #fff8e1; border: 1px solid #f0d58c; border-radius: 8px; font-size: 13px; color: #6c4f00;">
        <strong>Webhook Test Ping:</strong> This is an automated test sent from Google Ads verifying that 1-tap Search leads will arrive here instantly—no action needed.
      </div>`
    : "";

  const phoneCellHtml = lead.phone
    ? `<a href="tel:${escapeHtml(phoneDigits)}" style="color: #4c6620; font-weight: 600; text-decoration: none;">${escapeHtml(lead.phone)}</a>`
    : `<span style="color: #6d7a85; font-style: italic;">Not provided</span>`;

  const emailCellHtml = lead.email
    ? `<a href="mailto:${escapeHtml(lead.email)}" style="color: #4c6620; font-weight: 600; text-decoration: none;">${escapeHtml(lead.email)}</a>`
    : `<span style="color: #6d7a85; font-style: italic;">Not provided</span>`;

  const extraRowsHtml = lead.extras
    .map(
      (item) => `
        <tr>
          <td style="padding: 8px 0; color: #5a6670; border-bottom: 1px solid #eceff1;">${escapeHtml(item.label)}</td>
          <td style="padding: 8px 0; color: #181d22; border-bottom: 1px solid #eceff1;">${escapeHtml(item.value)}</td>
        </tr>`,
    )
    .join("");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #d7dde1; border-radius: 12px; overflow: hidden;">
      <div style="background: #49535c; color: #ffffff; padding: 20px 24px;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; color: #b8d883; font-weight: 700;">
          Upside Home Lifts · Google Ads 1-Tap Lead Form
        </p>
        <h1 style="margin: 6px 0 0; font-size: 20px; font-weight: 700;">
          ${escapeHtml(testPrefix)}New Search Lead from ${escapeHtml(lead.fullName)}
        </h1>
      </div>

      <div style="padding: 24px;">
        ${testBannerHtml}
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding: 8px 0; color: #5a6670; width: 170px; border-bottom: 1px solid #eceff1;">Name</td>
            <td style="padding: 8px 0; color: #181d22; font-weight: 600; border-bottom: 1px solid #eceff1;">${escapeHtml(lead.fullName)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #5a6670; border-bottom: 1px solid #eceff1;">Phone</td>
            <td style="padding: 8px 0; border-bottom: 1px solid #eceff1;">${phoneCellHtml}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #5a6670; border-bottom: 1px solid #eceff1;">Email</td>
            <td style="padding: 8px 0; border-bottom: 1px solid #eceff1;">${emailCellHtml}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #5a6670; border-bottom: 1px solid #eceff1;">ZIP Code</td>
            <td style="padding: 8px 0; color: #181d22; font-weight: 600; border-bottom: 1px solid #eceff1;">${escapeHtml(lead.zipCode || "(not provided)")}</td>
          </tr>
          ${
            lead.city
              ? `<tr>
            <td style="padding: 8px 0; color: #5a6670; border-bottom: 1px solid #eceff1;">City</td>
            <td style="padding: 8px 0; color: #181d22; border-bottom: 1px solid #eceff1;">${escapeHtml(lead.city)}</td>
          </tr>`
              : ""
          }
          ${extraRowsHtml}
          <tr>
            <td style="padding: 8px 0; color: #5a6670;">Google Lead ID</td>
            <td style="padding: 8px 0; color: #5a6670; font-family: monospace; font-size: 12px;">${escapeHtml(payload.lead_id)}</td>
          </tr>
        </table>
      </div>

      <div style="background: #f6f7f8; padding: 14px 24px; font-size: 12px; color: #5a6670; border-top: 1px solid #eceff1;">
        Captured directly from your Google Search ad ("Get Free Stiltz Pricing") via upsidelifts.com.
      </div>
    </div>
  `.trim();

  const text = [
    `${testPrefix}New Google Ads 1-Tap Lead — Upside Home Lifts`,
    ...(payload.is_test
      ? ["[Automated webhook test ping from Google Ads — no action needed.]", ""]
      : []),
    `Name: ${lead.fullName}`,
    `Phone: ${lead.phone || "(not provided)"}`,
    `Email: ${lead.email || "(not provided)"}`,
    `ZIP Code: ${lead.zipCode || "(not provided)"}`,
    ...(lead.city ? [`City: ${lead.city}`] : []),
    ...lead.extras.map((e) => `${e.label}: ${e.value}`),
    `Lead ID: ${payload.lead_id}`,
  ].join("\n");

  return { subject, html, text, replyTo: lead.email || undefined };
};

export const sendGoogleLeadEmail = async (
  event: H3Event,
  payload: GoogleLeadPayload,
  config: { from: string; to: string },
): Promise<{ delivered: boolean; sentTo: string[]; errors: string[] }> => {
  const { cloudflare } = event.context as {
    cloudflare?: {
      env?: {
        SEND_EMAIL?: SendEmailBinding;
      };
    };
  };

  const { subject, html, text, replyTo } = buildGoogleLeadEmail(payload);

  return await dispatchEmailToRecipients(cloudflare?.env?.SEND_EMAIL, {
    from: config.from,
    to: config.to,
    ...(replyTo ? { replyTo } : {}),
    subject,
    html,
    text,
  });
};
