/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { fmtSize, slugify, suggestPassword, waLink } from "./utils.ts";

test("slugify makes page addresses like the API", () => {
  assert.equal(slugify("Café Sidamo & Guji — Grade 1"), "cafe-sidamo-and-guji-grade-1");
  assert.equal(slugify("  --Mung beans--  "), "mung-beans");
  assert.equal(slugify("x".repeat(100)).length, 80);
});

test("waLink keeps only digits", () => {
  assert.equal(waLink("+251 911 22-33-44"), "https://wa.me/251911223344");
});

test("suggestPassword gives 14 unambiguous characters", () => {
  for (let i = 0; i < 50; i++) {
    const p = suggestPassword();
    assert.equal(p.length, 14);
    assert.match(p, /^[a-km-np-zA-HJ-NP-Z2-9]+$/);
  }
});

test("fmtSize", () => {
  assert.equal(fmtSize(500), "1 KB");
  assert.equal(fmtSize(250 * 1024), "250 KB");
  assert.equal(fmtSize(3.4 * 1024 * 1024), "3.4 MB");
});
