import { test } from "node:test";
import assert from "node:assert/strict";
import { addCalendarDays, calendarDays, dateKey, dateInBounds, displayDate, parseDate, utcDate } from "../src/lib/calendar.ts";

test("calendar validates leap days rather than silently rolling invalid dates", () => {
  assert.ok(parseDate("2028-02-29"));
  assert.equal(parseDate("2027-02-29"), null);
  assert.equal(parseDate("2027-04-31"), null);
  assert.equal(parseDate(""), null);
});
test("months always render six full weeks starting on Monday", () => {
  const days = calendarDays(2027, 4);
  assert.equal(days.length, 42);
  assert.equal(parseDate(days[0].value).getUTCDay(), 1);
  assert.deepEqual(days.filter((day) => day.inMonth).map((day) => day.day), Array.from({ length: 31 }, (_, i) => i + 1));
});
test("return-date bounds advance across leap days, years and daylight-saving dates", () => {
  assert.equal(addCalendarDays("2028-02-28", 1), "2028-02-29");
  assert.equal(addCalendarDays("2028-02-29", 1), "2028-03-01");
  assert.equal(addCalendarDays("2027-12-31", 1), "2028-01-01");
  assert.equal(addCalendarDays("2027-03-28", 1), "2027-03-29");
  assert.equal(addCalendarDays("", 1), "");
});
test("dates before departure's next day cannot be selected as the return date", () => {
  assert.equal(dateInBounds("2027-05-10", "2027-05-11"), false);
  assert.equal(dateInBounds("2027-05-11", "2027-05-11"), true);
  assert.equal(dateInBounds("2027-05-15", undefined, "2027-05-14"), false);
});
test("year formatting does not apply JavaScript's 1900 offset to early years", () => {
  assert.equal(dateKey(utcDate(99, 0, 1)), "0099-01-01");
  assert.equal(parseDate("0099-01-01").getUTCFullYear(), 99);
  assert.equal(parseDate("0000-01-01"), null);
  assert.equal(addCalendarDays("9999-12-31", 1), "");
});
test("the visible date and submitted ISO date represent the same calendar day", () => {
  assert.equal(displayDate("2027-05-10"), "10 May 2027");
  assert.equal(dateKey(parseDate("2027-05-10")), "2027-05-10");
});
