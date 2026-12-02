import type { SidebarThreadSummary } from "../../types";
import {
  hasUnseenCompletion,
  resolveSidebarRowStatus,
  type SidebarThreadStatus,
} from "../Sidebar.logic";

export const THREAD_BOARD_COLUMNS = ["attention", "working", "review", "idle"] as const;
export type ThreadBoardColumn = (typeof THREAD_BOARD_COLUMNS)[number];

export interface ThreadBoardCard {
  readonly thread: SidebarThreadSummary;
  readonly status: SidebarThreadStatus;
}

/** The column a thread's sidebar status puts it in, so the board and the sidebar always agree. */
export function threadBoardColumn(
  status: SidebarThreadStatus,
  hasUnseenRun: boolean,
): ThreadBoardColumn {
  switch (status) {
    case "approval":
    case "input":
    case "request":
    case "limited":
    case "failed":
      return "attention";
    case "preparing":
    case "working":
    case "waiting":
      return "working";
    case "ready":
      return hasUnseenRun ? "review" : "idle";
    default:
      return "idle";
  }
}

/** Threads by column, most recently updated first. */
export function groupThreadsForBoard(
  threads: ReadonlyArray<SidebarThreadSummary>,
  lastVisitedAtFor: (thread: SidebarThreadSummary) => string | undefined,
): Record<ThreadBoardColumn, ThreadBoardCard[]> {
  const columns: Record<ThreadBoardColumn, ThreadBoardCard[]> = {
    attention: [],
    working: [],
    review: [],
    idle: [],
  };
  for (const thread of threads) {
    const withVisit = { ...thread, lastVisitedAt: lastVisitedAtFor(thread) };
    const status = resolveSidebarRowStatus(withVisit);
    columns[threadBoardColumn(status, hasUnseenCompletion(withVisit))].push({ thread, status });
  }
  for (const cards of Object.values(columns)) {
    cards.sort((a, b) => b.thread.updatedAt.localeCompare(a.thread.updatedAt));
  }
  return columns;
}
