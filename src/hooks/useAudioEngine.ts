import { useCallback, useEffect, useRef, useState } from "react";
import { pitchToFrequency } from "../state/project";
import type { ProjectState, Track } from "../types/project";

function playTone(context: AudioContext, track: Track, frequency: number) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const filter = context.createBiquadFilter();

  oscillator.type = track.name.toLowerCase().includes("bass") ? "sawtooth" : "triangle";
  oscillator.frequency.value = frequency;
  filter.type = "lowpass";
  filter.frequency.value = track.name.toLowerCase().includes("kick") ? 180 : 2400;

  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(track.name.toLowerCase().includes("kick") ? 0.28 : 0.16, context.currentTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.16);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.18);
}

export function useAudioEngine(project: ProjectState) {
  const contextRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<number | null>(null);
  const stepRef = useRef(0);
  const projectRef = useRef(project);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    projectRef.current = project;
  }, [project]);

  const stop = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    stepRef.current = 0;
    setActiveStep(0);
    setIsPlaying(false);
  }, []);

  const tick = useCallback(() => {
    const currentProject = projectRef.current;
    const stepIndex = stepRef.current;
    const context = contextRef.current;

    if (!context) {
      return;
    }

    const hasSolo = currentProject.tracks.some((track) => track.solo);

    currentProject.tracks.forEach((track) => {
      const step = track.steps[stepIndex];
      const audible = !track.muted && (!hasSolo || track.solo);

      if (audible && step?.active) {
        playTone(context, track, pitchToFrequency(step.pitch));
      }
    });

    setActiveStep(stepIndex);
    stepRef.current = (stepIndex + 1) % currentProject.stepsPerBar;
  }, []);

  const play = useCallback(async () => {
    if (!contextRef.current) {
      contextRef.current = new AudioContext();
    }

    await contextRef.current.resume();

    if (intervalRef.current !== null) {
      return;
    }

    setIsPlaying(true);
    tick();
    const stepDuration = (60 / projectRef.current.tempo / 4) * 1000;
    intervalRef.current = window.setInterval(tick, stepDuration);
  }, [tick]);

  useEffect(() => {
    if (!isPlaying || intervalRef.current === null) {
      return;
    }

    window.clearInterval(intervalRef.current);
    const stepDuration = (60 / project.tempo / 4) * 1000;
    intervalRef.current = window.setInterval(tick, stepDuration);
  }, [isPlaying, project.tempo, tick]);

  useEffect(() => stop, [stop]);

  return {
    activeStep,
    isPlaying,
    play,
    stop
  };
}
