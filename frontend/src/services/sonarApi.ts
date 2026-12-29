import type { ModelInfo, PredictionResult } from "../types";

type ApiResponse<T> = { message: string; data: T };

// "/api" is proxied to the backend by Vite in development and nginx in Docker.
const API_URL = import.meta.env.VITE_API_URL || "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new Error("Can't reach the server. Is the backend running?");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(
      typeof body?.detail === "string" ? body.detail : `The server returned an error (${response.status}). Is the backend running?`
    );
  }
  return (body as ApiResponse<T>).data;
}

export const predictSonar = (values: number[]) =>
  request<PredictionResult>("/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: values }),
  });

export const uploadSonarCSV = (file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  return request<PredictionResult[]>("/predict-csv", { method: "POST", body: formData });
};

export const fetchSample = (label: "R" | "M") => request<{ features: string; actual: string }>(`/sample?label=${label}`);

export const fetchModelInfo = () => request<ModelInfo>("/model-info");
