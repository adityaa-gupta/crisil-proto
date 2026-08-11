import test from "node:test";
import assert from "node:assert/strict";
import { computeTextDiff } from "./text-diff";

function reconstruct(ops: ReturnType<typeof computeTextDiff>, types: string[]): string {
  return ops
    .filter((op) => types.includes(op.type))
    .map((op) => op.text)
    .join("");
}

test("computeTextDiff marks identical text as entirely unchanged", () => {
  const ops = computeTextDiff("the quick fox", "the quick fox");
  assert.deepEqual(ops, [{ type: "same", text: "the quick fox" }]);
});

test("computeTextDiff detects a pure addition", () => {
  const ops = computeTextDiff("the fox", "the quick fox");
  assert.equal(reconstruct(ops, ["same", "removed"]), "the fox");
  assert.equal(reconstruct(ops, ["same", "added"]), "the quick fox");
  assert.ok(ops.some((op) => op.type === "added" && op.text.includes("quick")));
});

test("computeTextDiff detects a pure removal", () => {
  const ops = computeTextDiff("the quick fox", "the fox");
  assert.ok(ops.some((op) => op.type === "removed" && op.text.includes("quick")));
  assert.equal(reconstruct(ops, ["same", "added"]), "the fox");
});

test("computeTextDiff detects a word replacement as remove+add, not a full rewrite", () => {
  const ops = computeTextDiff("the quick fox jumps", "the slow fox jumps");
  assert.equal(reconstruct(ops, ["same"]), "the  fox jumps");
  assert.ok(ops.some((op) => op.type === "removed" && op.text === "quick"));
  assert.ok(ops.some((op) => op.type === "added" && op.text === "slow"));
});

test("computeTextDiff handles an empty before or after", () => {
  assert.deepEqual(computeTextDiff("", "hello"), [{ type: "added", text: "hello" }]);
  assert.deepEqual(computeTextDiff("hello", ""), [{ type: "removed", text: "hello" }]);
  assert.deepEqual(computeTextDiff("", ""), []);
});
