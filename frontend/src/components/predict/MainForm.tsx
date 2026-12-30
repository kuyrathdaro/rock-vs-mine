import React, { useState } from "react";
import { Tabs, Tab, Box } from "@mui/material";
import Instruction from "./Instruction";
import ManualInput from "./ManualInput";
import UploadCSV from "./UploadCSV";

const MainForm: React.FC = () => {
    const [tabIndex, setTabIndex] = useState(0);
    const [sample, setSample] = useState<"R" | "M">(); // chosen on the first tab, run on the second

    const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
        setTabIndex(newValue);
        setSample(undefined);
    };

    const trySample = (label: "R" | "M") => {
        setSample(label);
        setTabIndex(1);
    };

    return (
        <Box sx={{ width: "100%" }}>
            <Tabs value={tabIndex} onChange={handleTabChange} centered
                sx={{
                    "& .MuiTab-root": {
                        color: "#e0f2fe",
                        "&.Mui-selected": { color: "#7dd3fc" },
                        // On phones the three tabs share the width equally, so none is cut off
                        flex: { xs: "1 1 0", sm: "0 1 auto" },
                        minWidth: { xs: 0, sm: 90 },
                        px: { xs: 0.25, sm: 2 },
                        letterSpacing: { xs: "normal", sm: "0.02857em" },
                        fontSize: { xs: "0.875rem", sm: "1rem" },
                        whiteSpace: "nowrap",
                    },
                }}>
                <Tab label="How it works" />
                <Tab label="Single reading" />
                <Tab label="Upload CSV" />
            </Tabs>
            <Box sx={{
                p: { xs: 1.5, sm: 3 },
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
            }}>
                {tabIndex === 0 && (
                    <Instruction onTrySample={trySample} />
                )}
                {tabIndex === 1 && (
                    <ManualInput sample={sample} />
                )}
                {tabIndex === 2 && (
                    <UploadCSV />
                )}
            </Box>
        </Box>
    );
};

export default MainForm;