export const EMAIL = "Admin1@wajibu.uk";
export const PHONE = "+44 7369 252639";
export const PHONE_HREF = "tel:+447369252639";
export const MAIL_HREF = `https://mail.google.com/mail/?view=cm&to=${EMAIL}`;
export const ADDRESS = "66 Paul Street, London EC2A 4NA";
export const HOURS = "Monday to Friday, 9am to 6pm";

/** The website's pages and the sections inside each. The menu and the footer are both built from this list. */
export const PAGES: { href: string; label: string; sections: [label: string, id: string][] }[] = [
  { href: "/", label: "Home", sections: [["Engagements", "engagements"], ["Our approach", "approach"], ["Articles", "articles"], ["Client portal", "portal"]] },
  { href: "/about", label: "About", sections: [["Why we exist", "why"], ["What we stand for", "values"], ["Our people", "people"], ["What sets us apart", "different"]] },
  { href: "/services", label: "Services", sections: [["Diagnose", "diagnose"], ["Architect", "architect"], ["Evidence", "evidence"], ["Training and audits", "training"], ["Compare", "compare"], ["Sectors", "sectors"], ["Questions", "questions"]] },
  { href: "/impact", label: "Impact", sections: [["Engagements", "engagements"], ["Before and after", "results"], ["Since 2014", "history"], ["UN goals", "goals"]] },
  { href: "/insights", label: "Insights", sections: [["Articles", "articles"], ["Six topics", "topics"], ["Get updates", "notify"]] },
  { href: "/contact", label: "Contact", sections: [["Send a message", "enquiry"]] },
];
