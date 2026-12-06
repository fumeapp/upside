import type { H3Event } from "h3";
import type { LeadSource, LeadStatus } from "~~/shared/schemas/consultation";

export interface D1PreparedStatement {
  bind: (...values: unknown[]) => D1PreparedStatement;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
  all: <T = Record<string, unknown>>() => Promise<{ results: T[] }>;
  run: () => Promise<{ success: boolean; meta?: { last_row_id?: number; changes?: number } }>;
}

export interface D1DatabaseBinding {
  prepare: (query: string) => D1PreparedStatement;
}

export interface LeadRecord {
  id: number;
  created_at: string;
  updated_at: string;
  source: LeadSource;
  status: LeadStatus;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  zip_code: string;
  city: string;
  contact_method: string;
  product_interest: string;
  veteran_special: number;
  sms_opt_in: number;
  comments: string;
  internal_notes: string;
  page_url: string;
  referrer: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  gclid: string;
  external_id: string;
  is_test: number;
  email_delivered: number;
  email_error: string;
}

export interface NewLeadInput {
  source: LeadSource;
  firstName: string;
  lastName?: string;
  phone?: string;
  email?: string;
  zipCode?: string;
  city?: string;
  contactMethod?: string;
  productInterest?: string;
  veteranSpecial?: boolean;
  smsOptIn?: boolean;
  comments?: string;
  pageUrl?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  gclid?: string;
  externalId?: string;
  isTest?: boolean;
}

export const getLeadsDb = (event: H3Event): D1DatabaseBinding | null => {
  const { cloudflare } = event.context as {
    cloudflare?: {
      env?: {
        DB?: D1DatabaseBinding;
      };
    };
  };
  return cloudflare?.env?.DB ?? null;
};

export const insertLead = async (
  db: D1DatabaseBinding,
  input: NewLeadInput,
): Promise<{ id: number | null }> => {
  const result = await db
    .prepare(
      `INSERT INTO leads (
        source, status, first_name, last_name, phone, email, zip_code, city,
        contact_method, product_interest, veteran_special, sms_opt_in, comments,
        page_url, referrer, utm_source, utm_medium, utm_campaign, utm_term,
        gclid, external_id, is_test
      ) VALUES (?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      input.source,
      input.firstName,
      input.lastName ?? "",
      input.phone ?? "",
      input.email ?? "",
      input.zipCode ?? "",
      input.city ?? "",
      input.contactMethod ?? "",
      input.productInterest ?? "",
      input.veteranSpecial ? 1 : 0,
      input.smsOptIn ? 1 : 0,
      input.comments ?? "",
      input.pageUrl ?? "",
      input.referrer ?? "",
      input.utmSource ?? "",
      input.utmMedium ?? "",
      input.utmCampaign ?? "",
      input.utmTerm ?? "",
      input.gclid ?? "",
      input.externalId ?? "",
      input.isTest ? 1 : 0,
    )
    .run();

  return {
    id: result.meta?.last_row_id ?? null,
  };
};

export const updateLeadEmailStatus = async (
  db: D1DatabaseBinding,
  id: number,
  delivered: boolean,
  error = "",
): Promise<void> => {
  await db
    .prepare(
      `UPDATE leads
       SET email_delivered = ?,
           email_error = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`,
    )
    .bind(delivered ? 1 : 0, error.slice(0, 500), id)
    .run();
};

export interface ListLeadsOptions {
  status?: LeadStatus | "all";
  source?: LeadSource | "all";
  includeTests?: boolean;
  limit?: number;
}

export const listLeads = async (
  db: D1DatabaseBinding,
  options: ListLeadsOptions = {},
): Promise<LeadRecord[]> => {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (options.status && options.status !== "all") {
    conditions.push("status = ?");
    params.push(options.status);
  }
  if (options.source && options.source !== "all") {
    conditions.push("source = ?");
    params.push(options.source);
  }
  if (!options.includeTests) {
    conditions.push("is_test = 0");
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const limit = Math.min(Math.max(options.limit ?? 200, 1), 500);
  params.push(limit);

  const { results } = await db
    .prepare(
      `SELECT * FROM leads ${whereClause} ORDER BY created_at DESC, id DESC LIMIT ?`,
    )
    .bind(...params)
    .all<LeadRecord>();

  return results;
};

export const updateLeadRecord = async (
  db: D1DatabaseBinding,
  id: number,
  updates: { status?: LeadStatus; internalNotes?: string },
): Promise<LeadRecord | null> => {
  const sets: string[] = ["updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')"];
  const params: unknown[] = [];

  if (updates.status !== undefined) {
    sets.push("status = ?");
    params.push(updates.status);
  }
  if (updates.internalNotes !== undefined) {
    sets.push("internal_notes = ?");
    params.push(updates.internalNotes);
  }

  params.push(id);

  await db
    .prepare(`UPDATE leads SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...params)
    .run();

  return await db
    .prepare("SELECT * FROM leads WHERE id = ?")
    .bind(id)
    .first<LeadRecord>();
};

const escapeCsvCell = (value: unknown): string => {
  const raw = String(value ?? "");
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
};

export const leadsToCsv = (leads: LeadRecord[]): string => {
  const headers = [
    "ID",
    "Created (UTC)",
    "Status",
    "Source",
    "First Name",
    "Last Name",
    "Phone",
    "Email",
    "ZIP",
    "City",
    "Contact Method",
    "Model Interest",
    "Veteran Special",
    "Comments",
    "Internal Notes",
    "Page URL",
    "UTM Source",
    "UTM Medium",
    "UTM Campaign",
    "GCLID",
    "Email Delivered",
  ];

  const rows = leads.map((lead) =>
    [
      lead.id,
      lead.created_at,
      lead.status,
      lead.source,
      lead.first_name,
      lead.last_name,
      lead.phone,
      lead.email,
      lead.zip_code,
      lead.city,
      lead.contact_method,
      lead.product_interest,
      lead.veteran_special ? "Yes" : "No",
      lead.comments,
      lead.internal_notes,
      lead.page_url,
      lead.utm_source,
      lead.utm_medium,
      lead.utm_campaign,
      lead.gclid,
      lead.email_delivered ? "Yes" : "No",
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  return [headers.join(","), ...rows].join("\r\n");
};
