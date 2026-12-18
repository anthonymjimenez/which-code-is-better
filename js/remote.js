// Supabase access. Loaded only when config.js has a project, so the site works without one.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';

export const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const PAGE = 1000;

export async function connect() {
  if (!configured) return null;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
  // PKCE returns a ?code= query, which leaves the #/page routes alone.
  const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { flowType: 'pkce' } });
  const check = ({ data, error }) => { if (error) throw error; return data; };
  return {
    async push(userId, records) {
      for (let i = 0; i < records.length; i += 500) {
        check(await db.from('attempts').upsert(records.slice(i, i + 500).map(r => ({
          id: r.id, user_id: userId, eval_id: r.evalId, pick: r.pick,
          correct: r.correct, answered_at: new Date(r.at).toISOString(), line: r.line ?? null, kind: r.kind ?? null, choice: r.choice ?? null,
        })), { onConflict: 'user_id,id', ignoreDuplicates: true }));
      }
    },
    async pull(userId) {
      const out = [];
      for (let from = 0; ; from += PAGE) {
        const rows = check(await db.from('attempts').select('id,eval_id,pick,correct,answered_at,line,kind,choice')
          .eq('user_id', userId).order('answered_at').order('id').range(from, from + PAGE - 1));
        out.push(...rows.map(r => ({ id: r.id, evalId: r.eval_id, pick: r.pick,
          correct: r.correct, at: Date.parse(r.answered_at), ...(r.line && { line: r.line }), ...(r.kind && { kind: r.kind }), ...(r.choice && { choice: r.choice }) })));
        if (rows.length < PAGE) return out;
      }
    },
    async erase(userId) { check(await db.from('attempts').delete().eq('user_id', userId)); },
    async sendLink(email) {
      check(await db.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } }));
    },
    async signOut() { check(await db.auth.signOut()); },
    onUser(callback) {
      // Deferred: calling the database inside this callback can deadlock the client.
      db.auth.onAuthStateChange((_event, session) => setTimeout(() =>
        callback(session ? { id: session.user.id, email: session.user.email } : null), 0));
    },
  };
}
