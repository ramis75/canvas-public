// ---- Tool Types ----
export type ToolType =
  | "select"
  | "pan"
  | "draw"
  | "rectangle"
  | "circle"
  | "line"
  | "arrow"
  | "text"
  | "image"
  | "eraser";

// ---- Camera ----
export interface Camera {
  x: number; // world-space offset (pan X)
  y: number; // world-space offset (pan Y)
  zoom: number; // scale factor (1.0 = 100%)
}

// ---- Base Element ----
export interface BaseElement {
  id: string;
  type: string;
}

// ---- Freehand ----
export interface FreehandElement extends BaseElement {
  type: "freehand";
  points: number[][]; // [[x, y, pressure], ...]
  color: string;
  strokeWidth: number;
}

// ---- Rectangle ----
export interface RectangleElement extends BaseElement {
  type: "rectangle";
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  fill: string; // 'transparent' for no fill
  strokeWidth: number;
}

// ---- Circle ----
export interface CircleElement extends BaseElement {
  type: "circle";
  cx: number;
  cy: number;
  radius: number;
  color: string;
  fill: string;
  strokeWidth: number;
}

// ---- Line ----
export interface LineElement extends BaseElement {
  type: "line";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  strokeWidth: number;
}

// ---- Arrow ----
export interface ArrowElement extends BaseElement {
  type: "arrow";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  strokeWidth: number;
}

// ---- Text ----
export interface TextElement extends BaseElement {
  type: "text";
  x: number;
  y: number;
  text: string;
  fontSize: number;
  color: string;
  fontFamily: string;
}

// ---- Image ----
export interface ImageElement extends BaseElement {
  type: "image";
  x: number;
  y: number;
  width: number;
  height: number;
  dataURL: string; // base64-encoded image data
}

// ---- Union type ----
export type CanvasElement =
  | FreehandElement
  | RectangleElement
  | CircleElement
  | LineElement
  | ArrowElement
  | TextElement
  | ImageElement;
