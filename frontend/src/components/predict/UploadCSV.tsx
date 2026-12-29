import React, { useState } from "react";
import { Alert, Box, Button, Chip, Typography } from "@mui/material";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import { useHistoryDb } from "../../hooks/useHistoryDb";
import { usePredictSonarCSV } from "../../hooks/usePredictSonarData";
import { panelSx } from "../../theme";
import PredictionTable from "./PredictionTable";

const UploadCSV: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const { trigger, data, reset, isMutating } = usePredictSonarCSV();
  const { saveToHistory } = useHistoryDb();

  const choose = (selected?: File) => {
    if (!selected || isMutating) return;
    const isCsv = selected.name.toLowerCase().endsWith(".csv");
    setError(isCsv ? null : "Please choose a .csv file.");
    setFile(isCsv ? selected : null);
    reset();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setError(null);
    try {
      const rows = await trigger(file);
      await saveToHistory("csv", file.name, rows, file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Prediction failed.");
    }
  };

  const mines = data?.filter((r) => r.prediction === "M").length ?? 0;
  const matches = data?.[0]?.actual ? data.filter((r) => r.actual === r.prediction).length : null;

  return (
    <>
      <Box component="form" onSubmit={submit} data-panel sx={panelSx}>
        <Box
          component="label"
          onDragOver={(e: React.DragEvent) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e: React.DragEvent) => {
            e.preventDefault();
            setDragging(false);
            choose(e.dataTransfer.files[0]);
          }}
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 1,
            p: 4,
            cursor: "pointer",
            borderRadius: 2,
            border: "2px dashed",
            borderColor: dragging ? "#38bdf8" : "rgba(125,211,252,0.4)",
            background: dragging ? "rgba(56,189,248,0.18)" : "rgba(3,16,38,0.45)",
            transition: "all 0.2s",
            "&:hover, &:focus-within": { borderColor: "#38bdf8" },
          }}
        >
          <UploadFileIcon sx={{ fontSize: 44, color: "#7dd3fc" }} />
          <Typography sx={{ fontWeight: 600, wordBreak: "break-word" }}>
            {file ? file.name : "Drop a CSV here, or click to choose one"}
          </Typography>
          <Typography variant="body2" sx={{ color: "#bbdefb" }}>
            One reading per row, 60 columns. A header row and an R/M label in column 61 are optional.
          </Typography>
          <input
            type="file"
            accept=".csv"
            className="sr-only"
            onChange={(e) => {
              choose(e.target.files?.[0]);
              e.target.value = ""; // so the same file can be picked again after an edit
            }}
          />
        </Box>
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        <Button type="submit" variant="contained" size="large" fullWidth sx={{ mt: 2 }} disabled={!file || isMutating}>
          {isMutating ? "Scanning..." : "Predict"}
        </Button>
      </Box>
      {data && (
        <>
          <Box role="status" sx={{ mt: 3, display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "center" }}>
            <Chip color="error" label={`${mines} Mine`} />
            <Chip color="success" label={`${data.length - mines} Rock`} />
            {matches !== null && <Chip label={`${matches} of ${data.length} match the labels in your file`} sx={{ background: "rgba(6,22,48,0.85)" }} />}
          </Box>
          <PredictionTable data={data} />
        </>
      )}
    </>
  );
};

export default UploadCSV;
