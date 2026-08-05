import assert from "node:assert/strict";
import test from "node:test";
import { transform } from "esbuild";

// The production TypeScript is type-checked separately; these checks document the preset contract.
test("recommended PTT app preset is Right Option", async () => {
  const source = await import("node:fs/promises").then((fs) => fs.readFile("src/key-spec.ts", "utf8"));
  const { code } = await transform(source, { loader: "ts", format: "esm" });
  const module = await import(`data:text/javascript,${encodeURIComponent(code)}`);
  assert.deepEqual(module.settingsToKeySpec({}), {
    keyCode: 61,
    modifierOnly: true,
    modifiers: ["option"]
  });
});

test("function key modifiers are ordered and retained", async () => {
  const source = await import("node:fs/promises").then((fs) => fs.readFile("src/key-spec.ts", "utf8"));
  const { code } = await transform(source, { loader: "ts", format: "esm" });
  const module = await import(`data:text/javascript,${encodeURIComponent(code)}`);
  assert.deepEqual(module.settingsToKeySpec({ preset: "f18", command: true, shift: true }), {
    keyCode: 79,
    modifierOnly: false,
    modifiers: ["command", "shift"]
  });
});
