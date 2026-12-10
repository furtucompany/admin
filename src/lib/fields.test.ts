/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { blank, type Field } from "./fields.ts";

test("blank() gives every field its empty value", () => {
  const fields: Field[] = [
    { type: "text", key: "t", label: "T" },
    { type: "textarea", key: "a", label: "A" },
    { type: "toggle", key: "on", label: "On" },
    { type: "select", key: "s", label: "S", options: [{ value: "x", label: "X" }, { value: "y", label: "Y" }] },
    { type: "image", key: "img", label: "Img" },
    { type: "link", key: "href", label: "Link" },
    { type: "strings", key: "tags", label: "Tags" },
    { type: "list", key: "items", label: "Items", fields: [{ type: "text", key: "n", label: "N" }] },
    { type: "group", key: "g", label: "G", fields: [{ type: "toggle", key: "b", label: "B" }] },
  ];
  assert.deepEqual(blank(fields), { t: "", a: "", on: false, s: "x", img: "", href: "", tags: [], items: [], g: { b: false } });
});

test("a select without options is empty", () => {
  assert.deepEqual(blank([{ type: "select", key: "s", label: "S", options: [] }]), { s: "" });
});
