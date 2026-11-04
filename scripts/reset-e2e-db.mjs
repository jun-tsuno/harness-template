// Removes the E2E database so every Playwright run starts from an empty board.
// Runs as part of the webServer command (Playwright starts webServer before globalSetup).
import { rmSync } from "node:fs";

for (const suffix of ["", "-wal", "-shm", "-journal"]) {
  rmSync(`data/e2e.db${suffix}`, { force: true });
}
