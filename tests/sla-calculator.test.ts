import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MONTH_DAYS,
  PERIOD_NOTE,
  PRESETS,
  YEAR_DAYS,
  downtimeSeconds,
  formatDuration,
  formatUptime,
  ninesLabel,
  parseDowntime,
  parseUptimePercent,
  referenceRows,
  secondsIn,
  uptimeFromDowntime,
} from "../src/lib/tools/sla";

test("calendar averages: a month is a year divided by 12", () => {
  assert.equal(YEAR_DAYS, 365.25);
  assert.equal(MONTH_DAYS, YEAR_DAYS / 12);
  assert.match(PERIOD_NOTE, /30\.44 days/);
  assert.match(PERIOD_NOTE, /365\.25 days/);
});

test("99.9% allowed downtime matches calendar-average figures", () => {
  // Nearest second above 10s: 86.4 → 1m 26s; 604.8 → 10m 5s; 2629.8 → 43m 50s;
  // 7889.4 → 2h 11m 29s; 31557.6 → 8h 45m 58s.
  assert.equal(formatDuration(downtimeSeconds(99.9, "day")), "1m 26s");
  assert.equal(formatDuration(downtimeSeconds(99.9, "week")), "10m 5s");
  assert.equal(formatDuration(downtimeSeconds(99.9, "month")), "43m 50s");
  assert.equal(formatDuration(downtimeSeconds(99.9, "quarter")), "2h 11m 29s");
  assert.equal(formatDuration(downtimeSeconds(99.9, "year")), "8h 45m 58s");
});

test("other common SLA levels, including the nines", () => {
  assert.equal(formatDuration(downtimeSeconds(99, "day")), "14m 24s");
  assert.equal(formatDuration(downtimeSeconds(99, "year")), "3d 15h 39m 36s");
  assert.equal(formatDuration(downtimeSeconds(99.5, "month")), "3h 39m 9s");
  assert.equal(formatDuration(downtimeSeconds(99.95, "day")), "43.2s");
  assert.equal(formatDuration(downtimeSeconds(99.99, "day")), "8.6s");
  assert.equal(formatDuration(downtimeSeconds(99.99, "year")), "52m 36s");
  assert.equal(formatDuration(downtimeSeconds(99.999, "day")), "0.86s");
  assert.equal(formatDuration(downtimeSeconds(99.999, "month")), "26.3s");
  assert.equal(formatDuration(downtimeSeconds(100, "year")), "0s");
  assert.equal(ninesLabel(99.9), "three nines");
  assert.equal(ninesLabel(99.5), null);
});

test("formatDuration omits zero units and handles tiny values", () => {
  assert.equal(formatDuration(0), "0s");
  assert.equal(formatDuration(1), "1s");
  assert.equal(formatDuration(9.6), "9.6s");
  assert.equal(formatDuration(60), "1m");
  assert.equal(formatDuration(3600), "1h");
  assert.equal(formatDuration(86400), "1d");
  assert.equal(formatDuration(-1), "—");
});

test("reverse: downtime to uptime percentage, and it inverts", () => {
  // 57 minutes in an average month is a shade under 99.87%.
  const month = secondsIn("month");
  const up = uptimeFromDowntime(57 * 60, "month");
  assert.ok(up > 99.86 && up < 99.88, String(up));
  assert.equal(formatUptime(99.9), "99.9%");
  assert.equal(formatUptime(100), "100%");
  assert.equal(formatUptime(99.868), "99.868%");
  // Round-trip: the downtime allowed by an uptime % converts back to that %.
  for (const p of PRESETS) {
    const down = downtimeSeconds(p, "year");
    assert.ok(Math.abs(uptimeFromDowntime(down, "year") - p) < 1e-10, String(p));
  }
  assert.equal(month, (YEAR_DAYS / 12) * 24 * 60 * 60);
});

test("parseUptimePercent accepts 0–100, with or without a % sign", () => {
  assert.deepEqual(parseUptimePercent("99.9"), { ok: true, value: 99.9 });
  assert.deepEqual(parseUptimePercent(" 99.9% "), { ok: true, value: 99.9 });
  assert.deepEqual(parseUptimePercent("0"), { ok: true, value: 0 });
  assert.deepEqual(parseUptimePercent("100"), { ok: true, value: 100 });
  assert.equal(parseUptimePercent("").ok, false);
  assert.equal(parseUptimePercent("101").ok, false);
  assert.equal(parseUptimePercent("-1").ok, false);
  assert.equal(parseUptimePercent("abc").ok, false);
  assert.equal(parseUptimePercent("99.9.9").ok, false);
});

test("parseDowntime rejects values longer than the period", () => {
  const ok = parseDowntime("43", "minutes", "month");
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.seconds, 43 * 60);
    assert.ok(ok.value.uptime > 99 && ok.value.uptime < 100);
  }
  const hours = parseDowntime("2", "hours", "day");
  assert.equal(hours.ok, true);
  const tooLong = parseDowntime("25", "hours", "day");
  assert.equal(tooLong.ok, false);
  if (!tooLong.ok) assert.match(tooLong.error, /longer than one day/);
  assert.equal(parseDowntime("", "minutes", "year").ok, false);
  assert.equal(parseDowntime("-3", "minutes", "year").ok, false);
});

test("the reference table uses the same figures as the live calculator", () => {
  const rows = referenceRows();
  assert.equal(rows.length, PRESETS.length);
  const three = rows.find((r) => r.percent === 99.9)!;
  assert.equal(three.day, "1m 26s");
  assert.equal(three.month, "43m 50s");
  assert.equal(three.year, "8h 45m 58s");
  assert.match(three.label, /three nines/);
});
