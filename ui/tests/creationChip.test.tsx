import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { CreationHeader } from "@/kit/elements/creation-header";

afterEach(cleanup);

describe("the sharing chip", () => {
  test("is one button with no title, creator or description", () => {
    const view = render(<CreationHeader title="Garden" creator={{ name: "Sage" }} description="Words" visibility={{ mode: "private", people: [], canManage: true, onOpen: () => undefined }} variant="chip" />);
    expect(view.getByRole("button", { name: "Private, manage sharing" })).toBeTruthy();
    expect(view.queryByText("Garden")).toBeNull();
    expect(view.queryByText("Words")).toBeNull();
  });
});
