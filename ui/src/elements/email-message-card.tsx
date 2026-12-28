"use client";

import { Button } from "../ui/button";

export type EmailMessageAction = "reply" | "draft" | "archive" | "vip" | "add_contact" | "unsubscribe";
export type EmailMessageCardProps = {
  messageId: string; accountId: string; senderName: string; senderAddress: string;
  subject: string; date: string; preview: string; providerKind: string;
  messageIdHeader?: string; originalLink?: string; actions?: EmailMessageAction[];
  onView?: (messageId: string, accountId: string) => void;
  onAction?: (messageId: string, action: EmailMessageAction, accountId: string) => void;
};

const labels: Record<EmailMessageAction, string> = { reply: "Reply", draft: "Draft", archive: "Archive", vip: "VIP", add_contact: "Add contact", unsubscribe: "Unsubscribe" };

export function EmailMessageCard({ messageId, accountId, senderName, senderAddress, subject, date, preview, originalLink, actions = [], onView, onAction }: EmailMessageCardProps) {
  return (
    <article data-slot="email-message-card" className="bg-background border border-border/60 dark:bg-popover flex w-full max-w-md flex-col gap-3 rounded-2xl p-4">
      <header className="min-w-0">
        <h3 className="truncate text-base font-semibold">{subject}</h3>
        <p className="text-muted-foreground truncate text-sm">{senderName ? `${senderName} <${senderAddress}>` : senderAddress}</p>
        <time className="text-muted-foreground text-xs" dateTime={date}>{new Date(date).toLocaleString()}</time>
      </header>
      <p className="text-sm leading-relaxed">{preview}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={() => onView?.(messageId, accountId)}>View in Home</Button>
        {originalLink ? <a className="text-primary text-sm underline underline-offset-4" href={originalLink} target="_blank" rel="noreferrer">Open original</a> : null}
        {actions.map((action) => <Button key={action} type="button" size="sm" variant="outline" onClick={() => onAction?.(messageId, action, accountId)}>{labels[action]}</Button>)}
      </div>
    </article>
  );
}
