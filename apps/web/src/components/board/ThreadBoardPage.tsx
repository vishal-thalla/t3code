import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import { useNavigate } from "@tanstack/react-router";
import { T, useGT } from "gt-react";

import { isElectron } from "~/env";
import { workspaceAreaProps } from "~/lib/workspaceFocus";
import { useDelegatedUnderParent, useProjects, useVisibleThreadShells } from "../../state/entities";
import { buildThreadRouteParams } from "../../threadRoutes";
import { formatRelativeTimeLabel } from "../../timestampFormat";
import type { SidebarThreadSummary } from "../../types";
import { useUiStateStore } from "../../uiStateStore";
import { resolveThreadLastVisitedAt } from "../Sidebar.logic";
import { ThreadRowLeadingStatus } from "../ThreadStatusIndicators";
import { SidebarInset } from "../ui/sidebar";
import { WorkspaceBreadcrumb, WorkspaceBreadcrumbItem } from "../WorkspaceBreadcrumb";
import { WorkspacePageHeader } from "../WorkspacePageHeader";
import {
  groupThreadsForBoard,
  THREAD_BOARD_COLUMNS,
  type ThreadBoardCard,
  type ThreadBoardColumn,
} from "./threadBoard.logic";

/** Every listed thread as a card, in a column for what it is doing. Columns follow status; nothing is dragged. */
export function ThreadBoardPage() {
  const gt = useGT();
  const shells = useVisibleThreadShells();
  const delegatedUnderParent = useDelegatedUnderParent();
  const projects = useProjects();
  const localLastVisitedAtById = useUiStateStore((state) => state.threadLastVisitedAtById);

  const projectTitleByKey = new Map(
    projects.map((project) => [`${project.environmentId}:${project.id}`, project.title]),
  );
  const threadKeyOf = (thread: SidebarThreadSummary) =>
    scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id));
  const columns = groupThreadsForBoard(
    shells.filter((thread) => !delegatedUnderParent.has(threadKeyOf(thread))),
    (thread) =>
      resolveThreadLastVisitedAt(thread.lastVisitedAt, localLastVisitedAtById[threadKeyOf(thread)]),
  );

  const columnTitle: Record<ThreadBoardColumn, string> = {
    attention: gt({ context: "board column of threads waiting on the user" })`Needs you`,
    working: gt({ context: "board column of threads the agent is running" })`Working`,
    review: gt({ context: "board column of finished threads the user has not opened" })`Review`,
    idle: gt({ context: "board column of quiet threads" })`Idle`,
  };

  return (
    <SidebarInset
      {...workspaceAreaProps("board", 1)}
      className="h-dvh min-h-0 overflow-hidden overscroll-y-none"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
        <WorkspacePageHeader electron={isElectron} className="relative bg-background">
          <WorkspaceBreadcrumb ariaLabel={gt`Board breadcrumb`}>
            <WorkspaceBreadcrumbItem current>
              <h1 className="truncate">
                <T context="page title, kanban board of threads">Board</T>
              </h1>
            </WorkspaceBreadcrumbItem>
          </WorkspaceBreadcrumb>
        </WorkspacePageHeader>
        <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto p-3">
          {THREAD_BOARD_COLUMNS.map((column) => (
            <section
              key={column}
              aria-label={columnTitle[column]}
              className="flex min-h-0 min-w-64 flex-1 flex-col rounded-lg border bg-muted/40"
            >
              <h2 className="flex items-center justify-between px-3 py-2 text-xs font-medium text-muted-foreground">
                <span>{columnTitle[column]}</span>
                <span className="tabular-nums">{columns[column].length}</span>
              </h2>
              <ul className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-2 pb-2">
                {columns[column].map((card) => (
                  <ThreadBoardCardItem
                    key={threadKeyOf(card.thread)}
                    card={card}
                    projectTitle={
                      projectTitleByKey.get(
                        `${card.thread.environmentId}:${card.thread.projectId}`,
                      ) ?? null
                    }
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </SidebarInset>
  );
}

function ThreadBoardCardItem({
  card,
  projectTitle,
}: {
  card: ThreadBoardCard;
  projectTitle: string | null;
}) {
  const navigate = useNavigate();
  const { thread } = card;
  return (
    <li>
      <button
        type="button"
        className="flex w-full flex-col gap-1 rounded-md border bg-background px-2.5 py-2 text-left text-sm shadow-xs hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
        onClick={() =>
          void navigate({
            to: "/$environmentId/$threadId",
            params: buildThreadRouteParams(scopeThreadRef(thread.environmentId, thread.id)),
          })
        }
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <ThreadRowLeadingStatus thread={thread} />
          <span className="min-w-0 truncate font-medium">{thread.title}</span>
        </span>
        <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
          {projectTitle ? <span className="min-w-0 truncate">{projectTitle}</span> : null}
          {projectTitle ? <span aria-hidden>·</span> : null}
          <span className="shrink-0">{formatRelativeTimeLabel(thread.updatedAt)}</span>
        </span>
      </button>
    </li>
  );
}
