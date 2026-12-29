import React from "react";
import MainForm from "../components/predict/MainForm";
import { useModelInfo } from "../hooks/usePredictSonarData";

const Home: React.FC = () => {
  const { data: model } = useModelInfo();

  return (
    <>
      <header className="flex flex-col items-center justify-center text-center mt-8 mb-6 px-4">
        <h1 className="title-shimmer text-4xl md:text-6xl font-extrabold mb-3 pb-1">Rock vs Mine Prediction</h1>
        <p className="text-xl md:text-2xl text-blue-100 font-medium drop-shadow">
          Predict using <span className="font-bold text-amber-300">Sonar</span> data!
        </p>
        {model && (
          <p className="mt-3 text-sm text-sky-100/90 drop-shadow">
            {model.algorithm} model, right about {Math.round(model.cv_accuracy * 100)}% of the time on unseen
            readings (cross-validated on {model.samples})
          </p>
        )}
      </header>
      <MainForm />
    </>
  );
};

export default Home;
