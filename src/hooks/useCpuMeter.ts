import { useEffect, useState } from "react";

const SAMPLE_INTERVAL_MS = 1000;
const PROBE_INTERVAL_MS = 100;
const SMOOTHING = 0.35;

export function useCpuMeter() {
  const [cpuLoad, setCpuLoad] = useState(0);

  useEffect(() => {
    let expectedProbeTime = performance.now() + PROBE_INTERVAL_MS;
    let blockedTime = 0;
    let smoothedLoad = 0;

    const probeId = window.setInterval(() => {
      const now = performance.now();
      const drift = Math.max(0, now - expectedProbeTime);

      blockedTime += drift;
      expectedProbeTime = now + PROBE_INTERVAL_MS;
    }, PROBE_INTERVAL_MS);

    const sampleId = window.setInterval(() => {
      const measuredLoad = Math.min(100, Math.round((blockedTime / SAMPLE_INTERVAL_MS) * 100));

      smoothedLoad = smoothedLoad * (1 - SMOOTHING) + measuredLoad * SMOOTHING;
      setCpuLoad(Math.round(smoothedLoad));
      blockedTime = 0;
    }, SAMPLE_INTERVAL_MS);

    return () => {
      window.clearInterval(probeId);
      window.clearInterval(sampleId);
    };
  }, []);

  return cpuLoad;
}
