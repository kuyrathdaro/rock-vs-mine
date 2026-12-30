import { describe, expect, it } from "vitest";
import { LEVELS, createQualityMonitor, isShown } from "./quality";

const run = (monitor: ReturnType<typeof createQualityMonitor>, ms: number, seconds: number) => {
  let drops = 0;
  for (let t = 0; t < seconds * 1000; t += ms) if (monitor.frame(ms)) drops++;
  return drops;
};

describe("quality monitor", () => {
  it("keeps full detail at 60 fps", () => {
    const m = createQualityMonitor();
    expect(run(m, 16.7, 60)).toBe(0);
    expect(m.current).toBe(LEVELS[0]);
  });

  it("steps down once at a time when slow, and stops at the lowest level", () => {
    const m = createQualityMonitor();
    expect(run(m, 29, 4)).toBe(1); // 34 fps
    expect(m.current).toBe(LEVELS[1]);
    expect(run(m, 29, 60)).toBe(1);
    expect(m.current).toBe(LEVELS[2]);
  });

  it("stays put once a lower level is fast enough", () => {
    const m = createQualityMonitor();
    run(m, 29, 4);
    expect(run(m, 16.7, 60)).toBe(0);
    expect(m.current).toBe(LEVELS[1]);
  });

  it("ignores a slow page load and time spent in the background", () => {
    const m = createQualityMonitor();
    run(m, 100, 0.9);
    m.frame(60_000);
    expect(run(m, 16.7, 10)).toBe(0);
  });
});

it("thins a list evenly", () => {
  const shown = Array.from({ length: 100 }, (_, i) => i).filter((i) => isShown(i, 0.4));
  expect(shown.length).toBeGreaterThan(35);
  expect(shown.length).toBeLessThan(45);
  expect(shown.filter((i) => i < 50).length).toBeCloseTo(shown.length / 2, -1);
});
