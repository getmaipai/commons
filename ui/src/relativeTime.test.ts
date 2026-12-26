import { describe, expect, test } from "bun:test";
import { dateMs, dayKey, formatRelative } from "./relativeTime";

// Dates are built from local parts, so the cases hold in any time zone.
describe("formatRelative counts calendar days after Yesterday", () => {
  const now = new Date(2026, 11, 16, 1, 0);

  test("late two evenings ago is 2d, never 1d after Yesterday", () => {
    expect(formatRelative(new Date(2026, 11, 14, 23, 0).toISOString(), now)).toBe("2d");
  });

  test("the evening before last midnight is Yesterday once a day has passed", () => {
    expect(formatRelative(new Date(2026, 11, 15, 0, 30).toISOString(), now)).toBe("Yesterday");
  });

  test("six calendar days ago is 6d and seven is a short date", () => {
    expect(formatRelative(new Date(2026, 11, 10, 23, 0).toISOString(), now)).toBe("6d");
    expect(formatRelative(new Date(2026, 11, 9, 23, 0).toISOString(), now)).not.toMatch(/d$/);
  });
});

describe("a date with no time is that calendar day in every time zone", () => {
  test("dayKey keeps the written day", () => {
    expect(dayKey("2026-12-16")).toBe("2026-12-16");
  });
  test("dateMs reads it as local midnight", () => {
    expect(dateMs("2026-12-16")).toBe(new Date(2026, 11, 16).getTime());
  });
  test("a full timestamp is read as before", () => {
    expect(dateMs("2026-12-16T05:00:00Z")).toBe(Date.UTC(2026, 11, 16, 5));
  });
});
