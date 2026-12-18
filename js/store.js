// The only file that reads or writes saved answers. Guests have owner null; records made or
// claimed while signed in carry the user id, so one account never sees another's history.
import { isAttempt } from './stats.js';
import { isRationale } from './rationale.js';
import { isLesson } from './lesson.js';
import { isStory } from './story.js';

const KEY = 'wcib.v1';
// The story was rebuilt, and answers to the old one no longer mean the same thing (line numbers moved).
// Answers to this version are saved above STORY_BASE; older ones are kept, but not replayed.
const STORY_BASE = 10000;
const current = r => isStory(r) && r.evalId > STORY_BASE;

export function createStore({ storage, remote = null, uuid = () => crypto.randomUUID(), now = Date.now }) {
  let records = [];
  let user = null;
  let syncing = null;
  const listeners = new Set();
  const load = () => {
    try {
      const data = JSON.parse(storage.getItem(KEY));
      if (data?.version === 1 && Array.isArray(data.attempts)) records = data.attempts.filter(isAttempt);
    } catch {}
  };
  load();

  const persist = () => {
    try { storage.setItem(KEY, JSON.stringify({ version: 1, attempts: records })); return true; }
    catch { return false; }
  };
  const changed = () => { persist(); listeners.forEach(f => f()); };
  const mine = r => r.owner === null || r.owner === undefined || r.owner === user?.id;

  async function runSync() {
    const who = user;
    if (!remote || !who) return;
    for (const r of records) if (!r.owner) { r.owner = who.id; r.synced = false; }
    persist();
    const pending = records.filter(r => r.owner === who.id && !r.synced);
    if (pending.length) {
      await remote.push(who.id, pending);
      // By id, not by object: another tab may have reloaded the records while we waited.
      const sent = new Set(pending.map(r => r.id));
      for (const r of records) if (r.owner === who.id && sent.has(r.id)) r.synced = true;
      persist();
    }
    const theirs = await remote.pull(who.id);
    if (user?.id !== who.id) return;               // signed out while waiting
    const known = new Set(records.filter(r => r.owner === who.id).map(r => r.id));
    const fresh = theirs.filter(a => isAttempt(a) && !known.has(a.id));
    records.push(...fresh.map(a => ({ ...a, owner: who.id, synced: true })));
    if (fresh.length) changed();                   // nothing new: leave the page as it is
  }

  const store = {
    subscribe: f => { listeners.add(f); return () => listeners.delete(f); },
    user: () => user,
    attempts: () => records.filter(r => mine(r) && !isRationale(r) && !isLesson(r) && !isStory(r)),   // drills only
    storyAttempts: () => records.filter(r => mine(r) && current(r)).map(r => ({ ...r, evalId: r.evalId - STORY_BASE })),
    hasRetiredStory: () => records.some(r => mine(r) && isStory(r) && !current(r)),
    lessonAttempts: () => records.filter(r => mine(r) && isLesson(r)),   // code answers only
    rationaleAttempts: () => records.filter(r => mine(r) && isRationale(r)),
    pending: () => (user ? records.filter(r => r.owner === user.id && !r.synced).length : 0),

    // Another tab saved: take its copy, so our next save does not overwrite it.
    reload() { load(); listeners.forEach(f => f()); },

    record(evalId, pick, correct, { line, kind } = {}) {
      records.push({ id: uuid(), evalId, pick, correct, ...(line && { line }), ...(kind && { kind }),
        at: now(), owner: user?.id ?? null, synced: false });
      changed();
      store.sync().catch(() => {});                // stays pending and retries later
    },

    recordRationale(evalId, stage, choice, correct) {
      records.push({ id: uuid(), evalId, pick: 'R', choice, correct, kind: stage === 'compare' ? 'rc' : 'rj',
        at: now(), owner: user?.id ?? null, synced: false });
      changed();
      store.sync().catch(() => {});
    },

    recordStory(ticketId, choice, correct) {
      records.push({ id: uuid(), evalId: STORY_BASE + ticketId, pick: 'R', choice, correct, kind: 'st', at: now(), owner: user?.id ?? null, synced: false });
      changed();
      store.sync().catch(() => {});
    },

    recordLesson(questionId, choice, correct) {
      records.push({ id: uuid(), evalId: questionId, pick: 'R', choice, correct, kind: 'lq', at: now(), owner: user?.id ?? null, synced: false });
      changed();
      store.sync().catch(() => {});
    },

    // Calls never overlap: a call made during a sync runs another pass after it.
    sync() {
      const previous = syncing ?? Promise.resolve();
      const next = previous.catch(() => {}).then(runSync);
      syncing = next;
      return next;
    },

    async setUser(value) {
      if (value?.id === user?.id) return;
      // Leaving an account removes its saved copy from this browser; unsent answers stay.
      if (user) records = records.filter(r => !(r.owner === user.id && r.synced));
      user = value;
      changed();
      await store.sync();
    },

    exportText: () => JSON.stringify({ version: 1, attempts: records.filter(mine)
      .map(({ owner, synced, ...attempt }) => attempt) }),

    importText(text) {
      const data = JSON.parse(text);
      if (data?.version !== 1 || !Array.isArray(data.attempts)) throw new Error('This is not an answer export from this site.');
      const known = new Set(records.filter(mine).map(r => r.id));
      let added = 0;
      for (const a of data.attempts) {
        if (!isAttempt(a) || known.has(a.id)) continue;
        const { id, evalId, pick, correct, at, line, kind, choice } = a;
        records.push({ id, evalId, pick, correct, at, ...(line && { line }), ...(kind && { kind }), ...(choice && { choice }), owner: user?.id ?? null, synced: false });
        known.add(id);
        added++;
      }
      changed();
      store.sync().catch(() => {});
      return added;
    },

    async erase() {
      const who = user;
      if (who && remote) await remote.erase(who.id);
      records = records.filter(r => !mine(r));
      changed();
    },
  };
  return store;
}
