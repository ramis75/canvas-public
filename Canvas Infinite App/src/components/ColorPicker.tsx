"use client";

import React, { useState } from "react";
import { useCanvasStore } from "@/store/canvasStore";

const PRESET_COLORS = [
  "#000000",
  "#ffffff",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#6b7280",
];

export default function ColorPicker() {
  const activeColor = useCanvasStore((s) => s.activeColor);
  const setActiveColor = useCanvasStore((s) => s.setActiveColor);
  const fillColor = useCanvasStore((s) => s.fillColor);
  const setFillColor = useCanvasStore((s) => s.setFillColor);
  const [showFill, setShowFill] = useState(false);

  return (
    <div className="flex flex-col gap-2 p-1">
      {/* Stroke color label */}
      <span className="text-[10px] text-gray-400 uppercase tracking-wider">
        Stroke
      </span>

      {/* Stroke color grid */}
      <div className="grid grid-cols-5 gap-1">
        {PRESET_COLORS.map((color) => (
          <button
            key={color}
            onClick={() => setActiveColor(color)}
            className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${
              activeColor === color
                ? "border-blue-500 scale-110"
                : "border-gray-300"
            }`}
            style={{ backgroundColor: color }}
            title={`Stroke: ${color}`}
          />
        ))}
      </div>

      {/* Custom color input */}
      <input
        type="color"
        value={activeColor}
        onChange={(e) => setActiveColor(e.target.value)}
        className="w-8 h-8 cursor-pointer border-0 bg-transparent rounded"
        title="Custom stroke color"
      />

      {/* Fill toggle */}
      <button
        onClick={() => setShowFill(!showFill)}
        className="text-[10px] text-gray-500 hover:text-gray-700 uppercase tracking-wider text-left"
      >
        Fill {showFill ? "▲" : "▼"}
      </button>

      {showFill && (
        <div className="flex flex-col gap-1">
          {/* No fill option */}
          <button
            onClick={() => setFillColor("transparent")}
            className={`w-5 h-5 rounded-full border-2 border-dashed transition-transform hover:scale-110 ${
              fillColor === "transparent"
                ? "border-blue-500 scale-110"
                : "border-gray-300"
            }`}
            title="No fill"
            style={{
              background:
                "repeating-conic-gradient(#ccc 0% 25%, transparent 0% 50%) 50% / 8px 8px",
            }}
          />
          <div className="grid grid-cols-5 gap-1">
            {PRESET_COLORS.map((color) => (
              <button
                key={`fill-${color}`}
                onClick={() => setFillColor(color)}
                className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${
                  fillColor === color
                    ? "border-blue-500 scale-110"
                    : "border-gray-300"
                }`}
                style={{ backgroundColor: color }}
                title={`Fill: ${color}`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
