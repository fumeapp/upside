import { z } from "zod";
import { LEAD_STATUSES, sanitizeMultiLine } from "~~/shared/schemas/consultation";
import { requireLeadsAdmin } from "../../utils/leadsAuth";
import { getLeadsDb, updateLeadRecord } from "../../utils/leadsDb";

const patchLeadSchema = z
  .object({
    status: z.enum(LEAD_STATUSES).optional(),
    internalNotes: z
      .string()
      .transform(sanitizeMultiLine)
      .refine((val) => val.length <= 4000, {
        message: "Internal notes must be 4,000 characters or fewer",
      })
      .optional(),
  })
  .refine((data) => data.status !== undefined || data.internalNotes !== undefined, {
    message: "Provide status or internalNotes to update",
  });

export default defineEventHandler(async (event) => {
  requireLeadsAdmin(event);

  const db = getLeadsDb(event);
  if (!db) {
    throw createError({
      statusCode: 503,
      statusMessage: "Leads database binding (DB) is not configured",
    });
  }

  const rawId = getRouterParam(event, "id");
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid lead ID",
    });
  }

  const body = await readBody(event);
  const parsed = patchLeadSchema.safeParse(body);
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: "Invalid update payload",
      data: { issues: parsed.error.issues },
    });
  }

  const updated = await updateLeadRecord(db, id, {
    status: parsed.data.status,
    internalNotes: parsed.data.internalNotes,
  });

  if (!updated) {
    throw createError({
      statusCode: 404,
      statusMessage: "Lead not found",
    });
  }

  return {
    ok: true,
    lead: updated,
  };
});
