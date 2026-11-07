// E2E 用の DB を削除し、Playwright の実行ごとに空のボードから始める。
// webServer のコマンド内で実行する（Playwright は globalSetup より先に webServer を起動するため。教訓 L002）。
import { rmSync } from "node:fs";

for (const suffix of ["", "-wal", "-shm", "-journal"]) {
  rmSync(`data/e2e.db${suffix}`, { force: true });
}
