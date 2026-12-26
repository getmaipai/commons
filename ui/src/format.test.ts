import { describe, expect, test } from "bun:test";
import { formatBytes } from "./format";

describe("formatBytes", () => {
  test("promotes to the next unit when rounding reaches 1024", () => {
    expect(formatBytes(1024 * 1024 - 1)).toBe("1 MB");
    expect(formatBytes(1024 ** 3 - 1)).toBe("1 GB");
    expect(formatBytes(1024 ** 2 - 10)).toBe("1 MB");
  });

  test("keeps the unit below the rounding edge", () => {
    expect(formatBytes(1023)).toBe("1023 B");
    expect(formatBytes(1024 * 1023)).toBe("1023 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
  });

  test("stops at the largest unit", () => {
    expect(formatBytes(1024 ** 5 * 2000)).toBe("2000 PB");
  });
});

describe("formatBytes on values with no whole unit", () => {
  test("a fraction of a byte stays in bytes", () => {
    expect(formatBytes(0.5)).toBe("0.5 B");
  });
  test("a value that is not a number reads as not reported", () => {
    expect(formatBytes(Number.NaN)).toBe("Not reported");
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe("Not reported");
  });
});
