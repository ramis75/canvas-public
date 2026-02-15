import { Camera } from "@/types/canvas";

/**
 * Convert screen (pixel) coordinates to world coordinates.
 * Used when handling mouse events to determine where in the
 * world the user clicked/drew.
 */
export function screenToWorld(
  screenX: number,
  screenY: number,
  camera: Camera
): { x: number; y: number } {
  return {
    x: (screenX - camera.x) / camera.zoom,
    y: (screenY - camera.y) / camera.zoom,
  };
}

/**
 * Convert world coordinates to screen (pixel) coordinates.
 * Used for positioning DOM elements (like text inputs)
 * over the canvas at the correct screen position.
 */
export function worldToScreen(
  worldX: number,
  worldY: number,
  camera: Camera
): { x: number; y: number } {
  return {
    x: worldX * camera.zoom + camera.x,
    y: worldY * camera.zoom + camera.y,
  };
}

/**
 * Apply camera transform to the canvas 2D context.
 * Call this before drawing any world-space elements.
 */
export function applyCameraTransform(
  ctx: CanvasRenderingContext2D,
  camera: Camera
): void {
  ctx.setTransform(camera.zoom, 0, 0, camera.zoom, camera.x, camera.y);
}

/**
 * Reset the canvas transform to identity.
 * Call this before clearing the canvas.
 */
export function resetTransform(ctx: CanvasRenderingContext2D): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/**
 * Clamp a number between min and max.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
