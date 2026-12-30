import React from "react";
import { Box, Button, Typography } from "@mui/material";
import { panelSx } from "../../theme";

type Props = { onTrySample: (label: "R" | "M") => void };

const Instruction: React.FC<Props> = ({ onTrySample }) => (
  <Box data-panel sx={panelSx}>
    <Typography variant="h5" component="h2" gutterBottom sx={{ fontWeight: "bold", textAlign: "center" }}>
      How it works
    </Typography>
    <Typography gutterBottom>
      A sonar reading is 60 numbers from 0 to 1: how strongly an object echoes at each frequency. The model
      learned from real echoes off rocks and metal cylinders, and tells you which one yours looks like.
    </Typography>
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, my: 2 }}>
      <Button variant="contained" size="large" sx={{ flex: "1 1 200px" }} onClick={() => onTrySample("R")}>
        Try a sample rock
      </Button>
      <Button variant="contained" color="error" size="large" sx={{ flex: "1 1 200px" }} onClick={() => onTrySample("M")}>
        Try a sample mine
      </Button>
    </Box>
    <Typography component="h3" sx={{ mt: 2, fontWeight: "bold" }}>Single reading</Typography>
    <ul className="list-disc pl-5">
      <li>Load a real rock or mine reading, paste your own 60 values, or draw an echo on the chart.</li>
      <li>Click <b>Predict</b> and watch the submarine.</li>
    </ul>
    <Typography component="h3" sx={{ mt: 2, fontWeight: "bold" }}>Upload CSV</Typography>
    <ul className="list-disc pl-5">
      <li>Check many readings at once, one per row.</li>
      <li>Add the true answer (R or M) as column 61 to see how many the model gets right. Data it was
        trained on, such as the bundled dataset, will score unrealistically high.</li>
    </ul>
    <Typography variant="body2" sx={{ mt: 2, color: "rgba(255,255,255,0.8)" }}>
      For learning only. Click anywhere in the open water to send a sonar ping.
    </Typography>
  </Box>
);

export default Instruction;
