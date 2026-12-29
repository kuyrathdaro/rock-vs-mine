import React, { useEffect, useRef } from "react";
import { Box, Typography } from "@mui/material";
import mineIcon from "../../assets/mine-light.svg";
import rockIcon from "../../assets/rock.svg";
import type { PredictionResult } from "../../types";

const PredictResult: React.FC<{ result: PredictionResult; actual?: string }> = ({ result, actual }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isMine = result.prediction === "M";
  const percent = Math.round((result.confidence ?? 0) * 100);

  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  return (
    <Box
      ref={ref}
      role="status"
      data-panel
      sx={{
        mt: 3,
        p: 3,
        borderRadius: 3,
        maxWidth: 600,
        width: "100%",
        mx: "auto",
        display: "flex",
        alignItems: "center",
        gap: 3,
        color: "#fff",
        border: "1px solid",
        borderColor: isMine ? "rgba(248,113,113,0.7)" : "rgba(110,231,183,0.6)",
        background: isMine
          ? "linear-gradient(135deg, rgba(153,27,27,0.92), rgba(69,10,10,0.94))"
          : "linear-gradient(135deg, rgba(6,95,90,0.92), rgba(8,47,73,0.94))",
        boxShadow: isMine ? "0 0 50px rgba(239,68,68,0.45)" : "0 0 50px rgba(52,211,153,0.35)",
        animation: "surface-in 0.6s cubic-bezier(.2,1.3,.4,1)",
      }}
    >
      <Box
        component="img"
        src={isMine ? mineIcon : rockIcon}
        alt=""
        sx={{
          width: 76,
          height: 76,
          flexShrink: 0,
          animation: isMine ? "result-spin 5s linear infinite" : "result-bob 3s ease-in-out infinite",
          "@keyframes result-spin": { to: { transform: "rotate(360deg)" } },
          "@keyframes result-bob": { "50%": { transform: "translateY(-7px) rotate(4deg)" } },
        }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 800 }}>
          {isMine ? "💥 KABOOM! It's a Mine!" : "All clear! It's a Rock."}
        </Typography>
        <Box sx={{ mt: 1.5, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.18)", overflow: "hidden" }}>
          <Box
            sx={{
              height: "100%",
              width: `${percent}%`,
              borderRadius: 4,
              background: isMine ? "#fca5a5" : "#6ee7b7",
              transformOrigin: "left",
              animation: "result-fill 0.9s 0.2s ease-out backwards",
              "@keyframes result-fill": { from: { transform: "scaleX(0)" } },
            }}
          />
        </Box>
        <Typography variant="body2" sx={{ mt: 1 }}>
          {percent}% confidence{percent < 65 && ". A close call, so don't rely on this one"}
        </Typography>
        {actual && (
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            {actual === result.prediction ? "✓ Correct" : "✗ Wrong"}: this sample really is a{" "}
            {actual === "M" ? "mine" : "rock"}. The model had never seen it.
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default PredictResult;
