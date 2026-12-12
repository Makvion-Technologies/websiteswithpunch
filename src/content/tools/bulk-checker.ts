import type { ArticleSection, Faq } from "@/components/seo/types";

export const bulkChecker = {
  path: "/tools/bulk-ssl-domain-checker",
  title: "Bulk SSL & Domain Expiry Checker – 20 Sites, Free",
  description:
    "Check SSL certificate and domain expiry for up to 20 sites at once. See days left, issuer and registrar, sort by the soonest renewal and export a CSV.",
  tagline: "Paste up to 20 domains and see every SSL and domain renewal date in one table.",
  h1: "Bulk SSL & domain expiry checker",
  intro:
    "Paste a list of domains to see, for each one, how many days are left on its SSL certificate and on its domain registration, who issued the certificate and which registrar holds the domain. Sort by the soonest expiry to see what to renew first, then download the table as a CSV. Free, no signup.",
  sections: [
    {
      h: "How the bulk check works",
      p: [
        "Each domain in your list gets two lookups. The first opens a TLS connection on port 443, the same handshake a browser makes, and reads the certificate the server presents: its expiry date, the authority that issued it and whether a browser would trust it. The second asks the domain's registry for its registration record over RDAP, the structured successor to WHOIS, and reads the expiration date and the registrar of record.",
        "Rows fill in as each domain finishes, a few at a time, so a list of 20 usually takes well under a minute. Full URLs are fine: we keep the hostname, drop duplicates and check www and the bare domain separately if you list both, because they can serve different certificates. For one domain in more depth, use the [SSL checker](/tools/ssl-checker) or the [domain expiry checker](/tools/domain-expiry-checker).",
      ],
    },
    {
      h: "Why agencies and freelancers check expiry in bulk",
      p: [
        "If you look after sites for clients, renewals are spread across hosts, CDNs and registrars you don't control, and every client has a different setup. A certificate that auto-renews on one host may need a manual step on another, and the domain may sit in an account the client opened years ago. Checking sites one at a time is slow enough that it rarely happens, which is how an expired certificate or a lapsed domain gets found by a visitor instead of by you.",
        "A single table sorted by days left turns that into a two-minute job. You see at a glance which certificates are inside their last 30 days, which domains renew next month, and which registries don't publish a date at all, so you know where to log in and check by hand. Export the CSV and you have a renewal list to share with the client or drop into your own tracker. If you run an agency or freelance, see how ongoing monitoring works [for web agencies](/for-agencies) and [for freelance developers](/for-freelancers), including [WordPress](/wordpress-monitoring) and [Shopify](/shopify-monitoring) sites.",
      ],
    },
    {
      h: "Reading the table",
      list: [
        "SSL certificate: days left until the certificate's expiry date, the date itself and the issuing authority. A red note means browsers won't trust it, for example because it doesn't cover the hostname or the intermediate certificate is missing.",
        "Domain registration: days left until the registry's expiration date, plus the registrar where you renew it. A dash means the registry didn't publish a date we could read, which is common for some country-code domains.",
        "Colour: each date is coloured on a smooth green-to-red scale by the share of time left, measured against the certificate's own lifetime or a one-year registration term. Anything at 30 days or fewer is at least orange, and 7 days or fewer is always red.",
        "Status: the more urgent of the two dates. Renew soon means 30 days or fewer, Renew now means 7 or fewer, and SSL not trusted means visitors already see a warning.",
      ],
    },
    {
      h: "What to do with the results",
      steps: [
        "Sort by soonest expiry and start at the top. Anything red needs attention today.",
        "For certificates, confirm auto-renewal is working on that host, or renew by hand. After renewing, run the list again to check the new certificate is being served.",
        "For domains, log in to the registrar shown, turn on auto-renew and make sure the card on file is still valid.",
        "For rows with no date, check the registrar's dashboard directly. Some registries keep expiry dates private.",
        "Download the CSV so you have a record, or [monitor the whole list](/domain-expiry-monitoring) so you never have to run it by hand again.",
      ],
    },
    {
      h: "From a one-off check to monitoring",
      p: [
        "A bulk check tells you where things stand today. Renewals keep coming, though, and certificates now last 90 days or less on many hosts. Websites With Punch reads the certificate and domain dates of every site you add once a day, shows them on one [expiry calendar](/expiry-calendar), and emails you 30, 7 and 1 day before each one expires, next to [SSL certificate monitoring](/ssl-certificate-monitoring) and uptime checks. Starter covers 10 sites with a 30-day free trial, and Pro covers 30.",
      ],
    },
  ] satisfies ArticleSection[],
  faqs: [
    {
      q: "How many domains can I check at once?",
      a: "Up to 20 per run. Each visitor can check up to 40 domains a minute and 200 a day with the bulk checker, and results are cached for about 10 minutes, so running the same list again is quick.",
    },
    {
      q: "Can I paste full URLs or a spreadsheet column?",
      a: "Yes. Paste one domain per line, or separate them with commas, spaces or semicolons. We strip https://, paths, ports and trailing dots, keep the hostname and drop duplicates. Anything that isn't a public domain, such as an IP address or localhost, is flagged so you can fix it.",
    },
    {
      q: "Why are www and the bare domain listed separately?",
      a: "They are different hostnames and can be served by different certificates, so each one gets its own SSL check. They share one domain registration, so the domain expiry is the same for both.",
    },
    {
      q: "Why doesn't a domain show an expiry date?",
      a: "Some country-code registries don't publish expiry dates publicly, or don't run RDAP. In that case the domain column shows a dash and the SSL result is still shown. Your registrar's dashboard always has the real renewal date.",
    },
    {
      q: "Is the bulk checker free?",
      a: "Yes, with no account and no limit on how often you come back, within the per-minute and per-day limits above. Your list isn't saved to an account. Downloading the results as a CSV is included on a plan (including the original Free plan and during a trial).",
    },
    {
      q: "Can I get reminders before these expire?",
      a: "Yes. Add the sites to Websites With Punch and we check SSL and domain expiry once a day and email you 30, 7 and 1 day before each renewal. Starter covers 10 sites with a 30-day free trial, Pro covers 30 and Business 100.",
    },
  ] satisfies Faq[],
  cta: "Add your whole list and we check every SSL certificate and domain once a day, sorted by days left on one dashboard, and email you 30, 7 and 1 day before each renewal. Starter covers 10 sites for $5/month with a 30-day free trial; Pro covers 30.",
};
