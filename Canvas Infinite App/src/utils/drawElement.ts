import {
  CanvasElement,
  FreehandElement,
  RectangleElement,
  CircleElement,
  LineElement,
  ArrowElement,
  TextElement,
  ImageElement,
  Camera,
} from "@/types/canvas";
import { getStroke } from "perfect-freehand";
import { screenToWorld } from "@/utils/coordinates";

// Module-level image cache to avoid re-creating Image objects every frame
const imageCache = new Map<string, HTMLImageElement>();

/**
 * Clean up cached images for elements that no longer exist.
 */
export function cleanImageCache(elementIds: Set<string>): void {
  for (const id of imageCache.keys()) {
    if (!elementIds.has(id)) {
      imageCache.delete(id);
    }
  }
}

/**
 * Draw a single element on the canvas context.
 */
export function drawElement(
  ctx: CanvasRenderingContext2D,
  element: CanvasElement
): void {
  switch (element.type) {
    case "freehand":
      drawFreehand(ctx, element);
      break;
    case "rectangle":
      drawRectangle(ctx, element);
      break;
    case "circle":
      drawCircle(ctx, element);
      break;
    case "line":
      drawLine(ctx, element);
      break;
    case "arrow":
      drawArrow(ctx, element);
      break;
    case "text":
      drawText(ctx, element);
      break;
    case "image":
      drawImage(ctx, element);
      break;
  }
}

/**
 * Draw a freehand stroke using perfect-freehand.
 */
function drawFreehand(
  ctx: CanvasRenderingContext2D,
  element: FreehandElement
): void {
  if (element.points.length < 2) return;

  const outlinePoints = getStroke(element.points, {
    size: element.strokeWidth * 3,
    thinning: 0.5,
    smoothing: 0.5,
    streamline: 0.5,
    simulatePressure: true,
  });

  if (outlinePoints.length === 0) return;

  ctx.fillStyle = element.color;
  ctx.beginPath();

  const [firstPoint, ...restPoints] = outlinePoints;
  ctx.moveTo(firstPoint[0], firstPoint[1]);

  for (let i = 0; i < restPoints.length - 1; i++) {
    const current = restPoints[i];
    const next = restPoints[i + 1];
    const midX = (current[0] + next[0]) / 2;
    const midY = (current[1] + next[1]) / 2;
    ctx.quadraticCurveTo(current[0], current[1], midX, midY);
  }

  if (restPoints.length > 0) {
    const lastPoint = restPoints[restPoints.length - 1];
    ctx.lineTo(lastPoint[0], lastPoint[1]);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Draw a rectangle element.
 */
function drawRectangle(
  ctx: CanvasRenderingContext2D,
  element: RectangleElement
): void {
  if (element.fill && element.fill !== "transparent") {
    ctx.fillStyle = element.fill;
    ctx.fillRect(element.x, element.y, element.width, element.height);
  }
  ctx.strokeStyle = element.color;
  ctx.lineWidth = element.strokeWidth;
  ctx.lineJoin = "round";
  ctx.strokeRect(element.x, element.y, element.width, element.height);
}

/**
 * Draw a circle element.
 */
function drawCircle(
  ctx: CanvasRenderingContext2D,
  element: CircleElement
): void {
  ctx.beginPath();
  ctx.arc(element.cx, element.cy, Math.abs(element.radius), 0, Math.PI * 2);
  if (element.fill && element.fill !== "transparent") {
    ctx.fillStyle = element.fill;
    ctx.fill();
  }
  ctx.strokeStyle = element.color;
  ctx.lineWidth = element.strokeWidth;
  ctx.stroke();
}

/**
 * Draw a line element.
 */
function drawLine(ctx: CanvasRenderingContext2D, element: LineElement): void {
  ctx.beginPath();
  ctx.moveTo(element.x1, element.y1);
  ctx.lineTo(element.x2, element.y2);
  ctx.strokeStyle = element.color;
  ctx.lineWidth = element.strokeWidth;
  ctx.lineCap = "round";
  ctx.stroke();
}

/**
 * Draw an arrow element (line with arrowhead).
 */
function drawArrow(ctx: CanvasRenderingContext2D, element: ArrowElement): void {
  // Draw the line shaft
  ctx.beginPath();
  ctx.moveTo(element.x1, element.y1);
  ctx.lineTo(element.x2, element.y2);
  ctx.strokeStyle = element.color;
  ctx.lineWidth = element.strokeWidth;
  ctx.lineCap = "round";
  ctx.stroke();

  // Draw the arrowhead
  const angle = Math.atan2(element.y2 - element.y1, element.x2 - element.x1);
  const headLength = Math.max(element.strokeWidth * 4, 15);
  const headAngle = Math.PI / 6; // 30 degrees

  ctx.beginPath();
  ctx.moveTo(element.x2, element.y2);
  ctx.lineTo(
    element.x2 - headLength * Math.cos(angle - headAngle),
    element.y2 - headLength * Math.sin(angle - headAngle)
  );
  ctx.moveTo(element.x2, element.y2);
  ctx.lineTo(
    element.x2 - headLength * Math.cos(angle + headAngle),
    element.y2 - headLength * Math.sin(angle + headAngle)
  );
  ctx.strokeStyle = element.color;
  ctx.lineWidth = element.strokeWidth;
  ctx.lineCap = "round";
  ctx.stroke();
}

/**
 * Draw a text element.
 */
function drawText(ctx: CanvasRenderingContext2D, element: TextElement): void {
  ctx.font = `${element.fontSize}px ${element.fontFamily}`;
  ctx.fillStyle = element.color;
  ctx.textBaseline = "top";

  const lines = element.text.split("\n");
  lines.forEach((line, index) => {
    ctx.fillText(line, element.x, element.y + index * element.fontSize * 1.2);
  });
}

/**
 * Draw an image element.
 */
function drawImage(ctx: CanvasRenderingContext2D, element: ImageElement): void {
  let img = imageCache.get(element.id);
  if (!img) {
    img = new Image();
    img.src = element.dataURL;
    imageCache.set(element.id, img);
  }

  if (img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, element.x, element.y, element.width, element.height);
  }
}

/**
 * Get the bounding box of an element in world coordinates.
 */
export function getElementBounds(element: CanvasElement): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  switch (element.type) {
    case "rectangle":
      return {
        x: element.x,
        y: element.y,
        width: element.width,
        height: element.height,
      };
    case "circle":
      return {
        x: element.cx - element.radius,
        y: element.cy - element.radius,
        width: element.radius * 2,
        height: element.radius * 2,
      };
    case "line":
    case "arrow": {
      const minX = Math.min(element.x1, element.x2);
      const minY = Math.min(element.y1, element.y2);
      const maxX = Math.max(element.x1, element.x2);
      const maxY = Math.max(element.y1, element.y2);
      return {
        x: minX,
        y: minY,
        width: maxX - minX || 1,
        height: maxY - minY || 1,
      };
    }
    case "text": {
      const lineCount = element.text.split("\n").length;
      const approxWidth = element.text.length * element.fontSize * 0.6;
      const approxHeight = lineCount * element.fontSize * 1.2;
      return {
        x: element.x,
        y: element.y,
        width: approxWidth,
        height: approxHeight,
      };
    }
    case "image":
      return {
        x: element.x,
        y: element.y,
        width: element.width,
        height: element.height,
      };
    case "freehand": {
      if (element.points.length === 0)
        return { x: 0, y: 0, width: 0, height: 0 };
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;
      for (const pt of element.points) {
        if (pt[0] < minX) minX = pt[0];
        if (pt[1] < minY) minY = pt[1];
        if (pt[0] > maxX) maxX = pt[0];
        if (pt[1] > maxY) maxY = pt[1];
      }
      const padding = element.strokeWidth * 2;
      return {
        x: minX - padding,
        y: minY - padding,
        width: maxX - minX + padding * 2 || 1,
        height: maxY - minY + padding * 2 || 1,
      };
    }
    default:
      return { x: 0, y: 0, width: 0, height: 0 };
  }
}

/**
 * Draw a selection highlight around an element.
 */
export function drawSelectionBox(
  ctx: CanvasRenderingContext2D,
  element: CanvasElement,
  zoom: number
): void {
  const bounds = getElementBounds(element);
  const padding = 8;

  ctx.strokeStyle = "#0ea5e9"; // sky-500
  ctx.lineWidth = 2 / zoom; // constant screen-space width
  ctx.setLineDash([6 / zoom, 4 / zoom]);
  ctx.strokeRect(
    bounds.x - padding,
    bounds.y - padding,
    bounds.width + padding * 2,
    bounds.height + padding * 2
  );
  ctx.setLineDash([]);
}

/**
 * Draw a dot grid background that moves with the camera.
 */
export function drawGrid(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  canvasWidth: number,
  canvasHeight: number
): void {
  const gridSize = 40;
  const dotRadius = 1.5;

  const topLeft = screenToWorld(0, 0, camera);
  const bottomRight = screenToWorld(canvasWidth, canvasHeight, camera);

  const startX = Math.floor(topLeft.x / gridSize) * gridSize;
  const startY = Math.floor(topLeft.y / gridSize) * gridSize;

  ctx.fillStyle = "#d1d5db"; // gray-300

  for (let x = startX; x < bottomRight.x; x += gridSize) {
    for (let y = startY; y < bottomRight.y; y += gridSize) {
      ctx.beginPath();
      ctx.arc(x, y, dotRadius / camera.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
