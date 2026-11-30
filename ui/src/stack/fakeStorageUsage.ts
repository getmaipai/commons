// STORAGE-USAGE-01. A realistic `GET /stack/v1/storage/usage` answer for tests and screenshots: this computer, one plugged-in backup drive, one unplugged.
import type { StackStorageUsage } from "./StackClient";

const GB = 1024 ** 3;
export const fakeStorageUsage: StackStorageUsage = {
  sampled_at: "2026-11-30T10:00:00.000Z",
  drives: [
    { id: "main", label: "This computer", root_path: "/", connected: true, total_bytes: 1000 * GB, free_bytes: 380 * GB, used_bytes: 620 * GB, model_bytes: 210 * GB, parts: [
      { kind: "models", label: "Models", bytes: 210 * GB, items: [{ id: "chat", label: "Chat", bytes: 120 * GB }, { id: "image", label: "Pictures", bytes: 60 * GB }, { id: "tts", label: "Voice out", bytes: 30 * GB }] },
      { kind: "styles", label: "Styles", bytes: 8 * GB },
      { kind: "engines", label: "Engines", bytes: 14 * GB },
      { kind: "stack_data", label: "Stack data", bytes: 3 * GB },
      { kind: "other", label: "Everything else", bytes: 385 * GB },
    ] },
    { id: "backup", label: "Backup drive", root_path: "/Volumes/Backup", connected: true, total_bytes: 2000 * GB, free_bytes: 1500 * GB, used_bytes: 500 * GB, model_bytes: 90 * GB, parts: [
      { kind: "models", label: "Models", bytes: 90 * GB, items: [{ id: "music", label: "Music", bytes: 90 * GB }] },
      { kind: "other", label: "Everything else", bytes: 410 * GB },
    ] },
    { id: "offline", label: "Travel drive", root_path: "/Volumes/Travel", connected: false, total_bytes: 0, free_bytes: 0, used_bytes: 0, model_bytes: 0, parts: [] },
  ],
  totals: { total_bytes: 3000 * GB, free_bytes: 1880 * GB, used_bytes: 1120 * GB, model_bytes: 300 * GB, other_bytes: 820 * GB },
};
