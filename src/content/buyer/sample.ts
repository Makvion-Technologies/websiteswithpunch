import type { PreviewSite } from "@/components/marketing/preview-data";
import type { RenewalRow } from "@/components/buyer/panels";

/** Example data for the buyer-page panels (placeholder .example domains, not real sites). */
const at = (m: string) => "11 Dec 2026, " + m;

export const agencySites: PreviewSite[] = [
  { name: "Northwind Store", url: "https://shop.northwind.example", status: "down", lastCheck: at("9:40 am"), latencyMs: 1290, code: 503, sslDays: 54, domainDays: 18 },
  { name: "Harbor Dental", url: "https://harbordental.example", status: "up", lastCheck: at("9:41 am"), latencyMs: 188, code: 200, sslDays: 9, domainDays: 212 },
  { name: "Kite Studio", url: "https://kitestudio.example", status: "up", lastCheck: at("9:41 am"), latencyMs: 132, code: 200, sslDays: 71, domainDays: 340 },
];

export const freelancerSites: PreviewSite[] = [
  { name: "Bright Law", url: "https://brightlaw.example", status: "up", lastCheck: at("9:41 am"), latencyMs: 164, code: 200, sslDays: 26, domainDays: 95 },
  { name: "Pine Cafe", url: "https://pinecafe.example", status: "up", lastCheck: at("9:41 am"), latencyMs: 241, code: 200, sslDays: 88, domainDays: 5 },
  { name: "Atlas Fitness", url: "https://atlasfit.example", status: "up", lastCheck: at("9:40 am"), latencyMs: 118, code: 200, sslDays: 120, domainDays: 260 },
];

export const wordpressSites: PreviewSite[] = [
  { name: "Clinic blog", url: "https://blog.clinic.example", status: "down", lastCheck: at("9:40 am"), latencyMs: 2140, code: 500, sslDays: 63, domainDays: 190 },
  { name: "Bakery site", url: "https://rosebakery.example", status: "up", lastCheck: at("9:41 am"), latencyMs: 412, code: 200, sslDays: 6, domainDays: 77 },
  { name: "Course portal", url: "https://learn.example.org", status: "up", lastCheck: at("9:41 am"), latencyMs: 305, code: 200, sslDays: 49, domainDays: 233 },
];

export const shopifySites: PreviewSite[] = [
  { name: "Oak & Thread", url: "https://oakandthread.example", status: "up", lastCheck: at("9:41 am"), latencyMs: 176, code: 200, sslDays: 74, domainDays: 12 },
  { name: "Glow Labs", url: "https://glowlabs.example", status: "down", lastCheck: at("9:40 am"), latencyMs: null, code: null, sslDays: 81, domainDays: 290 },
  { name: "Trail Supply", url: "https://trailsupply.example", status: "up", lastCheck: at("9:41 am"), latencyMs: 158, code: 200, sslDays: 66, domainDays: 148 },
];

export const portfolioRows: RenewalRow[] = [
  { host: "harbordental.example", ssl: 9, domain: 212 },
  { host: "northwind.example", ssl: 54, domain: 18 },
  { host: "kitestudio.example", ssl: 71, domain: 340 },
  { host: "brightlaw.example", ssl: 26, domain: 95 },
  { host: "pinecafe.example", ssl: 88, domain: 5 },
];

export const storeRows: RenewalRow[] = [
  { host: "oakandthread.example", ssl: 74, domain: 12 },
  { host: "glowlabs.example", ssl: 81, domain: 290 },
  { host: "trailsupply.example", ssl: 66, domain: 148 },
  { host: "mintandco.example", ssl: 59, domain: 27 },
];

export const wpRows: RenewalRow[] = [
  { host: "rosebakery.example", ssl: 6, domain: 77 },
  { host: "clinic.example", ssl: 63, domain: 190 },
  { host: "learn.example.org", ssl: 49, domain: 233 },
  { host: "studio-nine.example", ssl: 22, domain: 41 },
];
