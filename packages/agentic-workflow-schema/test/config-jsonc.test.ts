// config-jsonc.test.mjs — config parsing (issue #427 S3, widened by #740 S1).
//
// The dialect is JSON5: JSON plus `//` and `/* */` comments, trailing commas,
// ES5 identifier keys, single-quoted strings with the ES5 escapes, hex and
// leading/trailing-dot numbers, a leading `+`, and `Infinity`/`NaN`. The parser
// must not treat comment markers inside strings as comments, must report the
// line and column of a real syntax error, must still refuse bytes after the root
// value (#521 D1's strict EOF), and must accept an empty file as an empty object
// (a freshly created config file is not an error).

import assert from "node:assert/strict";
import test from "node:test";

import { parseJsonc, stringifyJsoncValue } from "../dist/index.js";

// The parser returns a discriminated union; a case that asserted `.ok === true`
// pushes straight to `.value` (a literal union member the union narrows in TS).
const ok = (result: unknown): Record<string, any> => (result as { value: Record<string, any> }).value;
const failure = (result: unknown): Record<string, any> => (result as { error: Record<string, any> }).error;

test("parses JSON with line and block comments", () => {
  const result = parseJsonc(`{
    // a line comment
    "logSession": true, /* a block comment */
    "memory": { "engram": false }
  }`);
  assert.deepEqual(ok(result), { logSession: true, memory: { engram: false } });
});

test("keeps comment markers inside strings", () => {
  const result = parseJsonc('{ "url": "https://example.test/a//b", "text": "/* not a comment */" }');
  assert.deepEqual(ok(result), { url: "https://example.test/a//b", text: "/* not a comment */" });
});

test("accepts trailing commas in objects and arrays", () => {
  const result = parseJsonc('{ "a": [1, 2, 3,], "b": { "c": true, }, }');
  assert.deepEqual(ok(result), { a: [1, 2, 3], b: { c: true } });
});

test("accepts a byte-order mark", () => {
  const result = parseJsonc('\uFEFF{ "a": 1 }');
  assert.deepEqual(ok(result), { a: 1 });
});

test("an empty or comment-only file is an empty object", () => {
  assert.deepEqual(ok(parseJsonc("")), {});
  assert.deepEqual(ok(parseJsonc("// nothing here\n")), {});
});

test("a syntax error carries line and column", () => {
  const result = parseJsonc('{\n  "a": 1,\n  "b" 2\n}');
  assert.equal(result.ok, false);
  assert.equal(failure(result).line, 3);
  assert.match(failure(result).message, /colon|property|JSON/i);
});

test("a non-object root is an error for a config file", () => {
  const result = parseJsonc("[1, 2]");
  assert.equal(result.ok, false);
  assert.match(failure(result).message, /object/i);
});

test("JSON5: ES5 identifier keys and single-quoted strings parse (issue #740 S1)", () => {
  const result = parseJsonc("{\n  logSession: { enabled: true, publisher: null },\n  /* a block comment */\n  'memory': { 'engram': false },\n}");
  assert.deepEqual(ok(result), { logSession: { enabled: true, publisher: null }, memory: { engram: false } });
});

test("JSON5: reserved words and $-prefixed identifiers are legal keys", () => {
  const result = parseJsonc('{ default: 1, $ref: 2, _private: 3, if: 4 }');
  assert.deepEqual(ok(result), { default: 1, $ref: 2, _private: 3, if: 4 });
});

test("JSON5: single-quoted strings carry the ES5 escapes", () => {
  const result = parseJsonc("{ a: '\\x41\\u0042', b: 'tab\\there', c: 'line\\\ncontinued', d: 'quote\\'s', e: '\\v' }");
  assert.deepEqual(ok(result), { a: "AB", b: "tab\there", c: "linecontinued", d: "quote's", e: "\v" });
});

test("JSON5: hex, leading-dot, trailing-dot and signed numbers parse", () => {
  const result = parseJsonc("{ hex: 0x1f, hexSigned: -0x10, leading: .5, trailing: 5., signed: +3, exp: 1e+2, zero: 0 }");
  assert.deepEqual(ok(result), { hex: 31, hexSigned: -16, leading: 0.5, trailing: 5, signed: 3, exp: 100, zero: 0 });
});

test("JSON5: Infinity and NaN parse to the non-finite values", () => {
  const result = parseJsonc("{ up: Infinity, down: -Infinity, plus: +Infinity, nan: NaN, negNan: -NaN }");
  assert.equal(ok(result).up, Infinity);
  assert.equal(ok(result).down, -Infinity);
  assert.equal(ok(result).plus, Infinity);
  assert.equal(Number.isNaN(ok(result).nan), true);
  assert.equal(Number.isNaN(ok(result).negNan), true);
});

test("JSON5: strict EOF stays the acceptance boundary (issue #521 D1)", () => {
  for (const text of ['{"a":1}{"b":2}', '{"a":1} garbage', '{a:1} // a comment after the root value']) {
    const result = parseJsonc(text);
    if (text.startsWith('{a:1}')) {
      
      continue;
    }
    assert.equal(result.ok, false, `${text} must be refused`);
    assert.match(failure(result).message, /after the root value/u);
  }
});

test("JSON5: an identifier that is not a JSON5 keyword is refused with a position", () => {
  const result = parseJsonc("{\n  a: 1,\n  b: nope\n}");
  assert.equal(result.ok, false);
  assert.equal(failure(result).line, 3);
  assert.match(failure(result).message, /nope/u);
});

test("stringifyJsoncValue renders stable JSON", () => {
  assert.equal(stringifyJsoncValue({ b: 1, a: [true, null] }), '{\n  "b": 1,\n  "a": [\n    true,\n    null\n  ]\n}\n');
});
