import { describe, expect, test, mock, afterEach } from "bun:test";
import { render, cleanup, fireEvent } from "@testing-library/react";
import { FolderPicker, pathCrumbs, type FolderPickerCopy, type FolderPickerListing } from "@/kit/primitives/FolderPicker";

afterEach(cleanup);

const copy: FolderPickerCopy = {
  title: "Choose a folder",
  upLabel: "Up",
  chooseLabel: "Choose this folder",
  newFolderLabel: "New folder",
  newFolderNameLabel: "Folder name",
  createLabel: "Create folder",
  cancelLabel: "Cancel",
  emptyText: "No folders here.",
  errorText: "Could not read that folder. Pick another.",
  retryLabel: "Try again",
  loadingLabel: "Loading folders",
  freeSpaceLabel: (f) => `${f} free`,
};

const listing: FolderPickerListing = {
  path: "/data/maipai",
  parent: "/data",
  freeBytes: 5_000_000_000,
  rows: [
    { name: "models", path: "/data/maipai/models", writable: true },
    { name: "locked", path: "/data/maipai/locked", writable: false, disabledReason: "Read only. Pick another folder." },
  ],
};

function setup(over: Partial<React.ComponentProps<typeof FolderPicker>> = {}) {
  const h = { onOpen: mock((_p: string) => {}), onUp: mock(() => {}), onChoose: mock((_p: string) => {}), onCreate: mock((_n: string) => {}) };
  const utils = render(<FolderPicker listing={listing} copy={copy} {...h} {...over} />);
  return { h, ...utils };
}

describe("FolderPicker", () => {
  test("splits POSIX and Windows paths into crumbs", () => {
    expect(pathCrumbs("/a/b").map((c) => c.path)).toEqual(["/", "/a", "/a/b"]);
    expect(pathCrumbs("C:\\a\\b").map((c) => c.path)).toEqual(["C:\\", "C:\\a", "C:\\a\\b"]);
  });

  test("opening a row, a crumb and Up report their paths", () => {
    const { h, getByRole } = setup();
    fireEvent.click(getByRole("button", { name: "models" }));
    expect(h.onOpen).toHaveBeenCalledWith("/data/maipai/models");
    fireEvent.click(getByRole("button", { name: "data" }));
    expect(h.onOpen).toHaveBeenCalledWith("/data");
    fireEvent.click(getByRole("button", { name: "Up" }));
    expect(h.onUp).toHaveBeenCalledTimes(1);
  });

  test("the current folder is the last crumb and not a button", () => {
    const { getByText } = setup();
    expect(getByText("maipai").getAttribute("aria-current")).toBe("page");
  });

  test("Up is disabled at the top of the tree", () => {
    const { getByRole } = setup({ listing: { ...listing, path: "/", parent: null, rows: [] } });
    expect((getByRole("button", { name: "Up" }) as HTMLButtonElement).disabled).toBe(true);
  });

  test("a disabled row shows its reason and cannot be opened", () => {
    const { h, getByText, queryByRole } = setup();
    expect(getByText("Read only. Pick another folder.")).toBeTruthy();
    expect(queryByRole("button", { name: /locked/ })).toBeNull();
    expect(h.onOpen).not.toHaveBeenCalled();
  });

  test("Choose this folder reports the current path", () => {
    const { h, getByRole } = setup();
    fireEvent.click(getByRole("button", { name: "Choose this folder" }));
    expect(h.onChoose).toHaveBeenCalledWith("/data/maipai");
  });

  test("New folder opens a name field; Create sends the trimmed name and closes it", () => {
    const { h, getByRole, getByLabelText, queryByLabelText } = setup();
    fireEvent.click(getByRole("button", { name: "New folder" }));
    const create = getByRole("button", { name: "Create folder" }) as HTMLButtonElement;
    expect(create.disabled).toBe(true);
    fireEvent.change(getByLabelText("Folder name"), { target: { value: "  Home data " } });
    fireEvent.click(create);
    expect(h.onCreate).toHaveBeenCalledWith("Home data");
    expect(queryByLabelText("Folder name")).toBeNull();
  });

  test("Cancel closes the name field without creating", () => {
    const { h, getByRole, queryByLabelText } = setup();
    fireEvent.click(getByRole("button", { name: "New folder" }));
    fireEvent.click(getByRole("button", { name: "Cancel" }));
    expect(queryByLabelText("Folder name")).toBeNull();
    expect(h.onCreate).not.toHaveBeenCalled();
  });

  test("shows free space, and the empty text when there are no subfolders", () => {
    const { getByText } = setup({ listing: { ...listing, rows: [] } });
    expect(getByText(/free$/)).toBeTruthy();
    expect(getByText("No folders here.")).toBeTruthy();
  });

  test("loading shows skeletons with a status label and no actions", () => {
    const { getByRole, queryByRole } = setup({ listing: undefined });
    expect(getByRole("status").getAttribute("aria-label")).toBe("Loading folders");
    expect(queryByRole("button", { name: "Choose this folder" })).toBeNull();
  });

  test("a refetch dims the list and blocks Choose", () => {
    const { getByRole } = setup({ loading: true });
    expect((getByRole("button", { name: "Choose this folder" }) as HTMLButtonElement).disabled).toBe(true);
  });

  test("error shows the sentence and Try again calls onRetry", () => {
    const onRetry = mock(() => {});
    const { getByRole, getByText } = setup({ error: true, onRetry });
    expect(getByRole("alert")).toBeTruthy();
    expect(getByText("Could not read that folder. Pick another.")).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("FolderPicker compact density", () => {
  test("compact marks the section and uses small buttons; a short list does not scroll", () => {
    const { container, getByRole } = setup({ density: "compact" });
    expect(container.querySelector("section")!.getAttribute("data-density")).toBe("compact");
    expect(getByRole("button", { name: "Choose this folder" }).getAttribute("data-size")).toBe("sm");
    expect(container.querySelector("ul")!.className).not.toContain("overflow-y-auto");
  });
  test("compact scrolls a list longer than six rows", () => {
    const rows = Array.from({ length: 8 }, (_, i) => ({ name: `f${i}`, path: `/data/maipai/f${i}`, writable: true }));
    const { container } = setup({ density: "compact", listing: { ...listing, rows } });
    expect(container.querySelector("ul")!.className).toContain("overflow-y-auto");
  });
  test("without onCreate there is no New folder button", () => {
    const { queryByRole } = setup({ onCreate: undefined });
    expect(queryByRole("button", { name: "New folder" })).toBeNull();
  });
  test("the default density is unchanged", () => {
    const { container, getByRole } = setup();
    expect(container.querySelector("section")!.getAttribute("data-density")).toBe("default");
    expect(getByRole("button", { name: "New folder" })).toBeTruthy();
    expect(container.querySelector("ul")!.className).not.toContain("overflow-y-auto");
  });
});
