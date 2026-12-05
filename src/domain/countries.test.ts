import assert from "node:assert/strict";
import { test } from "node:test";
import { countryNames, flag, isCountry, SPOKEN_IN } from "./countries";

test("a flag is the country code as regional indicators", () => {
  assert.equal(flag("CO"), "🇨🇴");
  assert.equal(flag("us"), "🇺🇸");
});

test("suggested countries are all real codes, and every code has a name", () => {
  for (const list of Object.values(SPOKEN_IN)) for (const code of list) assert.ok(isCountry(code), code);
  for (const c of countryNames("es")) assert.notEqual(c.name, c.code, c.code);
  assert.equal(countryNames("es").find((c) => c.code === "MX")?.name, "México");
});
