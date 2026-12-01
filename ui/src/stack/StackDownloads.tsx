// DOWNLOADS-01. The Downloads panel (shown on the AI and models page) and the small chip every page can show while a download runs. Both take a
// `StackClient` like `StackModelsPage`; neither draws anything when the host has no `downloads` or nothing is downloading. Each row: the file,
// bytes done of total, speed, time left, Pause or Resume, and Stop. The Stack says what Pause means: the part already downloaded is kept and
// Resume continues from it; Stop removes it. Engine downloads cannot be paused, so they show Stop only.
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Progress } from "@/kit/ui/progress";
import { getIcon } from "@/kit/icons";
import { i18n } from "@/kit/i18n";
import type { StackClient, StackDownload } from "./StackClient";
import { Pill } from "./StackParts";
import { chipText, sizeText, speedText, timeLeftText } from "./downloadWords";
import { useStackDownloads } from "./useStackDownloads";
import type { StackDownloadsState } from "./useStackDownloads";

const DownloadIcon = getIcon("download");
const PauseIcon = getIcon("pause");
const PlayIcon = getIcon("play");
const StopIcon = getIcon("square");

function Row({ row, state, readOnly }: { row: StackDownload; state: StackDownloadsState; readOnly: boolean }) {
  const busy = state.busy.has(row.id);
  const paused = row.state === "paused";
  const details = [sizeText(row), speedText(row), timeLeftText(row)].filter(Boolean);
  return (
    <li>
      <Card className="gap-2 p-3" data-testid={`download-${row.id}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <span className="min-w-0 flex-1 font-medium break-all">{row.label}</span>
          {!readOnly && <span className="flex shrink-0 gap-2">
            {row.canPause && (paused
              ? <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => { void state.act("resume", row.id); }} aria-label={i18n._({ id: "ui.Resume {name}", message: "Resume {name}", values: { name: row.label } })}><PlayIcon aria-hidden="true" className="size-4" />{i18n._({ id: "ui.Resume", message: "Resume" })}</Button>
              : <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => { void state.act("pause", row.id); }} aria-label={i18n._({ id: "ui.Pause {name}", message: "Pause {name}", values: { name: row.label } })}><PauseIcon aria-hidden="true" className="size-4" />{i18n._({ id: "ui.Pause", message: "Pause" })}</Button>)}
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => { void state.act("stop", row.id); }} aria-label={i18n._({ id: "ui.Stop {name}", message: "Stop {name}", values: { name: row.label } })}><StopIcon aria-hidden="true" className="size-4" />{i18n._({ id: "ui.Stop", message: "Stop" })}</Button>
          </span>}
        </div>
        <Progress value={row.percent} aria-label={i18n._({ id: "ui.{name} is {percent}% downloaded", message: "{name} is {percent}% downloaded", values: { name: row.label, percent: row.percent } })} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {paused && <Pill tone="warn">{i18n._({ id: "ui.Paused", message: "Paused" })}</Pill>}
          {row.state === "stalled" && <Pill tone="warn">{i18n._({ id: "ui.Trying again", message: "Trying again" })}</Pill>}
          {details.map((d) => <span key={d}>{d}</span>)}
        </div>
        {row.state === "stalled" && row.status && <p className="text-sm text-muted-foreground break-words">{row.status}</p>}
        {paused && <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.What is downloaded so far is kept. Resume continues from there.", message: "What is downloaded so far is kept. Resume continues from there." })}</p>}
        {!row.canPause && !readOnly && <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.This download cannot be paused. Stop removes it, and you can start it again later.", message: "This download cannot be paused. Stop removes it, and you can start it again later." })}</p>}
      </Card>
    </li>
  );
}

export function StackDownloads({ client, pollMs, emptyText, readOnly }: { client: StackClient; pollMs?: number; /** A sentence from the host when this person may look but not pause or stop (Home's per-person rule); the buttons are not drawn. */ readOnly?: string; /** Said when nothing is downloading. Without it the section is not drawn when idle. */ emptyText?: string }) {
  const state = useStackDownloads(client, pollMs);
  if (!client.downloads) return null;
  if (state.rows.length === 0 && !state.error && !emptyText) return null;
  return (
    <section aria-labelledby="stack-downloads-title" className="flex flex-col gap-2" data-testid="stack-downloads">
      <h3 id="stack-downloads-title" className="flex items-center gap-2 text-base font-semibold"><DownloadIcon aria-hidden="true" className="size-4" />{i18n._({ id: "ui.Downloads", message: "Downloads" })}</h3>
      {readOnly && <p className="text-sm text-muted-foreground">{readOnly}</p>}
      {state.error && <p role="alert" className="text-sm text-[color:var(--status-error)]">{state.error}</p>}
      {state.rows.length === 0 && !state.error && emptyText && <p role="status" className="rounded-2xl border border-dashed p-6 text-center text-muted-foreground">{emptyText}</p>}
      <ul className="flex flex-col gap-2" aria-label={i18n._({ id: "ui.Downloads in progress", message: "Downloads in progress" })}>
        {state.rows.map((row) => <Row key={row.id} row={row} state={state} readOnly={!!readOnly} />)}
      </ul>
    </section>
  );
}

/** "Downloading 2 of 3, 41%". Renders nothing when no download is open. `onOpen` lets the host take the person to the Downloads panel. */
export function StackDownloadsChip({ client, pollMs, onOpen }: { client: StackClient; pollMs?: number; onOpen?: () => void }) {
  const { rows } = useStackDownloads(client, pollMs);
  if (!client.downloads || rows.length === 0) return null;
  const text = chipText(rows);
  const body = <><DownloadIcon aria-hidden="true" className="size-3.5" />{text}</>;
  const cls = "inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--primary)_12%,transparent)] px-3 py-1 text-xs font-medium text-[color-mix(in_oklab,var(--primary)_60%,var(--foreground))] ring-1 ring-[color:color-mix(in_oklab,var(--primary)_36%,transparent)]";
  return onOpen
    ? <button type="button" onClick={onOpen} className={cls} data-testid="stack-downloads-chip">{body}</button>
    : <span role="status" className={cls} data-testid="stack-downloads-chip">{body}</span>;
}

/** The Downloads screen (spec screen `downloads`): the panel with a title and a sentence for when nothing is downloading. Home mounts this same page. */
export function StackDownloadsPage({ client, pollMs, className, readOnly }: { client: StackClient; pollMs?: number; className?: string; /** See `StackDownloads`. */ readOnly?: string }) {
  return (
    <div className={className ?? "flex flex-col gap-4"} data-testid="stack-downloads-page">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">{i18n._({ id: "ui.Downloads", message: "Downloads" })}</h2>
        <p className="text-muted-foreground">{i18n._({ id: "ui.Models and engines being downloaded to this computer. Pause keeps what is already downloaded; Stop removes it.", message: "Models and engines being downloaded to this computer. Pause keeps what is already downloaded; Stop removes it." })}</p>
      </header>
      <StackDownloads client={client} {...(pollMs === undefined ? {} : { pollMs })} {...(readOnly ? { readOnly } : {})} emptyText={i18n._({ id: "ui.Nothing is downloading right now.", message: "Nothing is downloading right now." })} />
    </div>
  );
}
