import { auth } from '@clerk/nextjs/server';
import { listBoards } from '@/lib/actions/boards';

export default async function StudioOSPage() {
  const { userId } = await auth();
  const userBoards = await listBoards();
  return (
    <main style={{ padding: '2rem', fontFamily: 'system-ui' }}>
      <h1>Studio OS</h1>
      <p>Signed in as: {userId}</p>
      <p>Boards: {userBoards.length}</p>
      <pre style={{ fontSize: '0.75rem', background: '#f4f4f4', padding: '1rem', overflow: 'auto' }}>
        {JSON.stringify(userBoards, null, 2)}
      </pre>
      <p style={{ marginTop: '2rem' }}>Frontend kanban UI pending injection.</p>
    </main>
  );
}
