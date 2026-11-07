import { Board } from "@/components/Board/Board";
import { getBoard } from "@/lib/board-repository";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * トップページ（サーバーコンポーネント）。ボードのデータをここで取得し、表示コンポーネントに渡す。
 */
export default function HomePage() {
  const columns = getBoard(getDb());
  return (
    <main className="p-4">
      <h1 className="mb-4 text-2xl font-bold">Kanban</h1>
      <Board columns={columns} />
    </main>
  );
}
