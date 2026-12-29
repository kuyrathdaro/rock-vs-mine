import React, { useState } from "react";
import { Alert, Box, Button, TextField } from "@mui/material";
import { useHistoryDb } from "../../hooks/useHistoryDb";
import { usePredictSonar } from "../../hooks/usePredictSonarData";
import { BANDS, formatSignal, parseSignal } from "../../lib/signal";
import { emitScene } from "../../scene/sceneEvents";
import { fetchSample } from "../../services/sonarApi";
import { panelSx } from "../../theme";
import PredictResult from "./PredictResult";
import SignalEditor from "./SignalEditor";

const ManualInput: React.FC = () => {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [actual, setActual] = useState<string>(); // true answer, known only for samples
  const { trigger, data, reset, isMutating } = usePredictSonar();
  const { saveToHistory } = useHistoryDb();

  const { values, error: inputError } = parseSignal(text);
  const outOfRange = values.some((v) => v < 0 || v > 1);

  // A result only describes the input it was made from, so editing clears it.
  const changeText = (next: string) => {
    setText(next);
    setActual(undefined);
    setError(null);
    if (data) {
      reset();
      emitScene("idle");
    }
  };

  const loadSample = async (label: "R" | "M") => {
    try {
      const sample = await fetchSample(label);
      changeText(formatSignal(sample.features.split(",").map(Number)));
      setActual(sample.actual);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load a sample.");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (inputError) {
      setError(inputError);
      return;
    }
    try {
      const result = await trigger(values);
      await saveToHistory("manual", values.join(","), [result]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Prediction failed. Please try again.");
    }
  };

  let hint = "Separate values with commas, spaces or new lines.";
  if (text.trim()) hint = inputError ?? `${BANDS} of ${BANDS} values`;
  if (!inputError && outOfRange) hint = "Some values are outside 0 to 1, the range the model was trained on.";

  return (
    <>
      <Box component="form" onSubmit={submit} data-panel sx={panelSx}>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
          <Button size="small" variant="outlined" disabled={isMutating} onClick={() => loadSample("R")}>
            Load a rock reading
          </Button>
          <Button size="small" variant="outlined" disabled={isMutating} onClick={() => loadSample("M")}>
            Load a mine reading
          </Button>
          <Button size="small" color="inherit" disabled={isMutating || !text} onClick={() => changeText("")} sx={{ ml: "auto" }}>
            Clear
          </Button>
        </Box>
        <Box sx={{ pointerEvents: isMutating ? "none" : undefined }}>
          <SignalEditor values={values} onChange={(v) => changeText(formatSignal(v))} />
        </Box>
        <TextField
          label="Sonar values"
          fullWidth
          multiline
          minRows={3}
          maxRows={8}
          margin="normal"
          value={text}
          onChange={(e) => changeText(e.target.value)}
          disabled={isMutating}
          helperText={hint}
          slotProps={{ htmlInput: { spellCheck: false, style: { fontFamily: "ui-monospace, Menlo, monospace", fontSize: "0.85rem" } } }}
        />
        {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
        <Button type="submit" variant="contained" size="large" fullWidth disabled={isMutating} sx={{ mt: 1 }}>
          {isMutating ? "Scanning..." : "Predict"}
        </Button>
      </Box>
      {data && <PredictResult result={data} actual={actual} />}
    </>
  );
};

export default ManualInput;
