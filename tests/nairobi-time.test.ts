import assert from "node:assert/strict";
import test from "node:test";
import { parseNairobiDateTime } from "../lib/nairobi-time";

test("a datetime-local value is read as Nairobi time", () => {
  assert.equal(parseNairobiDateTime("2026-11-30T11:58")?.toISOString(), "2026-11-30T08:58:00.000Z");
  assert.equal(parseNairobiDateTime("2026-11-30T11:58:30")?.toISOString(), "2026-11-30T08:58:30.000Z");
});

test("a value that names its zone keeps it", () => {
  assert.equal(parseNairobiDateTime("2026-11-30T11:58:00.000Z")?.toISOString(), "2026-11-30T11:58:00.000Z");
  assert.equal(parseNairobiDateTime("2026-11-30T11:58:00+01:00")?.toISOString(), "2026-11-30T10:58:00.000Z");
});

test("empty values mean no limit and nonsense is refused", () => {
  assert.equal(parseNairobiDateTime(""), null);
  assert.equal(parseNairobiDateTime(undefined), null);
  assert.throws(() => parseNairobiDateTime("next tuesday"), /valid date/);
});
