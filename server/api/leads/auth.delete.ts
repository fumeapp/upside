import { LEADS_AUTH_COOKIE } from "../../utils/leadsAuth";

export default defineEventHandler((event) => {
  deleteCookie(event, LEADS_AUTH_COOKIE, { path: "/" });
  return { ok: true };
});
