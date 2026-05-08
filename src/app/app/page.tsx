import { redirect } from 'next/navigation';
import { listBoards } from '@/lib/actions/boards';

// /app routes to the user's first board. If no board exists, surface a
// friendly empty state instead of leaving them on a JSON dump.
export default async function StudioRoot() {
  const r = await listBoards();
  if (!r.ok) {
    return (
      <pre style={{ padding: '2rem', color: '#f4f4f6', background: '#0a0c0f', minHeight: '100vh' }}>
        Error loading boards · [{r.code}] {r.message}
      </pre>
    );
  }
  if (r.data.length === 0) {
    return (
      <main style={{ padding: '4rem 2rem', color: '#f4f4f6', background: '#0a0c0f', minHeight: '100vh', textAlign: 'center', fontFamily: 'var(--font-sans)' }}>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 36, fontWeight: 300 }}>No boards yet.</h1>
        <p style={{ color: '#9aa1ac' }}>Run <code>pnpm db:seed</code> to populate the demo studio.</p>
      </main>
    );
  }
  redirect(`/app/boards/${r.data[0].id}`);
}
