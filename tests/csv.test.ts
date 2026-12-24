import test from "node:test";
import assert from "node:assert/strict";
import { parseCsv, toCsv, toMinor } from "../lib/csv";
test("parses quotes, commas, escaped quotes and CRLF", () => assert.deepEqual(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n'), [["a", "b"], ["x, y", 'say "hi"']]));
test("skips blank lines", () => assert.deepEqual(parseCsv("a\n\n\nb\n"), [["a"], ["b"]]));
test("export neutralises formula injection", () => { assert.equal(toCsv([["=HYPERLINK(1)", "+1", "-2", "@x", "ok"]]), "'=HYPERLINK(1),'+1,'-2,'@x,ok\n"); });
test("export quotes cells with commas and quotes", () => assert.equal(toCsv([['a,b', 'c"d']]), '"a,b","c""d"\n'));
test("toMinor parses money exactly", () => { assert.equal(toMinor("45.50"), 4550); assert.equal(toMinor("120"), 12000); assert.equal(toMinor("0.5"), 50); assert.equal(toMinor("1.234"), null); assert.equal(toMinor("-3"), null); assert.equal(toMinor("abc"), null); });
test("round trip", () => assert.deepEqual(parseCsv(toCsv([["n", "d"], ["Tikka", "hot, spicy"]])), [["n", "d"], ["Tikka", "hot, spicy"]]));
