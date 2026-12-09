import { test } from "node:test";
import assert from "node:assert/strict";
import { money, localTime, tripDate, flightDuration, safeRedirect } from "../src/lib/trip-format.ts";

test("Decimal string amounts retain cents and zero prices are valid", () => {
  assert.equal(money("430.24"), "€430.24");
  assert.equal(money("0.00"), "€0.00");
  assert.equal(money(""), "Price unavailable");
  assert.equal(money("invalid"), "Price unavailable");
});
test("local flight dates and times do not shift when offsets cross UTC midnight", () => {
  assert.equal(localTime("2027-05-10T00:30:00+14:00"), "00:30");
  assert.equal(tripDate("2027-05-10T00:30:00+14:00"), "10 May 2027");
  assert.equal(tripDate("2027-05-10T23:30:00-11:00"), "10 May 2027");
});
test("durations use the supplied minutes", () => {
  assert.equal(flightDuration(165), "2h 45m");
  assert.equal(flightDuration(120), "2h");
  assert.equal(flightDuration(45), "45m");
});
test("only valid HTTP provider redirects are offered", () => {
  assert.equal(safeRedirect(undefined), null);
  assert.equal(safeRedirect("javascript:alert(1)"), null);
  assert.equal(safeRedirect("data:text/html,test"), null);
  assert.equal(safeRedirect("not a url"), null);
  assert.equal(safeRedirect("https://example.com/stay"), "https://example.com/stay");
});
