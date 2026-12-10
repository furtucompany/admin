/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { fmtDate, fmtDateTime, timeAgo } from "./format.ts";

test("dates show in Addis Ababa time", () => {
  assert.equal(fmtDate("2026-12-10T21:30:00Z"), "11 Dec 2026");
  assert.equal(fmtDateTime("2026-12-10T21:30:00Z"), "11 Dec 2026, 00:30");
  assert.equal(fmtDate(null), "—");
});

test("timeAgo", () => {
  const now = Date.parse("2026-12-10T12:00:00Z");
  assert.equal(timeAgo("2026-12-10T11:59:30Z", now), "just now");
  assert.equal(timeAgo("2026-12-10T11:50:00Z", now), "10 min ago");
  assert.equal(timeAgo("2026-12-10T09:00:00Z", now), "3 h ago");
  assert.equal(timeAgo("2026-12-07T12:00:00Z", now), "3 d ago");
  assert.equal(timeAgo("2026-10-01T12:00:00Z", now), "1 Oct 2026");
});
