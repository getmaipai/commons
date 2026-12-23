import { afterEach, beforeAll, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { NoteEditor } from "./note-editor";

afterEach(cleanup);
beforeAll(async () => { await import("@assistant-ui/react-streamdown"); });

const base = { title: "Soundbar fix", value: "Unplug it for **ten** seconds." };

describe("NoteEditor", () => {
  test("renders the title and the markdown source", () => {
    const view = render(<NoteEditor {...base} />);
    expect((view.getByLabelText("Note title") as HTMLInputElement).value).toBe("Soundbar fix");
    expect((view.getByLabelText("Note text (markdown)") as HTMLTextAreaElement).value).toBe(base.value);
  });

  test("typing in the body and the title calls onChange and onTitleChange", () => {
    const bodies: string[] = [];
    const titles: string[] = [];
    const view = render(<NoteEditor {...base} onChange={(v) => bodies.push(v)} onTitleChange={(t) => titles.push(t)} />);
    fireEvent.change(view.getByLabelText("Note text (markdown)"), { target: { value: "new text" } });
    fireEvent.change(view.getByLabelText("Note title"), { target: { value: "New title" } });
    expect(bodies).toEqual(["new text"]);
    expect(titles).toEqual(["New title"]);
  });

  test("Cmd+S and Ctrl+S each call onSave once and stop the browser save dialog", () => {
    let saves = 0;
    const view = render(<NoteEditor {...base} onSave={() => saves++} />);
    const box = view.getByLabelText("Note text (markdown)");
    expect(fireEvent.keyDown(box, { key: "s", metaKey: true })).toBe(false);
    expect(saves).toBe(1);
    fireEvent.keyDown(box, { key: "s", ctrlKey: true });
    expect(saves).toBe(2);
    fireEvent.keyDown(box, { key: "s" });
    expect(saves).toBe(2);
  });

  test("the Save button calls onSave and is off while saving", () => {
    let saves = 0;
    const view = render(<NoteEditor {...base} saveState="unsaved" onSave={() => saves++} />);
    fireEvent.click(view.getByRole("button", { name: "Save" }));
    expect(saves).toBe(1);
    view.rerender(<NoteEditor {...base} saveState="saving" onSave={() => saves++} />);
    expect((view.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(view.getByLabelText("Note text (markdown)"), { key: "s", metaKey: true });
    expect(saves).toBe(1);
  });

  test("readOnly locks both fields, hides Save and ignores Cmd+S", () => {
    let saves = 0;
    const view = render(<NoteEditor {...base} readOnly onSave={() => saves++} />);
    expect((view.getByLabelText("Note title") as HTMLInputElement).readOnly).toBe(true);
    expect((view.getByLabelText("Note text (markdown)") as HTMLTextAreaElement).readOnly).toBe(true);
    expect(view.queryByRole("button", { name: "Save" })).toBeNull();
    fireEvent.keyDown(view.getByLabelText("Note text (markdown)"), { key: "s", metaKey: true });
    expect(saves).toBe(0);
  });

  test("disabled turns the fields and Save off", () => {
    const view = render(<NoteEditor {...base} disabled />);
    expect((view.getByLabelText("Note title") as HTMLInputElement).disabled).toBe(true);
    expect((view.getByLabelText("Note text (markdown)") as HTMLTextAreaElement).disabled).toBe(true);
    expect((view.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
  });

  test("the conflict banner names the problem and its two buttons call back", () => {
    let reloads = 0;
    let keeps = 0;
    const view = render(<NoteEditor {...base} conflict onReload={() => reloads++} onKeepMine={() => keeps++} />);
    expect(view.getByRole("alert").textContent).toContain("This note changed somewhere else");
    fireEvent.click(view.getByRole("button", { name: "Reload" }));
    fireEvent.click(view.getByRole("button", { name: "Keep mine" }));
    expect(reloads).toBe(1);
    expect(keeps).toBe(1);
  });

  test("no conflict banner without the conflict prop", () => {
    const view = render(<NoteEditor {...base} />);
    expect(view.queryByRole("alert")).toBeNull();
  });

  test("the save indicator shows saved, saving, unsaved and an error with a next step", () => {
    const view = render(<NoteEditor {...base} saveState="saved" />);
    const status = () => view.getByRole("status").textContent;
    expect(status()).toBe("Saved");
    view.rerender(<NoteEditor {...base} saveState="saving" />);
    expect(status()).toBe("Saving...");
    view.rerender(<NoteEditor {...base} saveState="unsaved" />);
    expect(status()).toBe("Unsaved changes");
    view.rerender(<NoteEditor {...base} saveState="error" />);
    expect(status()).toContain("Could not save");
    expect(status()).toContain("try again");
    view.rerender(<NoteEditor {...base} saveState="error" errorMessage="The hub is offline. Reconnect and press Save." />);
    expect(status()).toBe("The hub is offline. Reconnect and press Save.");
  });

  test("Preview shows rendered markdown, Write returns to the source", async () => {
    const view = render(<NoteEditor {...base} />);
    const preview = view.getByRole("button", { name: "Preview" });
    expect(preview.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(preview);
    await waitFor(() => expect(view.container.querySelector("strong")?.textContent).toBe("ten"), { timeout: 10_000 });
    expect(view.queryByLabelText("Note text (markdown)")).toBeNull();
    expect(view.getByRole("button", { name: "Preview" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(view.getByRole("button", { name: "Write" }));
    expect(view.getByLabelText("Note text (markdown)")).toBeTruthy();
  });

  test("a [[wikilink]] in the preview is a link that calls onOpenLink with the title", async () => {
    const opened: string[] = [];
    const view = render(<NoteEditor title="Home" value={"See [[Router setup]] and [[Wi-Fi]]."} onOpenLink={(t) => opened.push(t)} />);
    fireEvent.click(view.getByRole("button", { name: "Preview" }));
    const link = await waitFor(() => view.getByRole("link", { name: "Router setup" }), { timeout: 10_000 });
    expect(fireEvent.click(link)).toBe(false);
    fireEvent.click(view.getByRole("link", { name: "Wi-Fi" }));
    expect(opened).toEqual(["Router setup", "Wi-Fi"]);
  });

  test("labels can be replaced for another language", () => {
    const view = render(<NoteEditor {...base} labels={{ save: "Guardar", titleField: "Titulo" }} />);
    expect(view.getByRole("button", { name: "Guardar" })).toBeTruthy();
    expect(view.getByLabelText("Titulo")).toBeTruthy();
  });
});
