import { useCallback, useEffect, useRef, useState } from "react";
import { isTrackAudible } from "../state/playback";
import { pitchToFrequency } from "../state/project";
import type { Channel, ProjectState } from "../types/project";
import type { MetronomeType } from "../types/ui";

interface MetronomeSettings {
  enabled: boolean;
  type: MetronomeType;
}

function playTone(context: AudioContext, channel: Channel, frequency: number) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const pan = context.createStereoPanner();
  const filter = context.createBiquadFilter();

  oscillator.type = channel.name.toLowerCase().includes("bass") ? "sawtooth" : "triangle";
  oscillator.frequency.value = frequency;
  filter.type = "lowpass";
  filter.frequency.value = channel.name.toLowerCase().includes("kick") ? 180 : 2400;

  pan.pan.setValueAtTime(channel.pan, context.currentTime);
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    (channel.name.toLowerCase().includes("kick") ? 0.28 : 0.16) * channel.volume,
    context.currentTime + 0.01
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.16);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(pan);
  pan.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.18);
}

function playMetronome(context: AudioContext, type: MetronomeType, accented: boolean) {
  const now = context.currentTime;
  const output = context.createGain();

  output.gain.setValueAtTime(accented ? 0.22 : 0.14, now);
  output.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  output.connect(context.destination);

  if (type === "Hi-Hat") {
    const bufferSize = Math.floor(context.sampleRate * 0.045);
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);
    const noise = context.createBufferSource();
    const filter = context.createBiquadFilter();

    for (let index = 0; index < bufferSize; index += 1) {
      data[index] = Math.random() * 2 - 1;
    }

    filter.type = "highpass";
    filter.frequency.value = accented ? 7200 : 5600;
    noise.buffer = buffer;
    noise.connect(filter);
    filter.connect(output);
    noise.start(now);
    noise.stop(now + 0.045);
    return;
  }

  const oscillator = context.createOscillator();

  if (type === "Cowbell") {
    const secondOscillator = context.createOscillator();

    oscillator.type = "square";
    secondOscillator.type = "square";
    oscillator.frequency.value = accented ? 760 : 540;
    secondOscillator.frequency.value = accented ? 1140 : 810;
    oscillator.connect(output);
    secondOscillator.connect(output);
    oscillator.start(now);
    secondOscillator.start(now);
    oscillator.stop(now + 0.07);
    secondOscillator.stop(now + 0.07);
    return;
  }

  oscillator.type = type === "Beep" ? "sine" : "square";
  oscillator.frequency.value = type === "Beep" ? (accented ? 1320 : 990) : accented ? 1800 : 1200;
  oscillator.connect(output);
  oscillator.start(now);
  oscillator.stop(now + 0.06);
}

export function useAudioEngine(project: ProjectState, metronome: MetronomeSettings) {
  const contextRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<number | null>(null);
  const stepRef = useRef(0);
  const projectRef = useRef(project);
  const metronomeRef = useRef(metronome);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    projectRef.current = project;
  }, [project]);

  useEffect(() => {
    metronomeRef.current = metronome;
  }, [metronome]);

  const stop = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    stepRef.current = 0;
    setActiveStep(0);
    setIsPlaying(false);
  }, []);

  const pause = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setIsPlaying(false);
  }, []);

  const tick = useCallback(() => {
    const currentProject = projectRef.current;
    const stepIndex = stepRef.current;
    const patternStepIndex = stepIndex % currentProject.stepsPerBar;
    const context = contextRef.current;

    if (!context) {
      return;
    }

    const hasSolo = currentProject.channels.some((channel) => channel.solo);
    const stepsPerBeat = Math.max(1, Math.round(currentProject.stepsPerBar / 4));
    const metronomeSettings = metronomeRef.current;

    if (metronomeSettings.enabled && patternStepIndex % stepsPerBeat === 0) {
      playMetronome(context, metronomeSettings.type, patternStepIndex === 0);
    }

    currentProject.channels.forEach((channel) => {
      const step = channel.steps[patternStepIndex];
      const audible = isTrackAudible(channel) && (!hasSolo || channel.solo);

      if (audible && step?.active) {
        playTone(context, channel, pitchToFrequency(step.pitch));
      }
    });

    setActiveStep(stepIndex);
    stepRef.current = stepIndex + 1;
  }, []);

  const seek = useCallback((step: number) => {
    const nextStep = Math.max(0, Math.floor(step));

    stepRef.current = nextStep;
    setActiveStep(nextStep);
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
    pause,
    play,
    seek,
    stop
  };
}
