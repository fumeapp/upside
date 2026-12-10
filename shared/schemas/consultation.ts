import { z } from "zod";

export const CONTACT_METHODS = [
  "Phone Call",
  "Text Message",
  "Email",
  "Irvine Showroom Appointment",
] as const;

export const LIFT_INTERESTS = [
  "Stiltz Duo Alta (Compact 2-Person)",
  "Stiltz Trio Alta (Wheelchair Accessible)",
  "Not Sure Yet — Help Me Choose",
  "2026 Stiltz Spec & Pricing Guide",
] as const;

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "showroom",
  "quoted",
  "closed",
  "archived",
] as const;

export const LEAD_SOURCES = [
  "website_form",
  "price_estimator",
  "spec_guide",
  "google_lead_form",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];
export type LeadSource = (typeof LEAD_SOURCES)[number];
export type ContactMethod = (typeof CONTACT_METHODS)[number];
export type LiftInterest = (typeof LIFT_INTERESTS)[number];

export const isValidPhoneNumber = (val: string): boolean => {
  const trimmed = val.trim();
  if (!/^[0-9+().\-\s]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) {
    return digits.length >= 10 && digits.length <= 15;
  }
  return digits.length === 10 || (digits.length === 11 && digits.startsWith("1"));
};

const optionalPhoneSchema = z
  .string()
  .trim()
  .max(30)
  .refine((val) => val === "" || isValidPhoneNumber(val), {
    message: "Please enter a valid 10-digit phone number (with area code)",
  });

const optionalEmailSchema = z
  .string()
  .trim()
  .max(160)
  .refine((val) => val === "" || z.email().safeParse(val).success, {
    message: "Please enter a valid email address",
  });

export const consultationSchema = z
  .object({
    firstName: z.string().trim().min(1, "Name is required").max(80),
    lastName: z.string().trim().max(80).optional().default(""),
    phone: optionalPhoneSchema.optional().default(""),
    zipCode: z
      .string()
      .trim()
      .regex(/^\d{5}(-\d{4})?$/, "Please enter a valid 5-digit ZIP code"),
    email: optionalEmailSchema.optional().default(""),
    contactMethod: z.enum(CONTACT_METHODS).optional().default("Phone Call"),
    productInterest: z.enum(LIFT_INTERESTS).optional().default("Not Sure Yet — Help Me Choose"),
    comments: z.string().trim().max(2000).optional().default(""),
    veteranSpecial: z.boolean().optional().default(false),
    smsOptIn: z.boolean().optional().default(false),
    website: z.string().max(200).optional().default(""),
    source: z.enum(LEAD_SOURCES).optional(),
    pageUrl: z.string().trim().max(500).optional().default(""),
    referrer: z.string().trim().max(500).optional().default(""),
    utmSource: z.string().trim().max(120).optional().default(""),
    utmMedium: z.string().trim().max(120).optional().default(""),
    utmCampaign: z.string().trim().max(200).optional().default(""),
    utmTerm: z.string().trim().max(200).optional().default(""),
    gclid: z.string().trim().max(200).optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (!data.phone && !data.email) {
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message: "Please enter a phone number or email address",
      });
    }
  });

export type ConsultationInput = z.input<typeof consultationSchema>;
export type ConsultationPayload = z.output<typeof consultationSchema>;
