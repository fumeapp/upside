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

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F]/g;
// eslint-disable-next-line no-control-regex
const MULTILINE_CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
const ZERO_WIDTH_AND_BIDI_RE = /[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g;
const SCRIPT_STYLE_BLOCK_RE = /<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi;
const DANGEROUS_HTML_TAG_RE =
  /<\/?(?:script|style|iframe|object|embed|applet|form|input|button|textarea|select|svg|math|img|video|audio|source|link|meta|base|body|html|head|a|div|span|p|br|hr|table|tr|td|th|h[1-6])\b[^>]*>/gi;
const DANGEROUS_PROTOCOL_RE = /\b(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi;
const URL_IN_NAME_RE = /(?:https?:\/\/|\bwww\.)/i;
const VALID_NAME_CHARS_RE = /^[\p{L}\p{M}\s'.\-&,]+$/u;
const HAS_LETTER_RE = /\p{L}/u;
const SEQUENTIAL_FAKE_PHONES = new Set([
  "0123456789",
  "1234567890",
  "2345678901",
  "9876543210",
]);

export const sanitizeSingleLine = (val: string): string =>
  val
    .replace(CONTROL_CHARS_RE, " ")
    .replace(ZERO_WIDTH_AND_BIDI_RE, "")
    .replace(/\s+/g, " ")
    .trim();

export const stripDangerousHtml = (val: string): string =>
  val
    .replace(SCRIPT_STYLE_BLOCK_RE, " ")
    .replace(DANGEROUS_HTML_TAG_RE, " ")
    .replace(DANGEROUS_PROTOCOL_RE, "");

export const sanitizeMultiLine = (val: string): string =>
  stripDangerousHtml(
    val
      .replace(/\r\n?/g, "\n")
      .replace(MULTILINE_CONTROL_CHARS_RE, "")
      .replace(ZERO_WIDTH_AND_BIDI_RE, ""),
  )
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export const sanitizeUrlField = (val: string): string => {
  const cleaned = sanitizeSingleLine(val);
  if (/^(?:javascript|vbscript|data):/i.test(cleaned)) return "";
  return cleaned;
};

export const isValidName = (val: string): boolean => {
  const cleaned = sanitizeSingleLine(val);
  if (cleaned.length < 1 || cleaned.length > 80) return false;
  if (URL_IN_NAME_RE.test(cleaned)) return false;
  if (!HAS_LETTER_RE.test(cleaned)) return false;
  return VALID_NAME_CHARS_RE.test(cleaned);
};

const isValidNanp10 = (digits: string): boolean => {
  if (!/^\d{10}$/.test(digits)) return false;
  const area = digits.slice(0, 3);
  const exchange = digits.slice(3, 6);
  // NANP area code & exchange must start with 2-9 and cannot be N11 service codes (e.g. 911, 411)
  if (!/^[2-9]\d{2}$/.test(area) || /^[2-9]11$/.test(area)) return false;
  if (!/^[2-9]\d{2}$/.test(exchange) || /^[2-9]11$/.test(exchange)) return false;
  // Reject all-identical digits, all-zero subscriber, and obvious sequential fakes
  if (/^(\d)\1{9}$/.test(digits)) return false;
  if (digits.slice(3) === "0000000") return false;
  if (SEQUENTIAL_FAKE_PHONES.has(digits)) return false;
  return true;
};

export const isValidPhoneNumber = (val: string): boolean => {
  const trimmed = val.trim();
  if (!trimmed || !/^[0-9+().\-\s]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) {
    if (digits.startsWith("1")) {
      return digits.length === 11 && isValidNanp10(digits.slice(1));
    }
    return (
      digits.length >= 10 &&
      digits.length <= 15 &&
      !digits.startsWith("0") &&
      !/^(\d)\1+$/.test(digits)
    );
  }
  if (digits.length === 10) return isValidNanp10(digits);
  if (digits.length === 11 && digits.startsWith("1")) return isValidNanp10(digits.slice(1));
  return false;
};

export const normalizePhoneNumber = (val: string): string => {
  const cleaned = sanitizeSingleLine(val);
  if (!cleaned) return "";
  const digits = cleaned.replace(/\D/g, "");
  if (digits.length === 10 && !cleaned.startsWith("+")) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    const national = digits.slice(1);
    return `(${national.slice(0, 3)}) ${national.slice(3, 6)}-${national.slice(6)}`;
  }
  if (cleaned.startsWith("+") && digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }
  return cleaned;
};

export const isValidEmail = (val: string): boolean => {
  const cleaned = sanitizeSingleLine(val).toLowerCase();
  if (!cleaned || cleaned.length > 160 || cleaned.includes("..")) return false;
  if (!z.email().safeParse(cleaned).success) return false;
  const domain = cleaned.split("@")[1] ?? "";
  return /\.[a-z]{2,}$/i.test(domain);
};

export const normalizeEmail = (val: string): string => sanitizeSingleLine(val).toLowerCase();

export const isValidZipCode = (val: string): boolean => {
  const cleaned = sanitizeSingleLine(val);
  if (!/^\d{5}(-\d{4})?$/.test(cleaned)) return false;
  const zip5 = Number(cleaned.slice(0, 5));
  return zip5 >= 501 && zip5 <= 99950;
};

export const extractApiErrorMessage = (err: unknown, fallback: string): string => {
  const fetchErr = err as {
    data?: {
      data?: { issues?: { message?: string }[] };
      issues?: { message?: string }[];
      message?: string;
    };
    statusMessage?: string;
  };
  return (
    fetchErr?.data?.data?.issues?.[0]?.message ||
    fetchErr?.data?.issues?.[0]?.message ||
    fetchErr?.data?.message ||
    fetchErr?.statusMessage ||
    fallback
  );
};

const optionalPhoneSchema = z
  .string()
  .transform(sanitizeSingleLine)
  .refine((val) => val.length <= 30, {
    message: "Phone number is too long",
  })
  .refine((val) => val === "" || isValidPhoneNumber(val), {
    message: "Please enter a valid 10-digit phone number (with area code)",
  })
  .transform((val) => (val ? normalizePhoneNumber(val) : ""));

const optionalEmailSchema = z
  .string()
  .transform(normalizeEmail)
  .refine((val) => val.length <= 160, {
    message: "Email address is too long",
  })
  .refine((val) => val === "" || isValidEmail(val), {
    message: "Please enter a valid email address",
  });

const sanitizedSingleLineOptional = (maxLen: number) =>
  z
    .string()
    .transform((val) => sanitizeSingleLine(val).slice(0, maxLen))
    .optional()
    .default("");

const sanitizedUrlOptional = (maxLen: number) =>
  z
    .string()
    .transform((val) => sanitizeUrlField(val).slice(0, maxLen))
    .optional()
    .default("");

export const consultationSchema = z
  .object({
    firstName: z
      .string()
      .transform(sanitizeSingleLine)
      .refine((val) => val.length >= 1, { message: "Name is required" })
      .refine((val) => val.length <= 80, { message: "Name must be 80 characters or fewer" })
      .refine((val) => isValidName(val), {
        message: "Please enter a valid name using letters only",
      }),
    lastName: z
      .string()
      .transform(sanitizeSingleLine)
      .refine((val) => val.length <= 80, { message: "Last name must be 80 characters or fewer" })
      .refine((val) => val === "" || isValidName(val), {
        message: "Please enter a valid last name",
      })
      .optional()
      .default(""),
    phone: optionalPhoneSchema.optional().default(""),
    zipCode: z
      .string()
      .transform(sanitizeSingleLine)
      .refine((val) => isValidZipCode(val), {
        message: "Please enter a valid 5-digit US ZIP code",
      }),
    email: optionalEmailSchema.optional().default(""),
    contactMethod: z.enum(CONTACT_METHODS).optional().default("Phone Call"),
    productInterest: z.enum(LIFT_INTERESTS).optional().default("Not Sure Yet — Help Me Choose"),
    comments: z
      .string()
      .transform(sanitizeMultiLine)
      .refine((val) => val.length <= 2000, {
        message: "Comments must be 2,000 characters or fewer",
      })
      .optional()
      .default(""),
    veteranSpecial: z.boolean().optional().default(false),
    smsOptIn: z.boolean().optional().default(false),
    website: z.string().max(200).optional().default(""),
    source: z.enum(LEAD_SOURCES).optional(),
    pageUrl: sanitizedUrlOptional(500),
    referrer: sanitizedUrlOptional(500),
    utmSource: sanitizedSingleLineOptional(120),
    utmMedium: sanitizedSingleLineOptional(120),
    utmCampaign: sanitizedSingleLineOptional(200),
    utmTerm: sanitizedSingleLineOptional(200),
    gclid: sanitizedSingleLineOptional(200),
  })
  .superRefine((data, ctx) => {
    if (data.contactMethod === "Email" && !data.email) {
      ctx.addIssue({
        code: "custom",
        path: ["email"],
        message: "Please enter your email address so Jeff can email you pricing & info",
      });
      return;
    }
    if (!data.phone && !data.email) {
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message: "Please enter a valid 10-digit phone number or email address",
      });
    }
  });

export type ConsultationInput = z.input<typeof consultationSchema>;
export type ConsultationPayload = z.output<typeof consultationSchema>;
