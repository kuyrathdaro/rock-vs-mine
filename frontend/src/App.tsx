import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router";
import { ThemeProvider } from "@mui/material";
import Layout from "./components/layout/Layout";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import { theme } from "./theme";

const History = lazy(() => import("./pages/History"));
const TermsPrivacy = lazy(() => import("./pages/terms-privacy"));

function App() {
  return (
    <ThemeProvider theme={theme}>
      <Suspense>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="history" element={<History />} />
            <Route path="terms-privacy" element={<TermsPrivacy />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ThemeProvider>
  );
}

export default App;
