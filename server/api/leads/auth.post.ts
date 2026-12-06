import { z } from "zod";
import { verifyGoogleKey } from "../../utils/googleLead";
import { getExpectedLeadsAdminKey, LEADS_AUTH_COOKIE } from "../../utils/leadsAuth";

const authBodySchema = z.object({
  key: z.string().trim().min(1, "Passcode is required").max(256),
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = authBodySchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Passcode is required",
    });
  }

  const expected = getExpectedLeadsAdminKey(event);
  if (!verifyGoogleKey(parsed.data.key, expected)) {
    throw createError({
      statusCode: 401,
      statusMessage: "Invalid passcode",
    });
  }

  const reqUrl = getRequestURL(event);
  setCookie(event, LEADS_AUTH_COOKIE, parsed.data.key, {
    httpOnly: true,
    sameSite: "lax",
    secure: reqUrl.protocol === "https:",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return { ok: true };
});
