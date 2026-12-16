export const PHASE = {
  build: [0.5, 6.2],
  eject: [6.7, 8.2],
  lift: [8.4, 10.4],
  develop: [10.4, 15.2],
  write: [14.4, 15.4],
  eject2: [15.4, 16.8],
  lift2: [17.0, 18.8],
  develop2: [18.8, 22.4],
  write2: [21.8, 22.8],
} as const;
export const TOTAL = PHASE.write2[1];
