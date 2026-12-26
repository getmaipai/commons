import { describe, expect, test } from "bun:test";
import { i18n as lingui } from "@lingui/core";
import { formatBytes, formatClock } from "./format";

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

  test("writes the decimal mark of the active locale", () => {
    const before = lingui.locale;
    lingui.activate("es");
    try {
      expect(formatBytes(1.5 * 1024 ** 3)).toBe("1,5 GB");
    } finally {
      lingui.activate(before || "en-US");
    }
    expect(formatBytes(1.5 * 1024 ** 3)).toBe("1.5 GB");
  });
});

describe("formatClock", () => {
  const rows: Array<[number, string]> = [
    [0, "0:00"], [59.9, "0:59"], [60, "1:00"], [3599, "59:59"], [3600, "1:00:00"], [4500, "1:15:00"],
    [Number.NaN, "0:00"], [-5, "0:00"], [Number.POSITIVE_INFINITY, "0:00"],
  ];
  for (const [input, expected] of rows) test(`${input} reads ${expected}`, () => expect(formatClock(input)).toBe(expected));
});
