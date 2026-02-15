import {
  CanvasElement,
  FreehandElement,
  RectangleElement,
  CircleElement,
  LineElement,
  ArrowElement,
  TextElement,
  ImageElement,
} from "@/types/canvas";

/**
 * Test if a world-space point (wx, wy) hits an element.
 * Returns true if the point is within the element's bounds.
 */
export function hitTest(
  element: CanvasElement,
  wx: number,
  wy: number
): boolean {
  switch (element.type) {
    case "rectangle":
      return hitTestRectangle(element, wx, wy);
    case "circle":
      return hitTestCircle(element, wx, wy);
    case "line":
      return hitTestLine(element, wx, wy);
    case "arrow":
      return hitTestLine(element as unknown as LineElement, wx, wy);
    case "text":
      return hitTestText(element, wx, wy);
    case "image":
      return hitTestImage(element, wx, wy);
    case "freehand":
      return hitTestFreehand(element, wx, wy);
    default:
      return false;
  }
}

function hitTestRectangle(
  el: RectangleElement,
  wx: number,
  wy: number
): boolean {
  return (
    wx >= el.x &&
    wx <= el.x + el.width &&
    wy >= el.y &&
    wy <= el.y + el.height
  );
}

function hitTestCircle(el: CircleElement, wx: number, wy: number): boolean {
  const dx = wx - el.cx;
  const dy = wy - el.cy;
  return dx * dx + dy * dy <= el.radius * el.radius;
}

function hitTestLine(
  el: LineElement | ArrowElement,
  wx: number,
  wy: number
): boolean {
  const threshold = Math.max(el.strokeWidth * 2, 8);
  const A = { x: el.x1, y: el.y1 };
  const B = { x: el.x2, y: el.y2 };
  const P = { x: wx, y: wy };

  const AB = { x: B.x - A.x, y: B.y - A.y };
  const AP = { x: P.x - A.x, y: P.y - A.y };
  const ab2 = AB.x * AB.x + AB.y * AB.y;

  if (ab2 === 0) return Math.hypot(AP.x, AP.y) < threshold;

  let t = (AP.x * AB.x + AP.y * AB.y) / ab2;
  t = Math.max(0, Math.min(1, t));

  const closest = { x: A.x + t * AB.x, y: A.y + t * AB.y };
  const dist = Math.hypot(P.x - closest.x, P.y - closest.y);
  return dist < threshold;
}

function hitTestText(el: TextElement, wx: number, wy: number): boolean {
  const lineCount = el.text.split("\n").length;
  // Find the longest line for width approximation
  const lines = el.text.split("\n");
  const maxLineLength = Math.max(...lines.map((l) => l.length));
  const approxWidth = Math.max(maxLineLength * el.fontSize * 0.6, 50);
  const approxHeight = lineCount * el.fontSize * 1.2;

  return (
    wx >= el.x &&
    wx <= el.x + approxWidth &&
    wy >= el.y &&
    wy <= el.y + approxHeight
  );
}

function hitTestImage(el: ImageElement, wx: number, wy: number): boolean {
  return (
    wx >= el.x &&
    wx <= el.x + el.width &&
    wy >= el.y &&
    wy <= el.y + el.height
  );
}

function hitTestFreehand(
  el: FreehandElement,
  wx: number,
  wy: number
): boolean {
  if (el.points.length === 0) return false;

  // Bounding box pre-filter
  const padding = Math.max(el.strokeWidth * 3, 10);
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  for (const pt of el.points) {
    if (pt[0] < minX) minX = pt[0];
    if (pt[1] < minY) minY = pt[1];
    if (pt[0] > maxX) maxX = pt[0];
    if (pt[1] > maxY) maxY = pt[1];
  }

  if (
    wx < minX - padding ||
    wx > maxX + padding ||
    wy < minY - padding ||
    wy > maxY + padding
  ) {
    return false;
  }

  // Check distance to any segment
  const threshold = Math.max(el.strokeWidth * 2, 8);
  for (let i = 0; i < el.points.length - 1; i++) {
    const A = { x: el.points[i][0], y: el.points[i][1] };
    const B = { x: el.points[i + 1][0], y: el.points[i + 1][1] };
    const P = { x: wx, y: wy };

    const AB = { x: B.x - A.x, y: B.y - A.y };
    const AP = { x: P.x - A.x, y: P.y - A.y };
    const ab2 = AB.x * AB.x + AB.y * AB.y;

    if (ab2 === 0) {
      if (Math.hypot(AP.x, AP.y) < threshold) return true;
      continue;
    }

    let t = (AP.x * AB.x + AP.y * AB.y) / ab2;
    t = Math.max(0, Math.min(1, t));

    const closest = { x: A.x + t * AB.x, y: A.y + t * AB.y };
    const dist = Math.hypot(P.x - closest.x, P.y - closest.y);
    if (dist < threshold) return true;
  }

  return false;
}

/**
 * Get the position of an element for move operations.
 */
export function getElementPosition(
  element: CanvasElement
): { x: number; y: number } {
  switch (element.type) {
    case "rectangle":
    case "text":
    case "image":
      return { x: element.x, y: element.y };
    case "circle":
      return { x: element.cx, y: element.cy };
    case "line":
    case "arrow":
      return { x: element.x1, y: element.y1 };
    case "freehand":
      if (element.points.length > 0) {
        return { x: element.points[0][0], y: element.points[0][1] };
      }
      return { x: 0, y: 0 };
    default:
      return { x: 0, y: 0 };
  }
}

/**
 * Move an element by a delta. Returns the partial update object.
 */
export function getMoveUpdate(
  element: CanvasElement,
  dx: number,
  dy: number,
  startPos: { x: number; y: number }
): Partial<CanvasElement> {
  switch (element.type) {
    case "rectangle":
    case "image":
      return {
        x: startPos.x + dx,
        y: startPos.y + dy,
      } as Partial<CanvasElement>;
    case "text":
      return {
        x: startPos.x + dx,
        y: startPos.y + dy,
      } as Partial<CanvasElement>;
    case "circle":
      return {
        cx: startPos.x + dx,
        cy: startPos.y + dy,
      } as Partial<CanvasElement>;
    case "line":
    case "arrow": {
      const el = element as LineElement | ArrowElement;
      const lineDx = el.x2 - el.x1;
      const lineDy = el.y2 - el.y1;
      return {
        x1: startPos.x + dx,
        y1: startPos.y + dy,
        x2: startPos.x + dx + lineDx,
        y2: startPos.y + dy + lineDy,
      } as Partial<CanvasElement>;
    }
    case "freehand": {
      const el = element as FreehandElement;
      if (el.points.length === 0)
        return {} as Partial<CanvasElement>;
      const firstPt = el.points[0];
      const offsetX = startPos.x + dx - firstPt[0];
      const offsetY = startPos.y + dy - firstPt[1];
      return {
        points: el.points.map((pt) => [
          pt[0] + offsetX,
          pt[1] + offsetY,
          pt[2],
        ]),
      } as Partial<CanvasElement>;
    }
    default:
      return {} as Partial<CanvasElement>;
  }
}
