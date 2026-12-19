import { existsSync } from "node:fs";
export default {
  devIndicators: false,
  env: {
    NEXT_PUBLIC_DOWNLOAD: existsSync("public/Weave.zip") ? "/Weave.zip" : "",
  },
};
