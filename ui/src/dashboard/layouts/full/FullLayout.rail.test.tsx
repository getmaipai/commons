import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import FullLayout from "./FullLayout";
import { TooltipProvider } from "../../components/ui/tooltip";
import AppRail, { isRailItemActive, railHref } from "./vertical/rail/AppRail";
import RailProfileMenu from "./vertical/rail/RailProfileMenu";
import { useHeaderExtra } from "./vertical/header/HeaderExtraContext";

afterEach(cleanup);

function Titled() {
  useHeaderExtra(PageTitle);
  return <div>Page</div>;
}
function PageTitle() {
  return <span>Settings</span>;
}
function PageActions() { return <button type="button">App action</button>; }
function TitledWithActions() { useHeaderExtra(PageTitle, PageActions); return <Link to="/plain">Leave page</Link>; }

function renderRail(path: string, profile = <RailProfileMenu displayName="Sage Willow" subtitle="Owner" helpHref="/help" onLogout={() => {}} />) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <TooltipProvider>
        <Routes>
          <Route element={<FullLayout rail railProfile={profile} />}>
            <Route path="/" element={<div>Home</div>} />
            <Route path="/chat" element={<div>Chat</div>} />
            <Route path="/settings" element={<Titled />} />
          </Route>
        </Routes>
      </TooltipProvider>
    </MemoryRouter>,
  );
}

describe("RAIL-01 app rail", () => {
  test("rail header defaults to solid and supports glass-on-scroll and over-art", () => {
    const baseline = renderRail("/settings");
    const header = baseline.container.querySelector('[data-slot="rail-page-header"]')!;
    expect(header.className).toContain("border-b border-border");
    baseline.unmount();
    const view = render(<MemoryRouter initialEntries={["/settings"]}><TooltipProvider><Routes><Route element={<FullLayout rail headerSurface="glass-on-scroll" headerOverArt />}><Route path="/settings" element={<Titled />} /></Route></Routes></TooltipProvider></MemoryRouter>);
    const glassHeader = view.container.querySelector('[data-slot="rail-page-header"]')!;
    expect(glassHeader.className).toContain("-mb-[var(--header-h)]");
    expect(glassHeader.className).not.toContain("border-b");
    Object.defineProperty(window, "scrollY", { configurable: true, value: 10 });
    fireEvent.scroll(window);
    expect(glassHeader.getAttribute("data-scrolled")).toBe("true");
    expect(glassHeader.className).toContain("backdrop-blur-[var(--glass-blur)]");
  });
  test("shell rail renders data-tour when tourId is set; renders no data-tour attribute otherwise", () => {
    const view = render(<MemoryRouter><TooltipProvider><AppRail tourId="shell.rail" /></TooltipProvider></MemoryRouter>);
    expect(view.getByRole("navigation", { name: "Primary navigation" }).getAttribute("data-tour")).toBe("shell.rail");
    cleanup();
    const plain = render(<MemoryRouter><TooltipProvider><AppRail /></TooltipProvider></MemoryRouter>);
    expect(plain.getByRole("navigation", { name: "Primary navigation" }).hasAttribute("data-tour")).toBe(false);
  });

  test("FullLayout passes rail and per-item tour ids to AppRail", () => {
    const view = render(
      <MemoryRouter><TooltipProvider><Routes>
        <Route element={<FullLayout rail railTourId="shell.rail" railItemTourId={(item) => item.name === "Chat" ? "rail.chat" : undefined} />}>
          <Route path="/" element={<div>Home</div>} />
        </Route>
      </Routes></TooltipProvider></MemoryRouter>,
    );
    expect(view.getByRole("navigation", { name: "Primary navigation" }).getAttribute("data-tour")).toBe("shell.rail");
    expect(view.getByRole("link", { name: "Chat" }).getAttribute("data-tour")).toBe("rail.chat");
  });

  test("FullLayout passes grouped rail state and keeps the workspace beside its animated width", () => {
    const onExpandedChange = () => {};
    const items = [{ id: "one", label: "One", icon: "house", href: "/", group: "main" }];
    const view = render(<MemoryRouter><TooltipProvider><Routes><Route element={<FullLayout rail={{ items, groups: [{ id: "main", label: "Main" }], expanded: false, onExpandedChange, autoCollapse: false }} />}><Route path="/" element={<div>Home</div>} /></Route></Routes></TooltipProvider></MemoryRouter>);
    const nav = view.container.querySelector('[data-slot="app-rail"]')!;
    expect(view.getByRole("link", { name: "One" })).toBeTruthy();
    expect(nav.getAttribute("style")).toContain("var(--rail-width, 56px)");
    expect(view.container.querySelector('[data-slot="rail-workspace"]')).toBeTruthy();
    view.rerender(<MemoryRouter><TooltipProvider><Routes><Route element={<FullLayout rail={{ items, groups: [{ id: "main", label: "Main" }], expanded: true, onExpandedChange, autoCollapse: false }} />}><Route path="/" element={<div>Home</div>} /></Route></Routes></TooltipProvider></MemoryRouter>);
    expect(view.container.querySelector('[data-slot="app-rail"]')?.getAttribute("style")).toContain("240px");
    expect(view.container.querySelector('[data-slot="rail-workspace"]')).toBeTruthy();
  });

  test("a 56px rail with each app named, the current one marked, Search and the profile at the foot", () => {
    const view = renderRail("/chat");
    const rail = view.getByRole("navigation", { name: "Primary navigation" });
    expect(rail.className).toContain("w-[var(--rail-width,56px)]");
    for (const name of ["Home", "Chat", "Library", "Family"]) expect(view.getByRole("link", { name })).toBeTruthy();
    expect(view.getByRole("link", { name: "Chat" }).getAttribute("aria-current")).toBe("page");
    expect(view.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBeNull();
    expect(view.getByRole("button", { name: "Search" })).toBeTruthy();
    expect(view.getByRole("button", { name: "Open profile menu for Sage Willow" })).toBeTruthy();
  });

  // Owner, 2026-10-06: "replace the upper left logo with the home button".
  test("the brand mark is the one Home destination, at the top, selected on Home", () => {
    const view = renderRail("/");
    expect(view.getAllByRole("link", { name: "Home" })).toHaveLength(1);
    const home = view.getByRole("link", { name: "Home" });
    expect(home.getAttribute("data-slot")).toBe("app-rail-home");
    expect(home.getAttribute("aria-current")).toBe("page");
    expect(home.querySelector("img")).not.toBeNull();
    const first = view.getByRole("navigation", { name: "Primary navigation" }).querySelector("a");
    expect(first === home).toBe(true);
    expect(view.container.querySelectorAll('[data-slot="app-rail-item"]')).toHaveLength(3);
  });

  // Owner, 2026-10-06: "clicking anything in the left rail flashes the
  // entire app". The rail linked to /next/..., which the host redirects,
  // remounting its whole shell; it links to the bare path now.
  test("rail links go straight to the app's own path, never the /next redirect", () => {
    const view = renderRail("/chat");
    const hrefs = [...view.getByRole("navigation", { name: "Primary navigation" }).querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/", "/chat", "/files", "/people"]);
    expect(railHref("/next")).toBe("/");
    expect(railHref("/next/chat")).toBe("/chat");
    expect(railHref("/nextcloud")).toBe("/nextcloud");
  });

  test("host fixed destinations follow Chat, are active links, and never enter the pin launcher", async () => {
    const destinations = [{ name: "Media", url: "/media", icon: "film" }];
    const view = render(
      <MemoryRouter initialEntries={["/media/library"]}>
        <TooltipProvider><Routes>
          <Route element={<FullLayout rail railCoreDestinations={destinations} railApps={[{ name: "Notes", url: "/apps/notes", icon: "layout-grid", pinned: false }]} />}>
            <Route path="/media/*" element={<div>Media</div>} />
          </Route>
        </Routes></TooltipProvider>
      </MemoryRouter>,
    );
    const media = view.getByRole("link", { name: "Media" });
    expect(media.getAttribute("href")).toBe("/media");
    expect(media.getAttribute("aria-current")).toBe("page");
    const links = [...view.getByRole("navigation", { name: "Primary navigation" }).querySelectorAll("a")].map((link) => link.getAttribute("aria-label"));
    expect(links.slice(0, 4)).toEqual(["Home", "Chat", "Media", "Library"]);
    expect(media.getAttribute("data-slot")).toBe("app-rail-core-destination");
    fireEvent.click(view.getByRole("button", { name: "All apps" }));
    expect(view.queryByRole("button", { name: /Pin Media/ })).toBeNull();
    expect(await waitFor(() => view.getByRole("link", { name: "Notes" }))).toBeTruthy();
  });

  test("a nested path keeps its app selected; Home matches only itself", () => {
    expect(isRailItemActive("/people/abc", "/next/people")).toBe(true);
    expect(isRailItemActive("/chat", "/next")).toBe(false);
    expect(isRailItemActive("/", "/next")).toBe(true);
  });

  test("a host can keep a selected app while the route is in Settings", () => {
    const view = render(
      <MemoryRouter initialEntries={["/settings/account/profile"]}>
        <TooltipProvider>
          <Routes>
            <Route element={<FullLayout rail activeAppHref="/chat" />}>
              <Route path="/settings/*" element={<div>Settings</div>} />
            </Route>
          </Routes>
        </TooltipProvider>
      </MemoryRouter>,
    );
    expect(view.getByRole("link", { name: "Chat" }).getAttribute("aria-current")).toBe("page");
    expect(view.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBeNull();
  });

  test("the page header renders only when a page places content in it", () => {
    expect(renderRail("/chat").container.querySelector("header")).toBeNull();
    cleanup();
    expect(renderRail("/settings").container.querySelector('header[data-slot="rail-page-header"]')?.textContent).toBe("Settings");
  });

  test("the profile menu names the person and lists the utility rows with their state", async () => {
    const onIncognito: boolean[] = [];
    const view = renderRail(
      "/chat",
      <RailProfileMenu
        displayName="Sage Willow"
        subtitle="Owner"
        notifications={{ count: 2, onOpen: () => {} }}
        status={{ label: "Degraded", level: "degraded", href: "/status" }}
        incognito={{ on: false, onChange: (on) => onIncognito.push(on) }}
        helpHref="/help"
        onLogout={() => {}}
      />,
    );
    const trigger = view.getByRole("button", { name: /Open profile menu for Sage Willow \(2 notifications, System: degraded\)/ });
    expect(view.container.querySelector('[data-slot="rail-profile-badge"]')?.textContent).toBe("2");
    fireEvent.click(trigger);
    await waitFor(() => expect(view.getByRole("menuitem", { name: /Notifications/ })).toBeTruthy());
    expect(view.getByRole("menuitem", { name: /System status/ }).textContent).toContain("Degraded");
    expect(view.getByRole("menuitem", { name: /Settings/ })).toBeTruthy();
    expect(view.getByRole("menuitem", { name: /Help/ })).toBeTruthy();
    expect(view.getByRole("menuitem", { name: /Log out/ })).toBeTruthy();
    const incognito = view.getByRole("menuitem", { name: /Incognito/ });
    expect(incognito.textContent).toContain("Off");
    fireEvent.click(incognito);
    expect(onIncognito).toEqual([true]);
  });

  test("a status problem alone shows the attention dot, not a count", () => {
    const view = renderRail("/chat", <RailProfileMenu displayName="Sage" status={{ label: "Something is down", level: "offline", href: "/status" }} />);
    expect(view.container.querySelector('[data-slot="rail-profile-dot"]')).not.toBeNull();
    expect(view.container.querySelector('[data-slot="rail-profile-badge"]')).toBeNull();
  });

  // Owner, 2026-10-06: a status indicator in the rail. Calm: no dot when
  // all is well, amber when degraded, red only when down; the count badge
  // stays for notifications and both can show at once.
  test("the avatar's status dot is calm when all is well and names the system state", () => {
    const at = (level: "online" | "maintenance" | "degraded" | "offline", count = 0) => {
      cleanup();
      const view = renderRail("/chat", <RailProfileMenu displayName="Sage" notifications={{ count, onOpen: () => {} }} status={{ label: "x", level, href: "/status" }} />);
      const dot = view.container.querySelector('[data-slot="rail-profile-dot"]');
      const trigger = view.container.querySelector('[data-slot="rail-profile-trigger"]');
      return { dot, label: trigger?.getAttribute("aria-label"), badge: view.container.querySelector('[data-slot="rail-profile-badge"]') };
    };
    expect(at("online").dot).toBeNull();
    expect(at("online").label).toBe("Open profile menu for Sage (System: all good)");
    expect(at("maintenance").dot).toBeNull();
    const degraded = at("degraded");
    expect(degraded.dot?.getAttribute("data-level")).toBe("degraded");
    expect(degraded.dot?.className).toContain("--status-warning");
    expect(degraded.dot?.className).toContain("bottom-0");
    const down = at("offline", 3);
    expect(down.dot?.className).toContain("--status-error");
    expect(down.badge?.textContent).toBe("3");
    expect(down.label).toBe("Open profile menu for Sage (3 notifications, System: down)");
  });
});

describe("LEFTNAV-APPS-01 pinned apps and the launcher", () => {
  const app = (id: string, pinned: boolean, name = id[0]!.toUpperCase() + id.slice(1)) => ({ name, url: `/apps/${id}`, icon: id === "weather" ? "cloud-sun" : "layout-grid", pinned });
  function renderApps(path: string, apps: ReturnType<typeof app>[], onToggle = (_u: string, _p: boolean) => {}) {
    return render(
      <MemoryRouter initialEntries={[path]}>
        <TooltipProvider><AppRail apps={apps} onTogglePin={onToggle} /></TooltipProvider>
      </MemoryRouter>,
    );
  }

  test("without apps the rail has no pinned section and no launcher", () => {
    const view = render(<MemoryRouter><TooltipProvider><AppRail /></TooltipProvider></MemoryRouter>);
    expect(view.container.querySelector('[data-slot="app-rail-apps"]')).toBeNull();
    expect(view.queryByRole("button", { name: "All apps" })).toBeNull();
  });

  test("a pinned app is a named link in the rail and the open one is marked", () => {
    const view = renderApps("/apps/weather", [app("weather", true), app("notes", false)]);
    const link = view.getByRole("link", { name: "Weather" });
    expect(link.getAttribute("href")).toBe("/apps/weather");
    expect(link.getAttribute("aria-current")).toBe("page");
    expect(link.hasAttribute("data-active")).toBe(true);
    expect(view.queryByRole("link", { name: "Notes" })).toBeNull();
  });

  test("all pinned apps draw in the rail", () => {
    const apps = Array.from({ length: 8 }, (_, i) => app(`app${i}`, true));
    const view = renderApps("/", apps);
    expect(view.container.querySelectorAll('[data-slot="app-rail-app"]').length).toBe(8);
  });

  test("the launcher lists every app and pins or unpins one", async () => {
    const calls: Array<[string, boolean]> = [];
    const view = renderApps("/", [app("weather", true), app("notes", false)], (url, pinned) => calls.push([url, pinned]));
    fireEvent.click(view.getByRole("button", { name: "All apps" }));
    await waitFor(() => view.getByRole("button", { name: "Pin Notes to the rail" }));
    fireEvent.click(view.getByRole("button", { name: "Pin Notes to the rail" }));
    fireEvent.click(view.getByRole("button", { name: "Unpin Weather from the rail" }));
    expect(calls).toEqual([["/apps/notes", true], ["/apps/weather", false]]);
  });

  test("with allAppsHref the grid button is an All apps link to that page, not a popover, and is marked on it", () => {
    const apps = [app("weather", true), app("notes", false)];
    const at = (path: string) => render(<MemoryRouter initialEntries={[path]}><TooltipProvider><AppRail apps={apps} allAppsHref="/all-apps" /></TooltipProvider></MemoryRouter>);
    const away = at("/apps/weather");
    const link = away.getByRole("link", { name: "All apps" });
    expect(link.getAttribute("href")).toBe("/all-apps");
    expect(link.getAttribute("aria-current")).toBeNull();
    expect(away.queryByRole("button", { name: "All apps" })).toBeNull();
    cleanup();
    expect(at("/all-apps").getByRole("link", { name: "All apps" }).getAttribute("aria-current")).toBe("page");
  });

  test("an app can be pinned when six are already pinned", async () => {
    const apps = [...Array.from({ length: 6 }, (_, i) => app(`app${i}`, true)), app("extra", false)];
    const view = renderApps("/", apps);
    fireEvent.click(view.getByRole("button", { name: "All apps" }));
    const pin = await waitFor(() => view.getByRole("button", { name: /Pin Extra to the rail/ }));
    expect((pin as HTMLButtonElement).disabled).toBe(false);
  });
});

describe("rail layout top-right slot", () => {
  test("draws the host's top-right control once and leaves room for it in the title bar", () => {
    const view = render(
      <MemoryRouter initialEntries={["/x"]}>
        <TooltipProvider>
          <Routes>
            <Route element={<FullLayout rail topRight={<button type="button">Ambient</button>} />}>
              <Route path="x" element={<Titled />} />
            </Route>
          </Routes>
        </TooltipProvider>
      </MemoryRouter>,
    );
    expect(view.getAllByText("Ambient")).toHaveLength(1);
    expect(view.container.querySelector('[data-slot="rail-top-right"]')).toBeTruthy();
    expect(view.container.querySelector('[data-slot="rail-page-header"]')?.className).toContain("pe-16");
  });

  test("draws nothing extra without the slot", () => {
    const view = renderRail("/x");
    expect(view.container.querySelector('[data-slot="rail-top-right"]')).toBeNull();
  });
});

describe("rail layout right pane slot", () => {
  test("draws the host's right pane beside the workspace, and nothing without it", () => {
    const view = render(
      <MemoryRouter initialEntries={["/x"]}>
        <TooltipProvider>
          <Routes>
            <Route element={<FullLayout rail rightPane={<aside>Pane</aside>} />}>
              <Route path="x" element={<Titled />} />
            </Route>
          </Routes>
        </TooltipProvider>
      </MemoryRouter>,
    );
    expect(view.getByText("Pane").closest('[data-slot="rail-right-pane"]')?.className).toContain("z-40");
    expect(view.container.querySelector('[data-slot="rail-workspace"]')?.nextElementSibling?.getAttribute("data-slot")).toBe("rail-right-pane");
    cleanup();
    expect(renderRail("/x").container.querySelector('[data-slot="rail-right-pane"]')).toBeNull();
  });
});

describe("rail layout top-right band", () => {
  test("renders Left, Right, and topRight in order, then clears both slots on unmount", () => {
    const view = render(
      <MemoryRouter initialEntries={["/with"]}>
        <TooltipProvider><Routes>
          <Route element={<FullLayout rail topRightBand fallbackTitle="Home" topRight={<button type="button">Ambient</button>} />}>
            <Route path="with" element={<TitledWithActions />} />
            <Route path="plain" element={<div>Plain page</div>} />
          </Route>
        </Routes></TooltipProvider>
      </MemoryRouter>,
    );
    const title = view.getByText("Settings");
    const action = view.getByText("App action");
    const ambient = view.getByText("Ambient");
    expect(title.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(action.compareDocumentPosition(ambient) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(view.getByText("Leave page"));
    expect(view.queryByText("App action")).toBeNull();
    expect(view.queryByText("Settings")).toBeNull();
    expect(view.getByText("Home").getAttribute("data-slot")).toBe("rail-fallback-title");
  });

  test("fallback title appears only when there is no Left slot", () => {
    const view = renderRail("/settings");
    expect(view.getByText("Settings")).toBeTruthy();
    expect(view.container.querySelector('[data-slot="rail-fallback-title"]')).toBeNull();
  });

  test("topRightBand draws the title bar on a page with no header of its own and puts the control at its end", () => {
    const view = render(
      <MemoryRouter initialEntries={["/plain"]}>
        <TooltipProvider>
          <Routes>
            <Route element={<FullLayout rail topRightBand topRight={<button type="button">Ambient</button>} />}>
              <Route path="plain" element={<div>Plain page</div>} />
            </Route>
          </Routes>
        </TooltipProvider>
      </MemoryRouter>,
    );
    const header = view.container.querySelector('[data-slot="rail-page-header"]');
    expect(header).toBeTruthy();
    expect(header?.querySelector('[data-slot="rail-top-right"]')?.textContent).toBe("Ambient");
    expect(view.getAllByText("Ambient")).toHaveLength(1);
  });

  test("without topRightBand the control floats and a page with no header gets no bar", () => {
    const view = render(
      <MemoryRouter initialEntries={["/plain"]}>
        <TooltipProvider>
          <Routes>
            <Route element={<FullLayout rail topRight={<button type="button">Ambient</button>} />}>
              <Route path="plain" element={<div>Plain page</div>} />
            </Route>
          </Routes>
        </TooltipProvider>
      </MemoryRouter>,
    );
    expect(view.container.querySelector('[data-slot="rail-page-header"]')).toBeNull();
    expect(view.container.querySelector('[data-slot="rail-top-right"]')).toBeTruthy();
  });
});
