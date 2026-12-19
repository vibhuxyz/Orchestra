import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const archive = "public/Weave.zip";
const app = "../../Weave.app";
if (
  process.platform === "darwin" &&
  existsSync(app + "/Contents/MacOS/weave")
) {
  execFileSync("ditto", ["-c", "-k", "--keepParent", app, archive]);
} else if (!existsSync(archive)) {
  console.warn(
    "Provide public/Weave.zip for the macOS download. Falling back to the project README.",
  );
}
