import type { KitchenItem } from "./types";
import { calculateProgressPercent, calculateProgressTone, calculateRemainingSeconds, formatCountdown, formatStatusChangedAt } from "./kitchenRules";

export const elapsed = (date: string) => Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000));
// Screen action: runs the progress percent step. It reads page state, may call the backend, and updates the UI state.
export const progressPercent = (item: KitchenItem) => calculateProgressPercent(item);
// Screen action: runs the progress tone step. It reads page state, may call the backend, and updates the UI state.
export const progressTone = (item: KitchenItem) => calculateProgressTone(item);
// Screen action: runs the remaining seconds step. It reads page state, may call the backend, and updates the UI state.
export const remainingSeconds = (item: KitchenItem) => {
  return calculateRemainingSeconds(item);
};
// Screen action: runs the countdown step. It reads page state, may call the backend, and updates the UI state.
export const countdown = (item: KitchenItem) => {
  return formatCountdown(item);
};
// Screen action: runs the status changed at step. It reads page state, may call the backend, and updates the UI state.
export const statusChangedAt = (item: KitchenItem) => {
  return formatStatusChangedAt(item);
};
// Screen action: runs the item note without dietary alert step. It reads page state, may call the backend, and updates the UI state.
export const itemNoteWithoutDietaryAlert = (note?: string) => String(note || "")
  .split("·")
  .map(value => value.trim())
  .filter(value => value && !/^dietary alert:/i.test(value) && !/^allergy:/i.test(value))
  .join(" / ");

