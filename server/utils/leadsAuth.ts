import type { H3Event } from "h3";
import { verifyGoogleKey } from "./googleLead";

export const LEADS_AUTH_COOKIE = "upside_leads_key";

export const getExpectedLeadsAdminKey = (event: H3Event): string => {
  const config = useRuntimeConfig(event);
  const cfEnv = (
    event.context as {
      cloudflare?: { env?: { NUXT_LEADS_ADMIN_KEY?: string } };
    }
  ).cloudflare?.env;
  return config.leadsAdminKey || cfEnv?.NUXT_LEADS_ADMIN_KEY || "";
};

export const extractProvidedLeadsKey = (event: H3Event): string => {
  const authHeader = getHeader(event, "authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }

  const headerKey = getHeader(event, "x-leads-key");
  if (headerKey) {
    return headerKey.trim();
  }

  const query = getQuery(event);
  if (typeof query.key === "string" && query.key.trim()) {
    return query.key.trim();
  }

  const cookieKey = getCookie(event, LEADS_AUTH_COOKIE);
  if (cookieKey) {
    return cookieKey.trim();
  }

  return "";
};

export const requireLeadsAdmin = (event: H3Event): void => {
  const expected = getExpectedLeadsAdminKey(event);
  const provided = extractProvidedLeadsKey(event);

  if (!verifyGoogleKey(provided, expected)) {
    throw createError({
      statusCode: 401,
      statusMessage: "Unauthorized — valid leads passcode required",
    });
  }
};
