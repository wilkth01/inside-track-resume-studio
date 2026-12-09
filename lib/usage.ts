import { db } from "./db";

export const EVENT_TYPES = [
  "session_start", "path_selected", "build_pathway_selected", "inside_track_station_completed", "coach_message",
  "review_started", "review_completed", "suggestion_action", "template_selected", "export_docx", "export_pdf", "review_chat_message",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export async function logEvent(userId: string | null, type: EventType, payload: Record<string, unknown> = {}) {
  try {
    await db.usageEvent.create({ data: { userId, type, payload: payload as object } });
  } catch {
    /* usage logging never blocks the student */
  }
}
