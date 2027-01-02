"use client";

import {
  createContext,
  type PropsWithChildren,
  useContext,
  useState,
  type FC,
  isValidElement,
} from "react";
import {
  XIcon,
  PlusIcon,
  FileText,
  Loader2Icon,
  AlertCircleIcon,
  PencilIcon,
} from "lucide-react";
import {
  AttachmentPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  useAuiState,
  useAui,
  type CreateAttachment,
} from "@assistant-ui/react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogTrigger,
} from "./ui/dialog";
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "./ui/avatar";
import { i18n } from "@/kit/i18n";
import { TooltipIconButton } from "./tooltip-icon-button";
import { useAttachmentSrc } from "./hooks/use-attachment-src";
import { cn } from "cn";
import { imageEditRevealClass } from "./surfaces";
import { SafeImage } from "../primitives/SafeImage";

/** What the Edit action hands back for one picture. */
export interface ImageEditTarget {
  id: string;
  name: string;
  src: string;
}

/**
 * Optional context: when a host provides it, a picture attached to a MESSAGE
 * shows a small Edit button at its top-start corner (hover or keyboard focus on
 * a pointer device, always on touch). Without the provider nothing changes.
 */
export interface ImageEditContextValue {
  /** Default true. Return false to hide Edit for this picture. */
  canEdit?: (attachment: ImageEditTarget) => boolean;
  onEdit: (attachment: ImageEditTarget) => void;
  /** Accessible name and tooltip. Default "Edit picture". */
  label?: string;
  /** Keep Edit visible without hover or focus. Default false. */
  editAlwaysVisible?: boolean;
}

export const ImageEditContext = createContext<ImageEditContextValue | null>(
  null,
);

type AttachmentPreviewProps = {
  src: string;
};

const AttachmentPreview: FC<AttachmentPreviewProps> = ({ src }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  return (
    <SafeImage
      src={src}
      alt={i18n._({ id: "ui.Attachment preview", message: "Attachment preview" })}
      className={cn(
        "block h-auto max-h-[80vh] w-auto max-w-full rounded-sm object-contain transition-opacity duration-300 motion-reduce:transition-none",
        isLoaded
          ? "aui-attachment-preview-image-loaded opacity-100"
          : "aui-attachment-preview-image-loading opacity-0",
      )}
      onLoad={() => setIsLoaded(true)}
      onError={() => setIsLoaded(true)}
    />
  );
};

const AttachmentPreviewDialog: FC<PropsWithChildren> = ({ children }) => {
  const src = useAttachmentSrc();

  if (!src) return children;

  return (
    <Dialog>
      <DialogTrigger
        className="aui-attachment-preview-trigger cursor-zoom-in"
        asChild
      >
        {isValidElement(children) ? (
          children
        ) : (
          <button type="button">{children}</button>
        )}
      </DialogTrigger>
      <DialogContent className="aui-attachment-preview-dialog-content [&>button]:bg-foreground/60 [&>button]:hover:bg-foreground/80 [&_svg]:text-background p-2 sm:max-w-3xl [&>button]:rounded-full [&>button]:p-1 [&>button]:opacity-100 [&>button]:ring-0!">
        <DialogTitle className="aui-sr-only sr-only">
          {i18n._({ id: "ui.Image Attachment Preview", message: "Image Attachment Preview" })}
        </DialogTitle>
        <div className="aui-attachment-preview bg-background relative mx-auto flex max-h-[80dvh] w-full items-center justify-center overflow-hidden rounded-sm">
          <AttachmentPreview src={src} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

const AttachmentThumb: FC = () => {
  const src = useAttachmentSrc();

  return (
    <Avatar className="aui-attachment-tile-avatar h-full w-full rounded-none">
      <AvatarImage
        src={src}
        alt={i18n._({ id: "ui.Attachment preview", message: "Attachment preview" })}
        className="aui-attachment-tile-image rounded-none object-cover"
      />
      <AvatarFallback>
        <FileText className="aui-attachment-tile-fallback-icon text-muted-foreground/80 size-6 stroke-[1.5]" />
      </AvatarFallback>
    </Avatar>
  );
};

const AttachmentUI: FC<{ removeLabel?: ((name: string) => string) | undefined }> = ({ removeLabel }) => {
  const aui = useAui();
  const isComposer = aui.attachment.source !== "message";

  const isImage = useAuiState((s) => s.attachment.type === "image");
  const typeLabel = useAuiState((s) => {
    const type = s.attachment.type;
    switch (type) {
      case "image":
        return i18n._({ id: "ui.Image", message: "Image" });
      case "document":
        return i18n._({ id: "ui.Document", message: "Document" });
      case "file":
        return i18n._({ id: "ui.File", message: "File" });
      default:
        return type;
    }
  });

  const uploadState = useAuiState((s) =>
    s.attachment.status.type === "running"
      ? "uploading"
      : s.attachment.status.type === "incomplete" &&
          s.attachment.status.reason === "error"
        ? "error"
        : undefined,
  );
  const isUploading = uploadState === "uploading";
  const isError = uploadState === "error";

  const errorMessage = useAuiState((s) =>
    s.attachment.status.type === "incomplete" &&
    s.attachment.status.reason === "error"
      ? (s.attachment.status.message ?? i18n._({ id: "ui.Upload failed", message: "Upload failed" }))
      : undefined,
  );

  return (
    <TooltipProvider>
      <Tooltip>
        <AttachmentPrimitive.Root
          className={cn(
            "aui-attachment-root group/edit-tile relative",
            isComposer &&
              "animate-in fade-in-0 zoom-in-95 duration-200 motion-reduce:animate-none",
            isImage &&
              !isComposer &&
              "aui-attachment-root-message only:*:first:size-24",
          )}
        >
          <AttachmentPreviewDialog>
            <TooltipTrigger asChild>
              <div
                className={cn(
                  "aui-attachment-tile bg-muted hover:after:bg-foreground/10 focus-visible:ring-ring/50 relative size-14 cursor-pointer overflow-hidden rounded-[calc(var(--composer-radius,1rem)-var(--composer-padding,8px))] transition-transform outline-none after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-foreground/10 after:transition-colors after:ring-inset focus-visible:ring-1 active:scale-[0.96] motion-reduce:transition-none",
                  isError &&
                    "after:ring-destructive/60 dark:after:ring-destructive/60",
                )}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.click();
                  } else if (e.key === " ") {
                    e.preventDefault();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === " ") e.currentTarget.click();
                }}
                aria-label={
                  isError
                    ? i18n._({ id: "ui.{type} attachment, upload failed", message: "{type} attachment, upload failed", values: { type: typeLabel } })
                    : isUploading
                      ? i18n._({ id: "ui.{type} attachment, uploading", message: "{type} attachment, uploading", values: { type: typeLabel } })
                      : i18n._({ id: "ui.{type} attachment", message: "{type} attachment", values: { type: typeLabel } })
                }
              >
                <AttachmentThumb />
                {isUploading && (
                  <div
                    aria-hidden="true"
                    className="aui-attachment-tile-uploading bg-background/60 animate-in fade-in-0 absolute inset-0 flex items-center justify-center backdrop-blur-[2px] motion-reduce:animate-none"
                  >
                    <Loader2Icon className="text-muted-foreground size-4 animate-spin" />
                  </div>
                )}
                {isError && (
                  <div
                    aria-hidden="true"
                    className="aui-attachment-tile-error bg-background/70 animate-in fade-in-0 absolute inset-0 flex items-center justify-center backdrop-blur-[2px] motion-reduce:animate-none"
                  >
                    <AlertCircleIcon className="text-destructive size-4" />
                  </div>
                )}
              </div>
            </TooltipTrigger>
          </AttachmentPreviewDialog>
          {isComposer && <AttachmentRemove {...(removeLabel ? { removeLabel } : {})} />}
          {!isComposer && isImage && <AttachmentEdit />}
        </AttachmentPrimitive.Root>
        <TooltipContent side="top">
          <AttachmentPrimitive.Name />
          {errorMessage && (
            <p className="aui-attachment-error-message">{errorMessage}</p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

const AttachmentEdit: FC = () => {
  const edit = useContext(ImageEditContext);
  const src = useAttachmentSrc();
  const id = useAuiState((s) => s.attachment.id);
  const name = useAuiState((s) => s.attachment.name);
  if (!edit || !src) return null;
  const target: ImageEditTarget = { id, name, src };
  if (edit.canEdit && !edit.canEdit(target)) return null;
  const label = edit.label ?? i18n._({ id: "ui.Edit picture", message: "Edit picture" });
  return (
    <TooltipIconButton
      tooltip={label}
      side="top"
      data-image-edit="true"
      className={cn(
        "aui-attachment-tile-edit absolute start-1 top-1 z-10 size-5 rounded-full bg-background/70! text-foreground after:absolute after:inset-[min(0px,calc((100%-49px)/2))] hover:bg-background/90! hover:text-foreground! active:scale-[0.96]",
        edit.editAlwaysVisible ? "size-12" : "",
        edit.editAlwaysVisible ? "opacity-100" : imageEditRevealClass,
      )}
      onClick={(event) => {
        event.stopPropagation();
        event.preventDefault();
        edit.onEdit(target);
      }}
    >
      <PencilIcon aria-hidden className="aui-attachment-edit-icon size-3 stroke-[2.5]" />
    </TooltipIconButton>
  );
};

const AttachmentRemove: FC<{ removeLabel?: ((name: string) => string) | undefined }> = ({ removeLabel }) => {
  const name = useAuiState((s) => s.attachment.name);
  const label = removeLabel ? removeLabel(name) : name ? i18n._({ id: "ui.Remove {name}", message: "Remove {name}", values: { name } }) : i18n._({ id: "ui.Remove file", message: "Remove file" });
  return (
    <AttachmentPrimitive.Remove asChild>
      <TooltipIconButton
        tooltip={label}
        className="aui-attachment-tile-remove absolute end-1 top-1 size-5 rounded-full bg-background/70! text-foreground after:absolute after:inset-[min(0px,calc((100%-49px)/2))] hover:bg-background/90! hover:text-foreground! active:scale-[0.96] motion-reduce:transition-none"
        side="top"
      >
        <XIcon className="aui-attachment-remove-icon size-3 stroke-[2.5]" />
      </TooltipIconButton>
    </AttachmentPrimitive.Remove>
  );
};

/** A long paste travels as a text attachment: tagged in the sent words, drawn as a card in the composer and the bubble. */
const PASTE_ID = "paste-";
const PASTE_TAG = /<pasted-text>\n([\s\S]*?)\n<\/pasted-text>/g;
/** A paste that holds the closing tag itself keeps it apart with a zero-width space, removed again on reading. */
const wrapPaste = (text: string) => `<pasted-text>\n${text.replaceAll("</pasted-text>", "</pasted-text\u200b>")}\n</pasted-text>`;
const unwrapPaste = (inner: string) => inner.replaceAll("</pasted-text\u200b>", "</pasted-text>");

/** A paste this long becomes a card: 20 lines, or about a page of text. */
export const isLongPaste = (text: string): boolean => text.length >= 2000 || text.replace(/\n+$/, "").split("\n").length >= 20;

export function pastedTextAttachment(text: string): CreateAttachment & { id: string; content: { type: "text"; text: string }[] } {
  return {
    id: `${PASTE_ID}${Math.random().toString(36).slice(2, 10)}`,
    type: "document",
    name: "Pasted text.txt",
    contentType: "text/plain",
    content: [{ type: "text", text: wrapPaste(text.replace(/\r\n?/g, "\n")) }],
  };
}

/** A stored message split back into its typed words and its pastes, for a host that reloads history. */
export function readPastedText(message: string): { rest: string; pastes: { text: string; attachment: ReturnType<typeof pastedTextAttachment> }[] } {
  const pastes: { text: string; attachment: ReturnType<typeof pastedTextAttachment> }[] = [];
  const rest = message.replace(PASTE_TAG, (_match, inner: string) => {
    const text = unwrapPaste(inner);
    pastes.push({ text, attachment: pastedTextAttachment(text) });
    return "";
  });
  return pastes.length ? { rest: rest.replace(/\n{3,}/g, "\n\n").trim(), pastes } : { rest: message, pastes };
}

const PastedTextCard: FC<{ removeLabel?: ((name: string) => string) | undefined }> = ({ removeLabel }) => {
  const aui = useAui();
  const isComposer = aui.attachment.source !== "message";
  const raw = useAuiState((s) => s.attachment.content?.map((part) => (part.type === "text" ? part.text : "")).join("") ?? "");
  const text = readPastedText(raw).pastes[0]?.text ?? raw;
  const count = text.replace(/\n$/, "").split("\n").length;
  const title = i18n._({ id: "ui.Pasted text", message: "Pasted text" });
  const lines = count === 1 ? i18n._({ id: "ui.1 line", message: "1 line" }) : i18n._({ id: "ui.{count} lines", message: "{count} lines", values: { count } });
  return (
    <AttachmentPrimitive.Root className="aui-attachment-root relative shrink-0">
      <Dialog>
        <DialogTrigger asChild>
          <button
            type="button"
            data-slot="pasted-text-card"
            className="aui-pasted-text-card bg-muted text-foreground ring-foreground/10 hover:bg-muted/80 focus-visible:ring-ring/50 flex h-14 w-48 cursor-pointer items-center gap-2 rounded-[calc(var(--composer-radius,1rem)-var(--composer-padding,8px))] ps-3 pe-8 text-start ring-1 outline-none ring-inset focus-visible:ring-2"
          >
            <FileText aria-hidden className="text-muted-foreground size-5 shrink-0 stroke-[1.5]" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium">{title}</span>
              <span className="text-muted-foreground truncate text-xs">{lines}</span>
            </span>
          </button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
          <DialogTitle>{`${title}, ${lines}`}</DialogTitle>
          <pre data-slot="pasted-text-full" className="bg-muted text-foreground max-h-[70dvh] min-w-0 overflow-auto rounded-md p-3 text-start text-xs whitespace-pre-wrap wrap-break-word">{text}</pre>
        </DialogContent>
      </Dialog>
      {isComposer && <AttachmentRemove {...(removeLabel ? { removeLabel } : {})} />}
    </AttachmentPrimitive.Root>
  );
};

const AttachmentItem: FC<{ removeLabel?: ((name: string) => string) | undefined }> = (props) => {
  const pasted = useAuiState((s) => s.attachment.id.startsWith(PASTE_ID));
  return pasted ? <PastedTextCard {...props} /> : <AttachmentUI {...props} />;
};

export const UserMessageAttachments: FC = () => {
  return (
    <div className="aui-user-message-attachments-end col-span-full col-start-1 row-start-1 flex w-full flex-row justify-end gap-2">
      <MessagePrimitive.Attachments>
        {() => <AttachmentItem />}
      </MessagePrimitive.Attachments>
    </div>
  );
};

/** `removeLabel` names each tile's remove button from its file name (default "Remove {name}"). */
export const ComposerAttachments: FC<{ removeLabel?: ((name: string) => string) | undefined }> = ({ removeLabel }) => {
  return (
    <div className="aui-composer-attachments flex w-full flex-row items-center gap-2 overflow-x-auto overflow-y-hidden empty:hidden">
      <ComposerPrimitive.Attachments>
        {() => <AttachmentItem {...(removeLabel ? { removeLabel } : {})} />}
      </ComposerPrimitive.Attachments>
    </div>
  );
};

export const ComposerAddAttachment: FC = () => {
  return (
    <ComposerPrimitive.AddAttachment asChild>
      <TooltipIconButton
        tooltip={i18n._({ id: "ui.Add Attachment", message: "Add Attachment" })}
        side="bottom"
        variant="ghost"
        size="icon"
        className="aui-composer-add-attachment text-muted-foreground hover:text-foreground hover:bg-muted-foreground/15 dark:border-muted-foreground/15 dark:hover:bg-muted-foreground/30 size-7 rounded-full active:scale-[0.96] motion-reduce:transition-none"
        aria-label={i18n._({ id: "ui.Add Attachment", message: "Add Attachment" })}
      >
        <PlusIcon className="aui-attachment-add-icon size-4" />
      </TooltipIconButton>
    </ComposerPrimitive.AddAttachment>
  );
};
