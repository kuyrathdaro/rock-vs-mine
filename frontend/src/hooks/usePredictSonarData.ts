import useSWR from "swr";
import useSWRMutation from "swr/mutation";
import { emitScene, prefersReducedMotion } from "../scene/sceneEvents";
import { fetchModelInfo, predictSonar, uploadSonarCSV } from "../services/sonarApi";
import type { PredictionResult } from "../types";

const SCAN_MS = 900;

/** Runs a prediction while the submarine pings, then plays the matching scene. */
async function withScan<T extends PredictionResult | PredictionResult[]>(run: () => Promise<T>): Promise<T> {
  emitScene("scan");
  try {
    const wait = prefersReducedMotion() ? 0 : SCAN_MS;
    const [result] = await Promise.all([run(), new Promise((r) => setTimeout(r, wait))]);
    const rows: PredictionResult[] = Array.isArray(result) ? result : [result];
    emitScene(rows.some((r) => r.prediction === "M") ? "mine" : "rock");
    return result;
  } catch (e) {
    emitScene("idle");
    throw e;
  }
}

export const usePredictSonar = () =>
  useSWRMutation("predict", (_: string, { arg }: { arg: number[] }) => withScan(() => predictSonar(arg)));

export const usePredictSonarCSV = () =>
  useSWRMutation("predict-csv", (_: string, { arg }: { arg: File }) => withScan(() => uploadSonarCSV(arg)));

export const useModelInfo = () => useSWR("model-info", fetchModelInfo, { revalidateOnFocus: false });
