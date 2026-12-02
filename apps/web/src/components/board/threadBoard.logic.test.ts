import { describe, expect, it } from "vite-plus/test";

import { threadBoardColumn } from "./threadBoard.logic";

describe("threadBoardColumn", () => {
  it("puts threads that need the user under attention", () => {
    for (const status of ["approval", "input", "request", "limited", "failed"] as const) {
      expect(threadBoardColumn(status, false)).toBe("attention");
    }
  });

  it("puts running threads under working", () => {
    for (const status of ["preparing", "working", "waiting"] as const) {
      expect(threadBoardColumn(status, false)).toBe("working");
    }
  });

  it("puts a finished run the user has not opened under review, and an opened one under idle", () => {
    expect(threadBoardColumn("ready", true)).toBe("review");
    expect(threadBoardColumn("ready", false)).toBe("idle");
  });

  it("puts disconnected threads under idle", () => {
    for (const status of ["connecting", "reconnecting", "offline"] as const) {
      expect(threadBoardColumn(status, false)).toBe("idle");
    }
  });
});
