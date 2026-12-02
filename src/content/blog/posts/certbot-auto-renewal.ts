import type { BlogPost } from "../types";
import body from "./certbot-auto-renewal.md";

export const post: BlogPost = {
  slug: "certbot-auto-renewal",
  title: "Certbot Renew & Auto-Renewal: Force Renew Guide",
  h1: "Certbot renew and auto-renewal: force renew, dry run and fixes",
  description:
    "How to run certbot renew, force renew a certificate, verify the systemd timer or cron job, and fix failed Let's Encrypt renewals with a dry run.",
  category: "ssl",
  query: "certbot renew / certbot force renew / certbot auto renew",
  published: "2026-11-11",
  updated: "2026-11-11",
  body,
  related: ["ssl-certificate-expired", "ssl-certificate-validity-47-days", "dns-propagation-explained"],
  faqs: [
    {
      q: "What does certbot renew do?",
      a: "It checks every certificate in /etc/letsencrypt/renewal/ and renews only the ones that are close to expiry. Run it with --dry-run to test the process without changing anything.",
    },
    {
      q: "How do I force renew a certificate with Certbot?",
      a: "Run sudo certbot renew --cert-name example.com --force-renewal. It ignores the due-date check, so use it sparingly: each forced renewal counts towards Let's Encrypt's rate limits.",
    },
    {
      q: "Does Certbot renew certificates automatically?",
      a: "Yes, if a systemd timer or cron job runs certbot renew. Most installs add a timer that runs twice a day; check with systemctl list-timers | grep -i certbot, or look for a certbot entry in /etc/cron*.",
    },
    {
      q: "How do I test Certbot renewal?",
      a: "Run sudo certbot renew --dry-run. It validates against Let's Encrypt's staging environment without replacing your live certificates.",
    },
    {
      q: "Why didn't my site pick up the renewed certificate?",
      a: "The web server needs a reload to read the new file. Add a deploy hook in /etc/letsencrypt/renewal-hooks/deploy/ that reloads it after each successful renewal.",
    },
    {
      q: "Does Certbot need port 80 open?",
      a: "For HTTP-01 validation, yes. Let's Encrypt connects on port 80, though it follows redirects to HTTPS. Wildcards use DNS-01 instead.",
    },
  ],
};
