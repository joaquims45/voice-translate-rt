import { useEffect, useRef, type FC } from "react";

import { Canvas } from "./styled";
import type { WaveformProps } from "./types";

const BAR = 3;
const GAP = 4;
const STEP_MS = 60;
/** With reduced motion the drawing changes, but does not flow. */
const CALM_STEP_MS = 400;

/** The last seconds of the microphone volume, with the newest in the centre. */
const Waveform: FC<WaveformProps> = ({ read, active, height = 72 }) => {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current!;
    const context = element.getContext("2d")!;
    const colors = getComputedStyle(element);
    const coral = colors.getPropertyValue("--coral");
    const amber = colors.getPropertyValue("--amber");
    const line = colors.getPropertyValue("--edge");
    const step = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? CALM_STEP_MS
      : STEP_MS;
    let levels: number[] = [];
    let frame = 0;
    let last = 0;

    function draw() {
      const ratio = devicePixelRatio;
      const width = element.clientWidth;
      element.width = width * ratio;
      element.height = height * ratio;
      context.scale(ratio, ratio);
      const gradient = context.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, coral);
      gradient.addColorStop(1, amber);
      context.fillStyle = active ? gradient : line;

      const half = Math.floor(width / 2 / (BAR + GAP));
      levels = levels.slice(0, half + 1);
      for (let i = -half; i <= half; i++) {
        const level = levels[Math.abs(i)] ?? 0;
        const fade = 1 - Math.abs(i) / (half + 1);
        const size = Math.max(BAR, level * height * (0.35 + 0.65 * fade));
        context.globalAlpha = 0.25 + 0.75 * fade;
        context.beginPath();
        context.roundRect(width / 2 + i * (BAR + GAP) - BAR / 2, (height - size) / 2, BAR, size, 2);
        context.fill();
      }
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (now - last < step) return;
      last = now;
      levels.unshift(read());
      draw();
    }

    draw();
    if (active) frame = requestAnimationFrame(tick);
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [read, active, height]);

  return <Canvas ref={canvas} style={{ height }} aria-hidden="true" />;
};

export default Waveform;
