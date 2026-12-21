If you look after thirty client websites, the monitoring bill is rarely the first problem. The first problem is that thirty sites means thirty certificates, thirty domain renewals scattered across a dozen registrar accounts, and thirty places where a plugin update can break something overnight. The bill becomes the second problem when you pick a tool whose price grows with every person you add, or with every extra monitor each client site needs.

This guide covers how agencies and freelancers can watch 30 or more client sites for uptime, SSL expiry and domain expiry, what to look for in pricing so it doesn't punish a growing portfolio, and a workflow that takes an afternoon to set up.

> **Start with a free audit:** paste up to 20 client domains at a time into the free [bulk SSL & domain checker](/tools/bulk-ssl-domain-checker). It needs no account and shows the SSL and domain expiry date for every domain, soonest first.

## What you actually need to watch for each client

For every client site, three things can fail quietly:

| Risk | What goes wrong | How you find out without monitoring |
| --- | --- | --- |
| Uptime | A plugin update, a full disk or a host problem takes the site down | The client emails you |
| SSL certificate | Auto-renewal stops after a DNS or hosting change, and browsers show a full-page warning | The client, or a customer, sends a screenshot |
| Domain registration | The domain is on an old card or in an account nobody remembers | The site disappears, sometimes for days |

None of these needs a heavyweight observability platform. They need an external check, a warning well before expiry, and one place to look. Everything else (on-call rotas, phone escalation, browser scripting) matters for production services with a team on call, not for a portfolio of brochure sites and small shops.

## How per-seat and per-monitor pricing adds up

Monitoring tools usually charge in one of three ways, and each behaves differently as your portfolio grows:

- **Per seat or licence.** The price rises with every person who needs access or alerts. Handy for an engineering team, awkward for an agency where the account manager, the developer and the owner all want to see the same list.
- **Per monitor.** The price rises with the number of checks. Fine until a client site needs more than one, for example a storefront, a login page and an API.
- **Per site.** One site is one price unit, whatever the checks on it. This is the easiest to forecast when you know how many clients you have.

Before you commit, count three numbers: how many client sites you have today, how many you expect in twelve months, and how many people need to receive alerts. Then work out the monthly price at both site counts. If the answer jumps because of the seat count rather than the site count, the pricing isn't built for agencies.

## Websites With Punch pricing for 30 or more sites

Websites With Punch charges by the number of sites you monitor. There are no per-seat or per-user charges. The current plans, from the [pricing page](/pricing):

| Plan | Price | Sites |
| --- | --- | --- |
| Starter | $5/month | 10 |
| Pro | $12/month | 30 |
| Business | $24/month | 100 |
| Custom | Business plus $5/month for each extra block of 25 sites | 125 to 500 |

Starter starts with a 30-day free trial (a card is required, and if you cancel before the trial ends you pay nothing). Yearly billing is available too. For 30 client sites, Pro covers the whole list. At 31 you move to Business, and beyond 100 you add blocks of 25 sites.

Each site covers uptime, SSL certificate expiry and domain expiry together, so you don't buy a separate monitor for the certificate or the registration. See [website monitoring for agencies](/for-agencies) for the full feature list.

Two honest limits to know about. First, Websites With Punch is built around one account, so there's no team invitation or per-person login: the people who need to see results get a status page link or the forwarded weekly report. Second, it doesn't do phone calls, SMS, on-call rotas or ping and port monitors. If you need those, a dedicated incident platform is a better fit, and our [Better Stack comparison](/compare/better-stack-alternative) shows where.

## A workflow for 30+ client sites

### Step 1: Audit what you already have

Gather the client domains (the ones you host and the ones clients own) and run them through the [bulk SSL & domain checker](/tools/bulk-ssl-domain-checker) in groups of 20. Sort by soonest expiry. Anything inside 30 days goes on today's to-do list. This is also the best way to onboard a new client: you see their risks before you take over the account.

### Step 2: Add every site once

Add each client URL to your plan. You don't need a hosting or registrar login: uptime and SSL are checked from the outside, and domain expiry is read from public registry data. The first check runs straight away and shows the status, response time, SSL days left and domain days left. {{checks}}

### Step 3: Route alerts where you already work

Email alerts are on by default. Add Slack, Discord, Telegram or a webhook channel so alerts land where your team already looks. Plans include 5 channels on Starter, 10 on Pro and 25 on Business. You get an email when a site goes down, another when it recovers, and certificate and domain warnings 30, 7 and 1 days before they expire.

### Step 4: Give clients something to look at

Publish a [status page](/status-pages) per client where the plan allows it: 1 on Starter, 5 on Pro, 20 on Business, up to 50 sites each. Pages live at websiteswithpunch.com/status/your-name, and custom domains aren't supported yet. Alerts and weekly reports are sent to you, not to your clients, so you decide what to share.

### Step 5: Turn on the weekly report and the expiry calendar

Turn on the [weekly report](/weekly-reports) to get a once-a-week summary of uptime, incidents, response time and renewals due in the next 30 days. Forward it to a client as a record of what you watched. Add the [expiry calendar](/expiry-calendar) feed to your team calendar so renewals show up next to everything else.

## Which sites this works well for

The setup is the same whatever the stack. For [WordPress sites](/wordpress-monitoring), the external check catches the critical-error page after a plugin or theme update, and nothing needs installing on the site. For [Shopify stores](/shopify-monitoring), you monitor the custom domain shoppers use, which is where the expiry and DNS risks sit. If you work alone, [freelancer monitoring](/for-freelancers) covers the same ground with a smaller plan.

## A quick checklist before you choose

- Count client sites now and in a year, and price both.
- Ask whether the price changes when you add a colleague.
- Check that SSL and domain expiry are included, not extra monitors.
- Confirm where alerts go and whether clients receive anything automatically.
- Look at what the tool can't do, and decide whether you'll miss it.

Ready to try it on your own list? Start with the free [bulk checker](/tools/bulk-ssl-domain-checker), then add the sites to a plan from the [pricing page](/pricing).
