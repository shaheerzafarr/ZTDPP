"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import classes from "./HeatmapOverlay.module.css";

/** Jet colormap (blue -> cyan -> yellow -> red); identical to the PDF report. */
export function jet(v) {
  const x = Math.min(1, Math.max(0, v));
  const channel = (offset) => Math.round(255 * Math.min(1, Math.max(0, 1.5 - Math.abs(4 * x - offset))));
  return [channel(3), channel(2), channel(1)];
}

/**
 * Renders a Grad-CAM attribution grid. `explanation` is the backend shape
 * { gridWidth, gridHeight, values[][], region{x,y,width,height} } where region
 * is the fraction of the original image the model looked at. `imageSrc` is an
 * optional picture to draw underneath (the local preview or a retained
 * thumbnail); no image ever leaves the browser for this.
 * `blocked` blurs the picture until the viewer chooses to reveal it.
 */
export default function HeatmapOverlay({ explanation, imageSrc, blocked = false, maxWidth = 520 }) {
  const canvasRef = useRef(null);
  const [opacity, setOpacity] = useState(0.45);
  const [showHeat, setShowHeat] = useState(true);
  const [revealed, setRevealed] = useState(!blocked);

  useEffect(() => setRevealed(!blocked), [blocked]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !explanation?.values?.length) return undefined;
    let cancelled = false;
    const { values, region = { x: 0, y: 0, width: 1, height: 1 } } = explanation;
    const rows = values.length;
    const cols = values[0].length;

    const paint = (img) => {
      if (cancelled) return;
      const aspect = img ? img.naturalHeight / img.naturalWidth : rows / cols;
      const width = Math.min(maxWidth, img?.naturalWidth || maxWidth);
      const height = Math.round(width * aspect);
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, width, height);
      if (img) {
        ctx.filter = revealed ? "none" : "blur(18px)";
        ctx.drawImage(img, 0, 0, width, height);
        ctx.filter = "none";
      } else {
        ctx.fillStyle = "#111827";
        ctx.fillRect(0, 0, width, height);
      }
      if (!showHeat) return;

      // Build the grid at native resolution, then let the browser upsample smoothly.
      const grid = document.createElement("canvas");
      grid.width = cols;
      grid.height = rows;
      const gctx = grid.getContext("2d");
      const pixels = gctx.createImageData(cols, rows);
      values.forEach((row, y) =>
        row.forEach((v, x) => {
          const [r, g, b] = jet(v);
          const i = (y * cols + x) * 4;
          pixels.data[i] = r;
          pixels.data[i + 1] = g;
          pixels.data[i + 2] = b;
          pixels.data[i + 3] = 255;
        }),
      );
      gctx.putImageData(pixels, 0, 0);
      ctx.save();
      ctx.globalAlpha = img ? opacity : 1;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const rx = region.x * width;
      const ry = region.y * height;
      ctx.drawImage(grid, rx, ry, region.width * width, region.height * height);
      ctx.restore();
      if (img && (region.width < 0.999 || region.height < 0.999)) {
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rx + 0.5, ry + 0.5, region.width * width - 1, region.height * height - 1);
      }
    };

    if (imageSrc) {
      const img = new Image();
      img.onload = () => paint(img);
      img.onerror = () => paint(null);
      img.src = imageSrc;
    } else paint(null);
    return () => {
      cancelled = true;
    };
  }, [explanation, imageSrc, opacity, showHeat, revealed, maxWidth]);

  if (!explanation?.values?.length) return null;

  return (
    <figure className={classes.root}>
      <div className={classes.stage}>
        <canvas ref={canvasRef} className={classes.canvas} aria-label="Grad-CAM attribution heatmap" role="img" />
        {imageSrc && !revealed && (
          <button type="button" className={classes.reveal} onClick={() => setRevealed(true)}>
            <Eye size={16} /> This image was rated untrusted. Show it anyway
          </button>
        )}
      </div>
      <div className={classes.controls}>
        <div className={classes.legend} aria-hidden="true">
          <span>low</span>
          <span className={classes.scale} />
          <span>high</span>
        </div>
        {imageSrc && (
          <>
            <label className={classes.slider}>
              Overlay
              <input
                type="range"
                min="0.1"
                max="0.9"
                step="0.05"
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                disabled={!showHeat}
              />
            </label>
            <button type="button" className={classes.toggle} onClick={() => setShowHeat((v) => !v)}>
              {showHeat ? <EyeOff size={14} /> : <Eye size={14} />} {showHeat ? "Hide heatmap" : "Show heatmap"}
            </button>
          </>
        )}
      </div>
      <figcaption className={classes.caption}>
        Grad-CAM over the {explanation.view === "whole" || !explanation.view ? "analysed view" : `"${explanation.view}" view`} ·{" "}
        {explanation.gridWidth}×{explanation.gridHeight} grid
        {explanation.latencyMs ? ` · ${Math.round(explanation.latencyMs)} ms` : ""}. Warm areas influenced the
        &ldquo;{explanation.target === "real" ? "not AI" : "AI-generated"}&rdquo; decision most. It shows where the model
        looked, not proof of manipulation.
        {!imageSrc && " No image is stored by default, so the grid is shown on its own."}
      </figcaption>
    </figure>
  );
}
