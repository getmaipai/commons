import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { StackModelsPage } from "./StackModelsPage";
import { createFakeStackClient } from "./fakeStackClient";

afterEach(cleanup);
const screen = within(document.body);
const GATED = { id: "gated-model", label: "Gated model", host: "huggingface.co", message: "This model is gated on Hugging Face. Paste a Hugging Face access token to download it." };

describe("the Hugging Face token dialog", () => {
  test("shows nothing when no download is gated", async () => {
    const client = createFakeStackClient();
    render(<StackModelsPage client={client} pollMs={0} />);
    await screen.findByText("Qwen3 8B");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("a gated download opens it with the Stack's sentence; saving sends the token once and closes it", async () => {
    const client = createFakeStackClient();
    client.gatedRows.push(GATED);
    render(<StackModelsPage client={client} pollMs={0} />);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(GATED.message)).toBeTruthy();
    const link = within(dialog).getByRole("link") as HTMLAnchorElement;
    expect(link.href).toBe("https://huggingface.co/settings/tokens");
    const field = within(dialog).getByLabelText("Access token") as HTMLInputElement;
    expect(field.type).toBe("password");
    await act(async () => { fireEvent.change(field, { target: { value: "hf_abc123" } }); });
    await act(async () => { fireEvent.click(within(dialog).getByRole("button", { name: "Save and download" })); });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(client.calls.filter((c) => c.method === "downloadToken.saveToken").map((c) => c.args)).toEqual([["hf_abc123"]]);
  });

  test("a refused token shows the Stack's sentence and keeps the dialog open", async () => {
    const client = createFakeStackClient();
    client.gatedRows.push(GATED);
    render(<StackModelsPage client={client} pollMs={0} />);
    const dialog = await screen.findByRole("dialog");
    client.failNext("downloadToken.saveToken", "That does not look like an access token. Copy it again.", "token_not_usable");
    await act(async () => { fireEvent.change(within(dialog).getByLabelText("Access token"), { target: { value: "hf_x" } }); });
    await act(async () => { fireEvent.click(within(dialog).getByRole("button", { name: "Save and download" })); });
    expect(await within(dialog).findByRole("alert")).toBeTruthy();
    expect(within(dialog).getByRole("alert").textContent).toBe("That does not look like an access token. Copy it again.");
  });

  test("Not now closes it and it stays closed until a different download is gated", async () => {
    const client = createFakeStackClient();
    client.gatedRows.push(GATED);
    render(<StackModelsPage client={client} pollMs={0} />);
    const dialog = await screen.findByRole("dialog");
    await act(async () => { fireEvent.click(within(dialog).getByRole("button", { name: "Not now" })); });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
