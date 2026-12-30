// Lowers the ocean's detail step by step when a device can't keep up.

export type Quality = {
  /** Most canvas pixels drawn per CSS pixel. */
  resolution: number;
  /** Share of the fish, kelp, jellyfish and particles that is drawn. */
  density: number;
  /** Shortest time between frames, in ms. */
  frameGap: number;
};

export const LEVELS: Quality[] = [
  { resolution: 1.5, density: 1, frameGap: 12 }, // full detail, at most about 60 fps
  { resolution: 1, density: 0.6, frameGap: 12 },
  { resolution: 0.7, density: 0.4, frameGap: 30 }, // calm: about 30 fps
];

const WARM_UP = 1000; // page load is always slow, so don't judge it
const WINDOW = 2000;
const TOO_SLOW = 21; // average ms per frame, just under 50 fps

export function createQualityMonitor() {
  let level = 0;
  let elapsed = -WARM_UP;
  let frames = 0;

  return {
    get current() {
      return LEVELS[level];
    },
    /** Report the time since the last frame. Returns true when the level just dropped. */
    frame(ms: number): boolean {
      // A long gap means the tab was hidden, not that drawing is slow.
      if (level === LEVELS.length - 1 || ms > 500) return false;
      elapsed += ms;
      if (elapsed <= 0) return false;
      frames++;
      if (elapsed < WINDOW) return false;
      const average = elapsed / frames;
      frames = 0;
      elapsed = 0;
      if (average <= TOO_SLOW) return false;
      level++;
      elapsed = -WARM_UP;
      return true;
    },
  };
}

/** Whether item `i` of a list is drawn at this density, thinning evenly across the list. */
export const isShown = (i: number, density: number) => (i * 0.618034) % 1 < density;
