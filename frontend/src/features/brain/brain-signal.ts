type Listener = (agent: string, noteIds: string[]) => void;

const listeners = new Set<Listener>();

// Lets a button far from the canvas send lightning through the brain.
export function fireBrain(agent: string, noteIds: string[]): void {
  for (const listener of listeners) listener(agent, noteIds);
}

export function onBrainFire(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
