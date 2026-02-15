"use client";

import React from "react";
import { useCanvasStore } from "@/store/canvasStore";
import { ToolType } from "@/types/canvas";
import {
  MousePointer2,
  Hand,
  Pencil,
  Square,
  Circle,
  Minus,
  ArrowRight,
  Type,
  ImageIcon,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Copy,
  ClipboardPaste,
  CopyPlus,
  ArrowUpToLine,
  ArrowDownToLine,
  ChevronUp,
  ChevronDown,
  FileImage,
  FileCode,
  LucideIcon,
} from "lucide-react";
import ColorPicker from "./ColorPicker";
import { exportToPNG, exportToSVG } from "@/utils/exportCanvas";

const tools: {
  type: ToolType;
  icon: LucideIcon;
  label: string;
  shortcut: string;
}[] = [
  { type: "select", icon: MousePointer2, label: "Select", shortcut: "V" },
  { type: "pan", icon: Hand, label: "Pan", shortcut: "H" },
  { type: "draw", icon: Pencil, label: "Draw", shortcut: "D" },
  { type: "rectangle", icon: Square, label: "Rectangle", shortcut: "R" },
  { type: "circle", icon: Circle, label: "Circle", shortcut: "C" },
  { type: "line", icon: Minus, label: "Line", shortcut: "L" },
  { type: "arrow", icon: ArrowRight, label: "Arrow", shortcut: "A" },
  { type: "text", icon: Type, label: "Text", shortcut: "T" },
  { type: "image", icon: ImageIcon, label: "Image", shortcut: "I" },
  { type: "eraser", icon: Eraser, label: "Eraser", shortcut: "E" },
];

function ToolButton({
  icon: Icon,
  label,
  shortcut,
  isActive,
  onClick,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  isActive?: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={`${label}${shortcut ? ` (${shortcut})` : ""}`}
      className={`p-2 rounded-lg transition-colors ${
        isActive
          ? "bg-blue-100 text-blue-700"
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
      } ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <Icon size={20} />
    </button>
  );
}

function SmallButton({
  icon: Icon,
  label,
  onClick,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={`p-1.5 rounded-md transition-colors text-gray-500 hover:bg-gray-100 hover:text-gray-800 ${
        disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <Icon size={16} />
    </button>
  );
}

export default function Toolbar() {
  const activeTool = useCanvasStore((s) => s.activeTool);
  const setTool = useCanvasStore((s) => s.setTool);
  const strokeWidth = useCanvasStore((s) => s.strokeWidth);
  const setStrokeWidth = useCanvasStore((s) => s.setStrokeWidth);
  const fontSize = useCanvasStore((s) => s.fontSize);
  const setFontSize = useCanvasStore((s) => s.setFontSize);
  const selectedElementId = useCanvasStore((s) => s.selectedElementId);
  const clipboard = useCanvasStore((s) => s.clipboard);
  const undo = useCanvasStore((s) => s.undo);
  const redo = useCanvasStore((s) => s.redo);
  const deleteElement = useCanvasStore((s) => s.deleteElement);
  const pushHistory = useCanvasStore((s) => s.pushHistory);
  const clearCanvas = useCanvasStore((s) => s.clearCanvas);
  const camera = useCanvasStore((s) => s.camera);
  const setCamera = useCanvasStore((s) => s.setCamera);
  const elements = useCanvasStore((s) => s.elements);

  // Clipboard
  const copyElement = useCanvasStore((s) => s.copyElement);
  const pasteElement = useCanvasStore((s) => s.pasteElement);
  const duplicateElement = useCanvasStore((s) => s.duplicateElement);

  // Layer ordering
  const bringToFront = useCanvasStore((s) => s.bringToFront);
  const sendToBack = useCanvasStore((s) => s.sendToBack);
  const moveUp = useCanvasStore((s) => s.moveUp);
  const moveDown = useCanvasStore((s) => s.moveDown);

  const handleDelete = () => {
    if (selectedElementId) {
      pushHistory();
      deleteElement(selectedElementId);
    }
  };

  const zoomIn = () => {
    const newZoom = Math.min(camera.zoom * 1.2, 10);
    setCamera({ zoom: newZoom });
  };

  const zoomOut = () => {
    const newZoom = Math.max(camera.zoom / 1.2, 0.1);
    setCamera({ zoom: newZoom });
  };

  const resetView = () => {
    setCamera({ x: 0, y: 0, zoom: 1 });
  };

  const handleExportPNG = () => {
    exportToPNG(elements);
  };

  const handleExportSVG = () => {
    exportToSVG(elements);
  };

  const hasSelection = !!selectedElementId;

  return (
    <>
      {/* Main tool sidebar */}
      <div className="fixed left-4 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-1 bg-white rounded-xl shadow-lg border border-gray-200 p-2 max-h-[90vh] overflow-y-auto">
        {/* Tool buttons */}
        {tools.map((tool) => (
          <ToolButton
            key={tool.type}
            icon={tool.icon}
            label={tool.label}
            shortcut={tool.shortcut}
            isActive={activeTool === tool.type}
            onClick={() => setTool(tool.type)}
          />
        ))}

        {/* Divider */}
        <div className="w-full h-px bg-gray-200 my-1" />

        {/* Color picker */}
        <ColorPicker />

        {/* Divider */}
        <div className="w-full h-px bg-gray-200 my-1" />

        {/* Stroke width */}
        <div className="flex flex-col items-center gap-1 px-1">
          <span className="text-[10px] text-gray-400 uppercase tracking-wider">
            Width
          </span>
          <input
            type="range"
            min={1}
            max={20}
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
            className="w-16 h-1 accent-blue-500"
          />
          <span className="text-[10px] text-gray-500">{strokeWidth}px</span>
        </div>

        {/* Font size (show when text tool active) */}
        {activeTool === "text" && (
          <div className="flex flex-col items-center gap-1 px-1">
            <span className="text-[10px] text-gray-400 uppercase tracking-wider">
              Font
            </span>
            <input
              type="range"
              min={12}
              max={72}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-16 h-1 accent-blue-500"
            />
            <span className="text-[10px] text-gray-500">{fontSize}px</span>
          </div>
        )}

        {/* Divider */}
        <div className="w-full h-px bg-gray-200 my-1" />

        {/* Undo / Redo */}
        <ToolButton
          icon={Undo2}
          label="Undo"
          shortcut="Ctrl+Z"
          onClick={undo}
        />
        <ToolButton
          icon={Redo2}
          label="Redo"
          shortcut="Ctrl+Shift+Z"
          onClick={redo}
        />

        {/* Delete selected */}
        <ToolButton
          icon={Trash2}
          label="Delete"
          shortcut="Del"
          onClick={handleDelete}
          disabled={!hasSelection}
        />
      </div>

      {/* Right sidebar — context actions (shown when element selected) */}
      {hasSelection && (
        <div className="fixed right-4 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-0.5 bg-white rounded-xl shadow-lg border border-gray-200 p-2">
          {/* Clipboard actions */}
          <span className="text-[10px] text-gray-400 uppercase tracking-wider px-1 mb-1">
            Clipboard
          </span>
          <SmallButton
            icon={Copy}
            label="Copy (Ctrl+C)"
            onClick={copyElement}
          />
          <SmallButton
            icon={ClipboardPaste}
            label="Paste (Ctrl+V)"
            onClick={pasteElement}
            disabled={!clipboard}
          />
          <SmallButton
            icon={CopyPlus}
            label="Duplicate (Ctrl+D)"
            onClick={duplicateElement}
          />

          {/* Divider */}
          <div className="w-full h-px bg-gray-200 my-1.5" />

          {/* Layer ordering */}
          <span className="text-[10px] text-gray-400 uppercase tracking-wider px-1 mb-1">
            Layers
          </span>
          <SmallButton
            icon={ArrowUpToLine}
            label="Bring to Front"
            onClick={bringToFront}
          />
          <SmallButton
            icon={ChevronUp}
            label="Move Up"
            onClick={moveUp}
          />
          <SmallButton
            icon={ChevronDown}
            label="Move Down"
            onClick={moveDown}
          />
          <SmallButton
            icon={ArrowDownToLine}
            label="Send to Back"
            onClick={sendToBack}
          />
        </div>
      )}

      {/* Bottom-right controls */}
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2 bg-white rounded-lg shadow-md border border-gray-200 px-3 py-1.5">
        {/* Export buttons */}
        <button
          onClick={handleExportPNG}
          className="flex items-center gap-1 text-gray-500 hover:text-gray-700 p-1 cursor-pointer"
          title="Export as PNG"
          disabled={elements.length === 0}
        >
          <FileImage size={16} />
          <span className="text-xs">PNG</span>
        </button>
        <button
          onClick={handleExportSVG}
          className="flex items-center gap-1 text-gray-500 hover:text-gray-700 p-1 cursor-pointer"
          title="Export as SVG"
          disabled={elements.length === 0}
        >
          <FileCode size={16} />
          <span className="text-xs">SVG</span>
        </button>

        <div className="w-px h-4 bg-gray-200 mx-1" />

        {/* Zoom controls */}
        <button
          onClick={zoomOut}
          className="text-gray-500 hover:text-gray-700 p-1 cursor-pointer"
          title="Zoom out"
        >
          <ZoomOut size={16} />
        </button>
        <span className="text-xs text-gray-600 min-w-[40px] text-center select-none">
          {Math.round(camera.zoom * 100)}%
        </span>
        <button
          onClick={zoomIn}
          className="text-gray-500 hover:text-gray-700 p-1 cursor-pointer"
          title="Zoom in"
        >
          <ZoomIn size={16} />
        </button>
        <div className="w-px h-4 bg-gray-200 mx-1" />
        <button
          onClick={resetView}
          className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
          title="Reset view"
        >
          <RotateCcw size={14} />
        </button>
        <div className="w-px h-4 bg-gray-200 mx-1" />
        <button
          onClick={clearCanvas}
          className="text-xs text-gray-400 hover:text-red-500 px-1 cursor-pointer"
          title="Clear canvas"
        >
          Clear
        </button>
      </div>
    </>
  );
}
