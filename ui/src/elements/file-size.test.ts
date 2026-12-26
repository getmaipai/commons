import { describe, expect, test } from "bun:test";
import { formatFileSize } from "./file";

describe("formatFileSize", () => {
  test("shows gigabytes instead of thousands of megabytes", () => {
    expect(formatFileSize(3 * 1024 ** 3)).toBe("3 GB");
  });
  test("keeps small sizes readable", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(1536)).toBe("1.5 KB");
  });
});
