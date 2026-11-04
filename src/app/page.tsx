import { Board } from "@/components/board";
import { getBoard } from "@/lib/board-repository";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const columns = getBoard(getDb());
  return (
    <main className="page">
      <header className="page-header">
        <h1>Kanban</h1>
      </header>
      <Board columns={columns} />
    </main>
  );
}
