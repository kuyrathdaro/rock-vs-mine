import React, { useEffect, useEffectEvent, useState } from "react";
import { Alert, Box, Button, TextField } from "@mui/material";
import { useHistoryDb } from "../../hooks/useHistoryDb";
import { usePredictSonar } from "../../hooks/usePredictSonarData";
import { BANDS, formatSignal, parseSignal } from "../../lib/signal";
import { emitScene } from "../../scene/sceneEvents";
import { fetchSample } from "../../services/sonarApi";
import type { Sample } from "../../types";
import { panelSx } from "../../theme";
import PredictResult from "./PredictResult";
import SignalEditor from "./SignalEditor";

type Props = {
  /** Load and classify a sample of this kind straight away. */
  sample?: "R" | "M";
};

const ManualInput: React.FC<Props> = ({ sample }) => {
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

  const applySample = ({ features, actual }: Sample) => {
    const loaded = features.split(",").map(Number);
    changeText(formatSignal(loaded));
    setActual(actual);
    return loaded;
  };

  const predict = async (input: number[]) => {
    try {
      const result = await trigger(input);
      await saveToHistory("manual", input.join(","), [result]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Prediction failed. Please try again.");
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(inputError);
    if (!inputError) predict(values);
  };

  const runSample = useEffectEvent((loaded: Sample) => predict(applySample(loaded)));

  useEffect(() => {
    if (!sample) return;
    let left = false; // the visitor may switch tabs before the sample arrives
    fetchSample(sample)
      .then((loaded) => {
        if (!left) runSample(loaded);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load a sample."));
    return () => {
      left = true;
    };
  }, [sample]);

  let hint = "Separate values with commas, spaces or new lines.";
  if (text.trim()) hint = inputError ?? `${BANDS} of ${BANDS} values`;
  if (!inputError && outOfRange) hint = "Some values are outside 0 to 1, the range the model was trained on.";

  return (
    <>
      <Box component="form" onSubmit={submit} data-panel sx={panelSx}>
        <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1 }}>
          <Button size="small" color="inherit" disabled={isMutating || !text} onClick={() => changeText("")}>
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
