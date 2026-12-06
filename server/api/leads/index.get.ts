import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  type LeadSource,
  type LeadStatus,
} from "~~/shared/schemas/consultation";
import { requireLeadsAdmin } from "../../utils/leadsAuth";
import { getLeadsDb, leadsToCsv, listLeads } from "../../utils/leadsDb";

export default defineEventHandler(async (event) => {
  requireLeadsAdmin(event);

  const db = getLeadsDb(event);
  if (!db) {
    throw createError({
      statusCode: 503,
      statusMessage: "Leads database binding (DB) is not configured",
    });
  }

  const query = getQuery(event);
  const rawStatus = typeof query.status === "string" ? query.status : "all";
  const rawSource = typeof query.source === "string" ? query.source : "all";
  const includeTests = query.includeTests === "1" || query.includeTests === "true";
  const format = typeof query.format === "string" ? query.format : "json";

  const status: LeadStatus | "all" = (LEAD_STATUSES as readonly string[]).includes(rawStatus)
    ? (rawStatus as LeadStatus)
    : "all";
  const source: LeadSource | "all" = (LEAD_SOURCES as readonly string[]).includes(rawSource)
    ? (rawSource as LeadSource)
    : "all";

  const leads = await listLeads(db, {
    status,
    source,
    includeTests,
    limit: 500,
  });

  if (format === "csv") {
    const today = new Date().toISOString().slice(0, 10);
    setResponseHeader(event, "content-type", "text/csv; charset=utf-8");
    setResponseHeader(
      event,
      "content-disposition",
      `attachment; filename="upside-leads-${today}.csv"`,
    );
    return leadsToCsv(leads);
  }

  const summary = {
    total: leads.length,
    newCount: leads.filter((l) => l.status === "new").length,
    paidAdsCount: leads.filter(
      (l) => Boolean(l.gclid) || l.source === "google_lead_form" || l.utm_medium === "cpc",
    ).length,
    activePipelineCount: leads.filter((l) =>
      ["contacted", "showroom", "quoted"].includes(l.status),
    ).length,
    closedCount: leads.filter((l) => l.status === "closed").length,
  };

  return {
    ok: true,
    summary,
    leads,
  };
});
