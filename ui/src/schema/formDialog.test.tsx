import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent } from "@testing-library/react";
import { hub, mountBlock, parseNode } from "../../tests/blockHarness";

afterEach(cleanup);

describe("form with trigger_label", () => {
  test("shows only a button until pressed, then the fields in a dialog", async () => {
    hub({});
    const view = mountBlock(parseNode({ type: "form", trigger_label: "New playlist", submit_label: "Create", fields: [{ name: "name", selector: "text", placeholder: "Name" }], on_submit: { call: { target: "/api/x" } } }));
    expect(view.queryByLabelText("Name")).toBeNull();
    fireEvent.click(view.getByRole("button", { name: "New playlist" }));
    expect(await view.findByRole("button", { name: "Create" })).toBeTruthy();
  });
});
