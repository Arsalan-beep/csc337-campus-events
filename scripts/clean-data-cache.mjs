// Runs before every build. Next.js keeps API answers from the previous build and would put that
// old data into the new pages. The rest of the build cache stays, so builds remain fast.
import { rmSync } from "node:fs";

rmSync(`${process.env.NEXT_DIST_DIR || ".next"}/cache/fetch-cache`, { recursive: true, force: true });
