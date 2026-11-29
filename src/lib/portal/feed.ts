/**
 * Turns the audit log into a short "what happened" feed for the admin home. Only events a person at WAJIBU
 * would care about are shown (the full log, with everything else, is under Admin → Activity).
 */
const EVENTS: Record<string, string> = {
  "login.ok": "signed in",
  "charity.publish": "had a charity profile published",
  "org.create": "added an organisation",
  "org.delete": "deleted an organisation",
  "connection.request": "asked to be connected with a charity",
  "connection.update": "updated a connection request",
  "change.request": "asked for a change to their profile",
  "deletion.request": "asked to delete their account",
  "charity.import": "imported charities",
};

/** Friendly wording for an audit action, or null when it is not worth showing on the home page. */
export function describeEvent(action: string): string | null {
  return Object.hasOwn(EVENTS, action) ? EVENTS[action] : null;
}

/** The audit actions the feed covers, for the database query. */
export const FEED_ACTIONS = Object.keys(EVENTS);
