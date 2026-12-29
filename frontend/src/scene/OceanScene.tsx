import React, { useEffect, useRef } from "react";
import { startOcean } from "./ocean";
import { onScene, prefersReducedMotion } from "./sceneEvents";

const OceanScene: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const ocean = startOcean(canvasRef.current, prefersReducedMotion());
    const unsubscribe = onScene(ocean.handle);
    return () => {
      unsubscribe();
      ocean.stop();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 w-full h-full pointer-events-none" />;
};

export default OceanScene;
