/*
 * Same-day shipping cutoff: orders placed Monday to Friday before 3 PM CT
 * ship the same day. Weekends and the carrier holidays below are not
 * shipping days: an order then ships on the next shipping day, so after
 * 3 PM CT on Friday that is Monday (client, 2026-12-31: Saturday shipping
 * ends; until then Saturday shipped with a 2 PM CT cutoff). Orders ship from
 * Houston, TX, so the clock is America/Chicago, daylight saving included.
 *
 * Pure functions of a Date, so the timer and any copy agree.
 */

export const CUTOFF_HOUR = 15;
/** Only for a Saturday in OPEN_DAYS. */
export const SATURDAY_CUTOFF_HOUR = 14;
export const CUTOFF_NOTE = "Orders placed by 3 PM CT Mon–Fri ship the same day.";

/** The cutoff hour of a shipping day: 2 PM on an open Saturday, 3 PM on weekdays. */
const cutoffHourOf = (day) => (weekday(day) === 6 ? SATURDAY_CUTOFF_HOUR : CUTOFF_HOUR);

const HOUR = 3600000;

/*
 * One-off closures the client announces (2026-12-24: "anything placed today
 * won't ship until Saturday"; 2026-12-26: no cutoff today, "act like its pass the
 * cutt off", so Saturday orders ship Monday; 2026-12-30: "all orders made from
 * this point on will be shipped Saturday", no shipping Thursday Dec 31).
 * Christmas and New Year's Day are already carrier holidays.
 * HOLIDAY_NOTE shows until HOLIDAY_NOTE_UNTIL, Saturday Jan 2's 2 PM CT cutoff.
 */
const CLOSED_DAYS = new Set(["2026-12-24", "2026-12-26", "2026-12-31"]);
/*
 * One-off weekend shipping days. 2027-01-02: Saturday shipping is honoured
 * this one week because of the Dec 31 / Jan 1 closure (client, 2026-12-31).
 */
const OPEN_DAYS = new Set(["2027-01-02"]);
export const HOLIDAY_NOTE =
  "Holiday schedule: no shipping Dec 31 or Jan 1 (New Year's Day). Orders ship Saturday, Jan 2.";
const HOLIDAY_NOTE_UNTIL = Date.UTC(2027, 0, 2, 20, 0, 0);
export const holidayNote = (now = new Date()) =>
  now.getTime() < HOLIDAY_NOTE_UNTIL ? HOLIDAY_NOTE : null;

/*
 * Central Time by arithmetic, not Intl: browsers disagree on time-zone
 * formatting, and US rules are fixed. Daylight time runs from the second
 * Sunday of March, 2:00 AM CST (08:00 UTC), to the first Sunday of November,
 * 2:00 AM CDT (07:00 UTC): UTC-5 then, UTC-6 otherwise.
 */
function sundayOfMonth(y, monthIndex, nth) {
  const firstDow = new Date(Date.UTC(y, monthIndex, 1)).getUTCDay();
  return 1 + ((7 - firstDow) % 7) + (nth - 1) * 7;
}

function chicagoOffsetHours(ms) {
  const y = new Date(ms).getUTCFullYear();
  const dstStart = Date.UTC(y, 2, sundayOfMonth(y, 2, 2), 8);
  const dstEnd = Date.UTC(y, 10, sundayOfMonth(y, 10, 1), 7);
  return ms >= dstStart && ms < dstEnd ? -5 : -6;
}

function chicagoToday(at) {
  const wall = new Date(at.getTime() + chicagoOffsetHours(at.getTime()) * HOUR);
  return { y: wall.getUTCFullYear(), m: wall.getUTCMonth() + 1, d: wall.getUTCDate() };
}

/** The instant of a Chicago wall-clock hour on a civil date. */
function chicagoInstant(day, hour) {
  const wallAsUtc = Date.UTC(day.y, day.m - 1, day.d, hour, 0, 0);
  const guess = wallAsUtc + 6 * HOUR;
  return new Date(wallAsUtc - chicagoOffsetHours(guess) * HOUR);
}

const weekday = (day) => new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay();
const addDays = (day, n) => {
  const t = new Date(Date.UTC(day.y, day.m - 1, day.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};
const key = (day) => `${day.y}-${day.m}-${day.d}`;

/** The nth (1-based) weekday of a month, or the last one when n = -1. */
function nthWeekday(y, m, dow, n) {
  if (n > 0) {
    const first = weekday({ y, m, d: 1 });
    return { y, m, d: 1 + ((dow - first + 7) % 7) + (n - 1) * 7 };
  }
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const last = weekday({ y, m, d: lastDay });
  return { y, m, d: lastDay - ((last - dow + 7) % 7) };
}

/** A fixed-date holiday moved to Friday or Monday when it falls on a weekend. */
function observed(day) {
  const dow = weekday(day);
  if (dow === 6) return addDays(day, -1);
  if (dow === 0) return addDays(day, 1);
  return day;
}

/** Days the carriers do not pick up: New Year, Memorial Day, July 4, Labor Day, Thanksgiving, Christmas. */
function carrierHolidays(y) {
  return new Set(
    [
      observed({ y, m: 1, d: 1 }),
      nthWeekday(y, 5, 1, -1),
      observed({ y, m: 7, d: 4 }),
      nthWeekday(y, 9, 1, 1),
      nthWeekday(y, 11, 4, 4),
      observed({ y, m: 12, d: 25 }),
      // A fixed-date holiday that falls on a Saturday closes that Saturday too.
      { y, m: 1, d: 1 },
      { y, m: 7, d: 4 },
      { y, m: 12, d: 25 },
    ].map(key),
  );
}

/** Monday to Friday, except carrier holidays and closed days; weekends only when in OPEN_DAYS. */
function isShippingDay(day) {
  const dow = weekday(day);
  const iso = `${day.y}-${String(day.m).padStart(2, "0")}-${String(day.d).padStart(2, "0")}`;
  if (OPEN_DAYS.has(iso)) return true;
  if (dow === 0 || dow === 6) return false;
  if (CLOSED_DAYS.has(iso)) return false;
  return !carrierHolidays(day.y).has(key(day)) && !carrierHolidays(day.y + 1).has(key(day));
}

function nextShippingDay(from) {
  let day = from;
  for (let i = 0; i < 14 && !isShippingDay(day); i += 1) day = addDays(day, 1);
  return day;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function dayLabel(today, day) {
  const gap = Math.round(
    (Date.UTC(day.y, day.m - 1, day.d) - Date.UTC(today.y, today.m - 1, today.d)) / 86400000,
  );
  if (gap === 0) return "today";
  if (gap === 1) return "tomorrow";
  const name = WEEKDAYS[weekday(day)];
  return gap < 7 ? name : `${name}, ${MONTHS[day.m - 1]} ${day.d}`;
}

/**
 * The clock always counts to the next cutoff: today's 3 PM CT on a shipping
 * day before 3 PM, otherwise the next shipping day's, and says when an order
 * placed now ships ("today", "tomorrow", "Monday").
 */
export function shipState(now = new Date()) {
  const today = chicagoToday(now);
  const beforeCutoff =
    isShippingDay(today) && chicagoInstant(today, cutoffHourOf(today)).getTime() > now.getTime();
  const shipDay = beforeCutoff ? today : nextShippingDay(addDays(today, 1));
  const cutoff = chicagoInstant(shipDay, cutoffHourOf(shipDay));
  return {
    msLeft: Math.max(0, cutoff.getTime() - now.getTime()),
    sameDay: beforeCutoff,
    when: dayLabel(today, shipDay),
  };
}

/** "02", "11", "07" for a duration; hours run past 24 over a weekend. */
export function clockParts(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const pad = (n) => String(n).padStart(2, "0");
  return {
    h: pad(Math.floor(total / 3600)),
    m: pad(Math.floor((total % 3600) / 60)),
    s: pad(total % 60),
  };
}
