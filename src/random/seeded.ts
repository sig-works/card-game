export function nextSeed(seed: number) {
  return (seed * 1664525 + 1013904223) >>> 0;
}

export function randomFloat(seed: number) {
  const next = nextSeed(seed);
  return { seed: next, value: next / 0x100000000 };
}

export function shuffle<T>(items: T[], seed: number) {
  const result = [...items];
  let currentSeed = seed;

  for (let index = result.length - 1; index > 0; index -= 1) {
    const random = randomFloat(currentSeed);
    currentSeed = random.seed;
    const swapIndex = Math.floor(random.value * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return { items: result, seed: currentSeed };
}
