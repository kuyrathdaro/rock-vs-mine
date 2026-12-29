// Lets the prediction forms drive the ocean animation without knowing about it.

export type SceneEvent =
  | "scan" // a prediction is running: ping continuously
  | "mine" // a mine was found: it breaks loose and hits the submarine
  | "rock" // all clear
  | "idle"; // back to cruising

type Listener = (event: SceneEvent) => void;

const listeners = new Set<Listener>();

export const emitScene = (event: SceneEvent) => listeners.forEach((l) => l(event));

export const onScene = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
