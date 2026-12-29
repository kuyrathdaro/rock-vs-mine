import { createTheme } from "@mui/material";

export const theme = createTheme({
  palette: { mode: "dark", primary: { main: "#38bdf8" }, error: { main: "#f87171" }, success: { main: "#4ade80" } },
  shape: { borderRadius: 10 },
  typography: { button: { textTransform: "none", fontWeight: 600 } },
});

/** Frosted glass panel used by every card on the home page. */
export const panelSx = {
  backdropFilter: "blur(10px)",
  background: "linear-gradient(160deg, rgba(12,46,84,0.72), rgba(6,22,48,0.82))",
  border: "1px solid rgba(125,211,252,0.28)",
  borderRadius: 3,
  boxShadow: "0 12px 40px rgba(0,10,30,0.5), inset 0 1px 0 rgba(255,255,255,0.08)",
  maxWidth: 600,
  width: "100%",
  p: { xs: 2, sm: 4 },
  mx: "auto",
  color: "#fff",
} as const;
