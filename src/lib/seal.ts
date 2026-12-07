export const MAX_SEAL_TILT = 10;

export function sealTilt(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 100003;
  const steps = MAX_SEAL_TILT * 4 + 1;
  const tilt = (hash % steps) / 2 - MAX_SEAL_TILT;
  return tilt === 0 ? 1.5 : tilt;
}
