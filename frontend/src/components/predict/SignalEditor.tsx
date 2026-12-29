import React, { useRef, useState } from "react";
import { Box, Typography } from "@mui/material";
import { BANDS } from "../../lib/signal";

const PITCH = 10;
const WIDTH = BANDS * PITCH;
const HEIGHT = 150;

type Props = { values: number[]; onChange: (values: number[]) => void };

/** Bar chart of the 60 readings. Drag across it to draw or reshape the echo. */
const SignalEditor: React.FC<Props> = ({ values, onChange }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const lastBand = useRef<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);

  const locate = (e: React.PointerEvent) => {
    const box = svgRef.current!.getBoundingClientRect();
    const band = Math.floor(((e.clientX - box.left) / box.width) * BANDS);
    const level = 1 - (e.clientY - box.top) / box.height;
    return {
      band: Math.min(BANDS - 1, Math.max(0, band)),
      level: Math.round(Math.min(1, Math.max(0, level)) * 1000) / 1000,
    };
  };

  const paint = (e: React.PointerEvent) => {
    const { band, level } = locate(e);
    const next = Array.from({ length: BANDS }, (_, i) => values[i] ?? 0);
    // Fill the bands skipped by a fast drag, blending from the last one painted.
    const from = lastBand.current ?? band;
    const start = next[from];
    const steps = Math.abs(band - from);
    for (let s = 1; s <= steps; s++) {
      next[from + Math.sign(band - from) * s] = Math.round((start + ((level - start) * s) / steps) * 1000) / 1000;
    }
    next[band] = level;
    lastBand.current = band;
    onChange(next);
  };

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5, color: "rgba(255,255,255,0.75)" }}>
        <Typography variant="caption">Echo strength per frequency band</Typography>
        <Typography variant="caption" sx={{ fontVariantNumeric: "tabular-nums", color: "#fff" }}>
          {hover !== null && values[hover] !== undefined ? `Band ${hover + 1}: ${values[hover]}` : "Drag to draw"}
        </Typography>
      </Box>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Bar chart of the 60 sonar values listed in the text box below"
        style={{ width: "100%", height: HEIGHT, display: "block", cursor: "crosshair", touchAction: "none", background: "rgba(3,16,38,0.6)", borderRadius: 8 }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          lastBand.current = null;
          paint(e);
        }}
        onPointerMove={(e) => {
          setHover(locate(e).band);
          if (e.buttons & 1) paint(e);
        }}
        onPointerLeave={() => setHover(null)}
      >
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1={0} x2={WIDTH} y1={HEIGHT * g} y2={HEIGHT * g} stroke="rgba(255,255,255,0.09)" />
        ))}
        {hover !== null && <rect x={hover * PITCH} width={PITCH} height={HEIGHT} fill="rgba(255,255,255,0.08)" />}
        {values.slice(0, BANDS).map((v, i) => {
          const h = Math.max(2, Math.min(1, Math.max(0, v)) * HEIGHT);
          return (
            <rect key={i} x={i * PITCH + 1} y={HEIGHT - h} width={PITCH - 2} height={h + 4} rx={3} fill={hover === i ? "#7dd3fc" : "#38a5e0"} />
          );
        })}
      </svg>
      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 0.5, color: "rgba(255,255,255,0.65)" }}>
        <Typography variant="caption">Band 1 (low)</Typography>
        <Typography variant="caption">Scale 0 to 1</Typography>
        <Typography variant="caption">Band 60 (high)</Typography>
      </Box>
    </Box>
  );
};

export default SignalEditor;
