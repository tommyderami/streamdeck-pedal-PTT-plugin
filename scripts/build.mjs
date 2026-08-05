import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { build } from "esbuild";

const plugin = "com.tommy.stream-pedal-ptt.sdPlugin";
mkdirSync(`${plugin}/bin`, { recursive: true });
mkdirSync(`${plugin}/imgs`, { recursive: true });
rmSync(`${plugin}/bin/plugin.js`, { force: true });
rmSync(`${plugin}/bin/plugin.js.map`, { force: true });
rmSync(`${plugin}/bin/plugin.cjs.map`, { force: true });

await build({
  entryPoints: ["src/plugin.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  outfile: `${plugin}/bin/plugin.cjs`,
  sourcemap: false
});

mkdirSync(".build/module-cache", { recursive: true });
const swiftEnvironment = {
  ...process.env,
  CLANG_MODULE_CACHE_PATH: `${process.cwd()}/.build/module-cache`
};
if (existsSync("/Applications/Xcode.app/Contents/Developer")) {
  swiftEnvironment.DEVELOPER_DIR = "/Applications/Xcode.app/Contents/Developer";
}
const compileHelper = (architecture) => {
  const output = `.build/ptt-helper-${architecture}`;
  const swiftArgs = [
    "swiftc",
    "native/PTTHelper.swift",
    "-O",
    "-target", `${architecture}-apple-macos13.0`,
    "-framework", "ApplicationServices",
    "-framework", "CoreGraphics",
    "-o", output
  ];
  execFileSync("xcrun", swiftArgs, { stdio: "inherit", env: swiftEnvironment });
  return output;
};

const armHelper = compileHelper("arm64");
const intelHelper = compileHelper("x86_64");
execFileSync("xcrun", ["lipo", "-create", armHelper, intelHelper, "-output", `${plugin}/bin/ptt-helper`], {
  stdio: "inherit",
  env: swiftEnvironment
});
execFileSync("chmod", ["755", `${plugin}/bin/ptt-helper`]);

execFileSync("rsvg-convert", ["-w", "144", "-h", "144", "assets/action.svg", "-o", `${plugin}/imgs/action.png`]);
execFileSync("rsvg-convert", ["-w", "288", "-h", "288", "assets/action.svg", "-o", `${plugin}/imgs/action@2x.png`]);
execFileSync("rsvg-convert", ["-w", "28", "-h", "28", "assets/category.svg", "-o", `${plugin}/imgs/category.png`]);
execFileSync("rsvg-convert", ["-w", "56", "-h", "56", "assets/category.svg", "-o", `${plugin}/imgs/category@2x.png`]);
execFileSync("rsvg-convert", ["-w", "256", "-h", "256", "assets/action.svg", "-o", `${plugin}/imgs/plugin.png`]);
execFileSync("rsvg-convert", ["-w", "512", "-h", "512", "assets/action.svg", "-o", `${plugin}/imgs/plugin@2x.png`]);
