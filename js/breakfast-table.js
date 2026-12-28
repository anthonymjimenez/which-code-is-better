// No imports: the room chatter and the trust rules both need this.
// What the Kitchen table is doing, or null for an ordinary morning. Wick's welcome always comes first.
export function table(s) {
  if (!s.resident || !s.sat || s.breakfast) return null;
  if (s.place === 'shared') return 'habit';
  if (s.place === 'saved') return 'company';
  // A late arrival still gets a morning with the news before the promise is revisited.
  if (s.sol < 2 || !s.memories?.includes('news')) return null;
  if (s.sol > (s.noticeSol ?? 2)) return s.memories.includes('honest') ? 'place' : null;
  return !s.cupSeen ? 'cup' : null;
}
