// No imports: the crew's rules and the room chatter both need this.
// The wheel check gets you out early. Left to herself, Sana finishes before Sol 3. A save that has already driven keeps its rover.
export const roverFixed = s => !s.resident || !!s.memories?.includes('torch') || (s.sol ?? 1) >= 3 || !!s.found?.length;
export const repairing = s => !roverFixed(s);
