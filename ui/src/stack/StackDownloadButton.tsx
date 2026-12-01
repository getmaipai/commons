// DOWNLOAD-BUTTON-01. The Download button on a feature card and on the feature panel: starts the model the feature would use through the same
// install call as the Models tab, says so, and tells the Downloads panel at once. Draws nothing when nothing needs downloading.
import { Button } from "@/kit/ui/button";
import { getIcon } from "@/kit/icons";
import { i18n } from "@/kit/i18n";
import type { StackChoiceCategory } from "./StackClient";
import type { Notice } from "./StackParts";
import { downloadTarget } from "./stackLogic";
import { gb } from "./stackWords";
import type { StackChoicesState } from "./useStackChoices";
import { pokeDownloads } from "./useStackDownloads";

const DownloadIcon = getIcon("download");

export function StackDownloadButton({ category, state, locked, onNotice, size = "sm" }: { category: StackChoiceCategory; state: StackChoicesState; locked?: boolean; onNotice: (notice: Notice) => void; size?: "sm" | "default" }) {
  const target = downloadTarget(category);
  if (!target || locked) return null;
  const busy = state.busy.has(`install:${target.id}`);
  return (
    <Button type="button" size={size} disabled={busy} data-testid={`download-${category.id}`}
      aria-label={i18n._({ id: "ui.Download {model} ({size})", message: "Download {model} ({size})", values: { model: target.label, size: gb(target.size_bytes) } })}
      onClick={() => {
        void state.install(target.id).then((outcome) => {
          onNotice(outcome.ok
            ? { kind: "ok", text: outcome.value.already_installed ? i18n._({ id: "ui.That model is already installed.", message: "That model is already installed." }) : i18n._({ id: "ui.Downloading {model}. This can take a while; its status changes when it is ready.", message: "Downloading {model}. This can take a while; its status changes when it is ready.", values: { model: target.label } }) }
            : { kind: "error", text: outcome.message });
          pokeDownloads();
        });
      }}>
      <DownloadIcon aria-hidden="true" />{i18n._({ id: "ui.Download", message: "Download" })}
    </Button>
  );
}
