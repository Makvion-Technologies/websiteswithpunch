import type { ArticleSection, Faq } from "@/components/seo/types";
import { byCadence, UPTIME_EVERY } from "@/lib/monitor/config";
import { PERIOD_NOTE } from "@/lib/tools/sla";

export const slaCalculator = {
  path: "/tools/uptime-calculator",
  title: "Free Uptime Calculator: SLA Downtime for 99.9%",
  description:
    "Free uptime and SLA calculator: convert 99.9% or any target into allowed downtime per day, week, month and year. Instant, no signup needed.",
  tagline: "Turn 99.9%, or any SLA, into allowed downtime per day, month and year.",
  h1: "Uptime calculator: how much downtime is 99.9%?",
  intro:
    "Use this free uptime and SLA calculator to turn an availability target into minutes you can plan around. Enter 99.9%, or any other percentage, to see the downtime it allows per day, week, month, quarter and year. Or go the other way: enter downtime you already had and get the uptime percentage it works out to. It runs in your browser, with no signup.",
  sections: [
    {
      h: "What an SLA and an uptime percentage mean",
      p: [
        "An uptime percentage is the share of a period that a site or service was available. An SLA (service level agreement) is a contract that commits to a number like that, often 99.9% or 99.99% per calendar month. The number sounds almost perfect until you convert it into time: 99.9% still leaves 43 minutes 50 seconds of downtime in an average month, or 8 hours 45 minutes 58 seconds across a year.",
        "That budget is the maximum you can be down and still meet the target. Go over it, and the SLA is missed. Most agreements also have fine print: scheduled maintenance, problems on your side, and events outside the provider's control are often excluded, and a breach usually earns a service credit rather than covering what the outage cost you. For a fuller walkthrough of the definitions, read [99.9% uptime explained](/blog/uptime-percentage-explained).",
      ],
    },
    {
      h: "The nines, explained",
      p: [
        "People often describe availability by how many nines are in the percentage. Two nines is 99%, three nines is 99.9%, four nines is 99.99% and five nines is 99.999%. Each extra nine cuts the allowed downtime by a factor of ten, which is why the jump from 99.9% to 99.99% is much harder than it looks: you go from almost nine hours a year down to a little under 53 minutes.",
        "99% sounds close to 99.9%, but it allows more than three and a half days of downtime a year. For most business websites, 99.9% is a sensible target. Four nines usually needs automated failover, because a single slow deploy or host restart can use up the whole month's budget.",
      ],
    },
    {
      h: "How the calculation works",
      p: [
        "The maths is one line. Allowed downtime is the slice of a period the target leaves unpromised: downtime = period × (1 − uptime ÷ 100). To measure a period that has already happened, turn it around: uptime % = (period − downtime) ÷ period × 100.",
        `${PERIOD_NOTE} A 30-day month at 99.9% allows 43 minutes 12 seconds, which is the figure many contracts use; this calculator uses the average month, 43 minutes 50 seconds. A 365-day year at 99.9% allows 8 hours 45 minutes 36 seconds; a 365.25-day year allows 8 hours 45 minutes 58 seconds. Both are valid, as long as everyone agrees which period is being measured.`,
        "As a worked example, three incidents of 12, 20 and 25 minutes in an average month are 57 minutes of downtime, or about 99.87% uptime — a 99.9% target missed by a little over 13 minutes.",
      ],
    },
    {
      h: "How the monitoring interval affects measured uptime",
      p: [
        "A monitoring tool cannot see every second. It sends a request at a fixed interval and records whether the site answered, so the uptime on a dashboard is really the share of checks that passed. The shorter the interval, the closer that figure is to what visitors experienced.",
        "Checks every minute can spot outages of a few minutes. Checks every 5 minutes can miss a 3-minute outage entirely, or count a 6-minute one as 5 or 10. A daily check catches sites that stay broken, but not short blips. [How often you should check website uptime](/blog/uptime-check-intervals) walks through the trade-offs.",
        byCadence(
          `Websites With Punch checks the uptime of every site you add ${UPTIME_EVERY}, confirms a failure from a second location before it alerts you, and keeps the history on your dashboard so you can see your real uptime, not only the target in a contract. Learn more about [uptime monitoring](/uptime-monitoring).`,
          "Websites With Punch checks every site you add once a day, and you can recheck on demand. That is enough to catch sites that stay down, but the percentage is coarser than a minute-by-minute record. Learn more about [uptime monitoring](/uptime-monitoring).",
        ),
      ],
    },
  ] satisfies ArticleSection[],
  faqs: [
    {
      q: "How much downtime is 99.9% uptime?",
      a: "A 99.9% target allows 1 minute 26 seconds of downtime per day, 10 minutes 5 seconds per week, 43 minutes 50 seconds per average month (30.44 days) and 8 hours 45 minutes 58 seconds per year (365.25 days). A 30-day month at the same target allows 43 minutes 12 seconds.",
    },
    {
      q: "How is this uptime calculator different from a 30-day month?",
      a: "This calculator uses calendar averages: a year of 365.25 days and a month of 30.44 days (a year divided by 12). Many SLAs measure a 30-day month or a 365-day year instead. The formula is the same; only the length of the period changes. The note under the results always says which figures are used.",
    },
    {
      q: "What does SLA mean?",
      a: "SLA stands for service level agreement: a contract that commits to a level of service, often an uptime percentage per month. The percentage is the share of the period the service should be available. Read the definitions carefully, because scheduled maintenance and events outside the provider's control are often excluded.",
    },
    {
      q: "What do two, three, four and five nines mean?",
      a: "They are shorthand for 99%, 99.9%, 99.99% and 99.999% uptime. Each extra nine cuts the allowed downtime by a factor of ten. Three nines is a common target for business websites; four nines is much tighter, at under 53 minutes of downtime a year.",
    },
    {
      q: "Does the monitoring interval change the uptime percentage I see?",
      a: "Yes. The figure on a dashboard is the share of checks that passed, so a short outage can be missed if it falls between checks. Minute-by-minute checks track short incidents more closely than a check every 5 minutes or once a day.",
    },
    {
      q: "Is this uptime calculator free?",
      a: "Yes. It runs in your browser, needs no account, and does not send the numbers you type to our server. To have your own site's uptime measured automatically, you can start a 30-day free trial of Websites With Punch.",
    },
  ] satisfies Faq[],
  cta: byCadence(
    "We check every minute and alert you the moment you're down. From $5/month for 10 sites, with a 30-day free trial.",
    "We check every site once a day and email you when it's down. From $5/month for 10 sites, with a 30-day free trial. (Checks are daily, not real-time.)",
  ),
};
