// Shared TypeScript types for the Rock vs Mine application

export interface PredictionResult {
    features?: string;
    prediction: string;
    confidence?: number; // 0.5 to 1; missing on history saved by older versions
    actual?: string; // The label from the uploaded CSV, when it had one
}

// A real reading with its true answer, offered for trying the app
export interface Sample {
    features: string;
    actual: string;
}

export interface ModelInfo {
    algorithm: string;
    samples: number;
    cv_accuracy: number;
    cv_roc_auc: number;
}

export interface PredictionHistory {
    id: string;
    timestamp: number;
    inputType: "manual" | "csv";
    inputData: string; // For manual: the 60 values. For CSV: file name
    predictions: PredictionResult[];
    fileName?: string; // Optional, for CSV uploads
}
