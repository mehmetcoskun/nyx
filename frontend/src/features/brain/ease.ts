// Moves a value towards its goal by the same amount per second at any frame rate.
export function ease(value: number, goal: number, pace: { speed: number; seconds: number }): number {
  return value + (goal - value) * (1 - Math.exp(-pace.speed * pace.seconds));
}
