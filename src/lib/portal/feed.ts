/**
 * Turns the audit log into a short "what happened" feed for the admin home. Only events a person at WAJIBU
 * would care about are shown (the full log, with everything else, is under Admin → Activity).
 */
const EVENTS: Record<string, string> = {
  "login.ok": "signed in",
  "twostep.enabled": "turned on two-step sign-in",
  "twostep.disabled": "turned off two-step sign-in",
  "twostep.reset": "turned off two-step sign-in for a colleague",
  "twostep.recovery_used": "signed in with a recovery code",
  "charity.publish": "had a charity profile published",
  "org.create": "added an organisation",
  "org.delete": "deleted an organisation",
  "org.merge": "merged a duplicate charity into another",
  "connection.request": "asked to be connected with a charity",
  "connection.update": "updated a connection request",
  "change.request": "asked for a change to their profile",
  "deletion.request": "asked to delete their account",
  "charity.import": "imported charities",
  "announce.sent": "sent an announcement",
};

/** Friendly wording for an audit action, or null when it is not worth showing on the home page. */
export function describeEvent(action: string): string | null {
  return Object.hasOwn(EVENTS, action) ? EVENTS[action] : null;
}

/** The audit actions the feed covers, for the database query. */
export const FEED_ACTIONS = Object.keys(EVENTS);

/** Wording for the "Recent changes" list on an organisation's page (who did what, not the field-by-field detail). */
const CHANGES: Record<string, string> = {
  "org.update": "changed the organisation details or account status",
  "charity.update": "saved the charity profile",
  "charity.publish": "published the profile",
  "org.admin": "set or changed the administrator login",
  "org.merge": "merged a duplicate charity into this one",
  "company.update": "saved the company profile",
  "photo.add": "added a photo",
  "photo.caption": "edited a photo caption",
  "photo.move": "reordered photos",
  "change.request": "asked WAJIBU for a change",
};
export const describeChange = (action: string): string | null => (Object.hasOwn(CHANGES, action) ? CHANGES[action] : null);
export const CHANGE_ACTIONS = Object.keys(CHANGES);
