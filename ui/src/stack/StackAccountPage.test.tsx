// The admin password screen over the fake client: what it checks before sending, what it sends, the Stack's own refusals, and the host without an account.
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { StackAccountPage, passwordProblem } from "./StackAccountPage";
import { createFakeStackClient } from "./fakeStackClient";

afterEach(cleanup);
const screen = within(document.body);
const type = (label: string, value: string) => act(async () => { fireEvent.change(screen.getByLabelText(label), { target: { value } }); });
const submit = () => act(async () => { fireEvent.click(screen.getByRole("button", { name: "Change password" })); });
async function fill(current: string, next: string, confirm: string) {
  await type("Current password", current); await type("New password", next); await type("Type the new password again", confirm);
}

describe("passwordProblem", () => {
  test("names the fix for each mistake", () => {
    expect(passwordProblem("", "longenough", "longenough")).toContain("current password");
    expect(passwordProblem("a", "short", "short")).toContain("at least 8");
    expect(passwordProblem("a", "longenough", "different1")).toContain("different");
    expect(passwordProblem("samepass1", "samepass1", "samepass1")).toContain("same as the current");
    expect(passwordProblem("a", "longenough", "longenough")).toBeNull();
  });
});

describe("Account page", () => {
  test("changes the password, clears the boxes and says other sessions were signed out", async () => {
    const client = createFakeStackClient();
    render(<StackAccountPage client={client} />);
    await fill("current-pass", "brand-new-pass", "brand-new-pass");
    await submit();
    await screen.findByText(/signed out/);
    expect(client.account.password()).toBe("brand-new-pass");
    expect((screen.getByLabelText("New password") as HTMLInputElement).value).toBe("");
    expect(document.body.textContent).not.toContain("brand-new-pass");
  });

  test("sends nothing when the fields are wrong", async () => {
    const client = createFakeStackClient();
    render(<StackAccountPage client={client} />);
    await fill("current-pass", "short", "short");
    await submit();
    await screen.findByText(/at least 8 characters. Choose/);
    await fill("current-pass", "longenough1", "longenough2");
    await submit();
    await screen.findByText(/two new passwords are different/);
    expect(client.calls.filter((c) => c.method === "account.changePassword")).toHaveLength(0);
  });

  test("shows the Stack's own sentence when the current password is wrong and keeps what was typed", async () => {
    const client = createFakeStackClient();
    render(<StackAccountPage client={client} />);
    await fill("wrong-one", "brand-new-pass", "brand-new-pass");
    await submit();
    await waitFor(() => screen.getByText("The current password is wrong. Check it and try again."));
    expect((screen.getByLabelText("New password") as HTMLInputElement).value).toBe("brand-new-pass");
    expect(client.account.password()).toBe("current-pass");
  });

  test("a host without an account sees a plain line, not a form", () => {
    const client = createFakeStackClient();
    render(<StackAccountPage client={{ ...client, account: undefined }} />);
    expect(screen.getByText(/changed on the Stack's own admin page/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Change password" })).toBeNull();
  });
});
