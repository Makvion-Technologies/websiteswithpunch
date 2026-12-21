An expired SSL certificate or a lapsed domain is the most embarrassing kind of client outage, because nothing is technically broken. The server is fine and the code is fine. Visitors still get a full-page security warning, or no site at all, and the first person to notice is usually the client. Both failures are slow, predictable and preventable.

This guide is a practical workflow for agencies and freelancers: audit every client in one go, set up automatic warnings, and review the weekly report so nothing slips between renewals.

> **Run the audit first:** open the free [bulk SSL & domain checker](/tools/bulk-ssl-domain-checker), paste your client domains (up to 20 per run) and sort by soonest expiry. It takes a couple of minutes and needs no account.

## Why client SSL and domain expiries slip through

The same few causes show up again and again:

- **Auto-renewal quietly broke.** A DNS change, a CDN switch or a moved host stops the certificate from validating, so it never renews. The site works until the day the old certificate runs out. [Let's Encrypt auto-renewal with Certbot](/blog/certbot-auto-renewal) covers the common failures.
- **The domain lives in someone else's account.** The client's old registrar login, an ex-employee's email or an expired card means renewal notices go nowhere. [What happens when a domain expires](/blog/what-happens-when-a-domain-expires) explains the timeline.
- **Nobody owns the list.** Renewals sit in registrar dashboards, hosting panels and calendar reminders that were set once and never revisited.
- **Certificate lifetimes are getting shorter.** Shorter lifetimes mean more renewals per year, so manual tracking gets harder, not easier. See [SSL certificate validity is dropping to 47 days](/blog/ssl-certificate-validity-47-days).

## The workflow at a glance

| Stage | What you do | Tool |
| --- | --- | --- |
| 1. Audit | Check every client domain's SSL and domain expiry in bulk | [Bulk SSL & domain checker](/tools/bulk-ssl-domain-checker) |
| 2. Fix | Renew or repair anything inside 30 days, and find out who owns each domain | Your registrar and host accounts |
| 3. Automate | Add every site so you get emails 30, 7 and 1 day before expiry | [SSL monitoring](/ssl-certificate-monitoring) and [domain expiry monitoring](/domain-expiry-monitoring) |
| 4. Review | Read the weekly report and the expiry calendar | [Weekly reports](/weekly-reports) and [expiry calendar](/expiry-calendar) |

## Step 1: Audit every client in one pass

Collect the domains for every client: the main domain, plus any other hostname that matters, such as a shop on a subdomain. Paste them into the [bulk SSL & domain checker](/tools/bulk-ssl-domain-checker), up to 20 per run, and choose **Soonest expiry** to sort.

The result shows two dates per domain: the SSL certificate's expiry and the domain registration's expiry. Treat them like this:

- **Red, 7 days or fewer:** fix today.
- **Amber, within 30 days:** schedule the renewal this week and confirm who has access.
- **Anything that fails to check:** open it on its own with the [SSL checker](/tools/ssl-checker) or [domain expiry checker](/tools/domain-expiry-checker) to see why. A failed check can mean a certificate problem or a domain that no longer resolves.

Make a note of who owns each domain and which registrar it's with. This is the unglamorous part, and it is where most "surprise" expiries come from.

## Step 2: Fix what the audit found

For certificates, renew them where they're issued and check that auto-renewal actually works afterwards, because an expired certificate often means renewal validation broke. [SSL certificate expired: how to fix it](/blog/ssl-certificate-expired) walks through the common hosts. For domains, renew at the registrar and, where you can, turn on registrar auto-renew and move the billing contact to an address that is actually read.

## Step 3: Turn on automatic alerts

An audit is a snapshot. Monitoring is what keeps the list fresh. Add each client site to Websites With Punch and it keeps checking uptime, SSL expiry and domain expiry, and emails you:

- 30, 7 and 1 day before a certificate expires or a domain lapses, and when one has already expired;
- when a site goes down, and again when it recovers.

{{checks}}

You don't need hosting or registrar logins. Uptime and SSL are checked from the outside, and domain expiry comes from public registry data. Add Slack, Discord, Telegram or a webhook channel (5 on Starter, 10 on Pro, 25 on Business) if you want alerts where your team already works. Alerts go to you, not to your clients.

Not sure which plan? Starter covers 10 sites, Pro 30 and Business 100, priced by sites and not by seats. See the [pricing page](/pricing), or read [how to monitor 30+ client websites without per-seat pricing](/blog/how-to-monitor-30-plus-client-websites-without-per-seat-pricing).

## Step 4: Review weekly, not when something breaks

Turn on the [weekly report](/weekly-reports). Once a week you get each site's uptime, incidents, response time and the SSL certificates and domains due in the next 30 days. It's off until you enable it, and you can preview the current week's email first. Forward it to a client when you want to show the work you're doing.

Add the [expiry calendar](/expiry-calendar) feed to your own calendar so renewals sit next to your other deadlines. For the clients you care most about, publish a [status page](/status-pages) so they can see for themselves that a site is being watched.

## A routine that fits a retainer

- **When you take on a client:** run their domains through the bulk checker before you touch anything.
- **Every week:** skim the weekly report for anything due in 30 days.
- **Every quarter:** re-run the bulk checker on the whole list to catch sites that were never added, and to confirm each domain has a named owner.
- **When a client moves host or DNS:** recheck the site and certificate straight after the switch.

If you manage client sites as an agency, [Websites With Punch for agencies](/for-agencies) shows the full setup, and [for freelancers](/for-freelancers) covers a smaller list. For stack-specific advice, see [WordPress monitoring](/wordpress-monitoring) and [Shopify monitoring](/shopify-monitoring).

## What monitoring can't do for you

Monitoring warns you; it doesn't renew anything. Someone still has to pay the registrar and fix the certificate. It also can't tell you who legally owns a domain. That's why the audit step records the owner. Websites With Punch also doesn't call or text you, so if a client needs phone escalation, add a tool built for that.
