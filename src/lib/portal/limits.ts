/**
 * Limits on the public "Request access" form, which anyone on the internet can submit.
 * - per email address: stops one person repeating a request
 * - site-wide: stops a script rotating through many addresses to flood the WAJIBU inbox
 * Both are counted from the AccessRequest table, so they work across serverless instances.
 */
export const ACCESS_REQUESTS_PER_EMAIL_PER_DAY = 3;
export const ACCESS_REQUESTS_PER_HOUR_SITEWIDE = 20;

export const DAY_MS = 24 * 3600 * 1000;
export const HOUR_MS = 3600 * 1000;

export function accessRequestBlocked(sameEmailLastDay: number, allRequestsLastHour: number): boolean {
  return sameEmailLastDay >= ACCESS_REQUESTS_PER_EMAIL_PER_DAY || allRequestsLastHour >= ACCESS_REQUESTS_PER_HOUR_SITEWIDE;
}
