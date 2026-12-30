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
                sx={{ "& .MuiTab-root": { color: "#e0f2fe", fontSize: "1rem", "&.Mui-selected": { color: "#7dd3fc" } } }}>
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