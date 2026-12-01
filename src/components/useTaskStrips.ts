import { useLayoutEffect, type RefObject } from "react";
import { useTheme } from "./ui";

const BAND_GAP = 2;

export function useTaskStrips(
  ref: RefObject<HTMLElement>,
  strips: readonly (readonly number[])[],
  colorVariables: readonly [string, string] | readonly [string, string, string],
  stripHeight: number,
) {
  const [theme] = useTheme();

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;
    const glyphs = Array.from(container.querySelectorAll<HTMLCanvasElement>("canvas[data-task-strip]"));
    const taskCount = strips[0].length;
    const style = getComputedStyle(container);
    const colors = colorVariables.map((name) => style.getPropertyValue(name).trim());
    const intervals = colors.length - 1;
    const palette = new Map(colors.map((color, index) => [index / intervals, color]));
    let lastWidth = 0;
    let lastRatio = 0;

    const draw = () => {
      const width = container.getBoundingClientRect().width;
      const ratio = window.devicePixelRatio || 1;
      if (!width || (width === lastWidth && ratio === lastRatio)) return;
      const widths = glyphs.map((canvas) => canvas.getBoundingClientRect().width);
      const narrowest = Math.min(...widths);
      if (!narrowest) return;
      lastWidth = width;
      lastRatio = ratio;

      // Use the same wrap point throughout the view and give each task a device pixel.
      const capacity = Math.max(1, Math.floor(narrowest / Math.max(.86, 1 / ratio)));
      const bands = Math.ceil(taskCount / capacity);
      const columns = Math.ceil(taskCount / bands);
      const height = bands * (stripHeight + BAND_GAP) - BAND_GAP;

      glyphs.forEach((canvas, index) => {
        const values = strips[Number(canvas.dataset.taskStrip)];
        canvas.width = Math.round(widths[index] * ratio);
        canvas.height = Math.round(height * ratio);
        canvas.style.height = `${height}px`;
        const context = canvas.getContext("2d");
        if (!context) return;
        context.imageSmoothingEnabled = false;
        values.forEach((value, task) => {
          const column = task % columns;
          const band = Math.floor(task / columns);
          const left = Math.floor(column * canvas.width / columns);
          const right = Math.floor((column + 1) * canvas.width / columns);
          const top = band * (stripHeight + BAND_GAP);
          const y = Math.round(top * ratio);
          let color = palette.get(value);
          if (color === undefined) {
            const position = value * intervals;
            const start = Math.floor(position);
            color = `color-mix(in oklab, ${colors[start]}, ${colors[start + 1]} ${(position - start) * 100}%)`;
            palette.set(value, color);
          }
          context.fillStyle = color;
          context.fillRect(left, y, right - left, Math.round((top + stripHeight) * ratio) - y);
        });
      });
    };

    const observer = new ResizeObserver(draw);
    observer.observe(container);
    window.addEventListener("resize", draw);
    draw();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", draw);
    };
  }, [ref, strips, colorVariables, stripHeight, theme]);
}
