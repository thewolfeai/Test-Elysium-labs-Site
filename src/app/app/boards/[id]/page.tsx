import { notFound } from 'next/navigation';
import { listBoards } from '@/lib/actions/boards';
import { getBoard } from '@/lib/actions/boards';
import { SpaceBackground } from '@/components/space-background';
import { StudioShell } from '@/components/studio/studio-shell';

export const metadata = { title: 'Studio OS' };

export default async function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [boardResult, listResult] = await Promise.all([
    getBoard({ board_id: id }),
    listBoards(),
  ]);

  if (!boardResult.ok) {
    if (boardResult.code === 'not_found') notFound();
    return (
      <main style={{ padding: '2rem', color: '#f4f4f6', background: '#0a0c0f', minHeight: '100vh' }}>
        [{boardResult.code}] {boardResult.message}
      </main>
    );
  }
  const allBoards = listResult.ok ? listResult.data : [];

  return (
    <div className="relative h-screen overflow-hidden">
      <SpaceBackground
        variant="muted"
        showDome={false}
        showBelt={false}
        showShootingStars
        particleDensity="low"
      />
      <StudioShell
        boardId={id}
        boardName={boardResult.data.board.name}
        role={boardResult.data.role}
        columns={boardResult.data.columns}
        cards={boardResult.data.cards}
        boards={allBoards}
      />
    </div>
  );
}
