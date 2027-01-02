import { afterEach, describe, expect, mock, test } from "bun:test";
import { runOpenUrl, ownAddress } from "@/kit/schema/actions";

const original = window.open;
afterEach(() => { window.open = original; });

describe("open_url and own-address downloads", () => {
  test("opens only an https address, without an opener", () => {
    const open = mock(() => null);
    window.open = open as never;
    runOpenUrl("https://example.com/page");
    expect(open).toHaveBeenCalledWith("https://example.com/page", "_blank", "noopener,noreferrer");
    for (const bad of ["http://example.com", "javascript:alert(1)", undefined]) expect(() => runOpenUrl(bad)).toThrow();
    expect(open).toHaveBeenCalledTimes(1);
  });

  test("a download address must be this hub's own", () => {
    expect(ownAddress("/api/plugins/video/video/abc/export?quality=720")).toBe(true);
    for (const bad of ["https://example.com/api/x", "//example.com/api/x", "/api/../x", "/apps/video", 5]) expect(ownAddress(bad)).toBe(false);
  });
});
