"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { useCanvasStore } from "@/store/canvasStore";
import {
  screenToWorld,
  applyCameraTransform,
  resetTransform,
  clamp,
} from "@/utils/coordinates";
import {
  drawElement,
  drawSelectionBox,
  drawGrid,
  cleanImageCache,
} from "@/utils/drawElement";
import { hitTest, getElementPosition, getMoveUpdate } from "@/utils/hitTest";
import {
  CanvasElement,
  FreehandElement,
  RectangleElement,
  CircleElement,
  LineElement,
  ArrowElement,
  ToolType,
} from "@/types/canvas";
import TextInput from "./TextInput";

function getCursor(tool: ToolType, isPanning: boolean): string {
  if (isPanning) return "grabbing";
  switch (tool) {
    case "select":
      return "default";
    case "pan":
      return "grab";
    case "draw":
    case "rectangle":
    case "circle":
    case "line":
    case "arrow":
    case "eraser":
      return "crosshair";
    case "text":
      return "text";
    case "image":
      return "copy";
    default:
      return "default";
  }
}

export default function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationFrameId = useRef<number>(0);

  // Interaction refs (not state — avoid re-renders on every mouse move)
  const isDrawing = useRef(false);
  const isPanningRef = useRef(false);
  const isDragging = useRef(false);
  const currentElementId = useRef<string | null>(null);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const startWorldPos = useRef({ x: 0, y: 0 });
  const elementStartPos = useRef({ x: 0, y: 0 });
  const dragStartElement = useRef<CanvasElement | null>(null);
  const previousTool = useRef<ToolType | null>(null);
  const spacePressed = useRef(false);

  // State for text input overlay and cursor
  const [textInputState, setTextInputState] = useState<{
    screenX: number;
    screenY: number;
    worldX: number;
    worldY: number;
  } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  // Store selectors
  const activeTool = useCanvasStore((s) => s.activeTool);

  // ---- Render Loop ----
  const renderLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const state = useCanvasStore.getState();
    const { elements, camera, selectedElementId } = state;

    // Clear
    resetTransform(ctx);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply camera
    applyCameraTransform(ctx, camera);

    // Draw grid
    drawGrid(ctx, camera, canvas.width, canvas.height);

    // Draw all elements
    for (const element of elements) {
      drawElement(ctx, element);
    }

    // Draw selection box
    if (selectedElementId) {
      const selectedEl = elements.find((e) => e.id === selectedElementId);
      if (selectedEl) {
        drawSelectionBox(ctx, selectedEl, camera.zoom);
      }
    }

    // Clean up image cache periodically
    const elementIds = new Set(elements.map((e) => e.id));
    cleanImageCache(elementIds);

    animationFrameId.current = requestAnimationFrame(renderLoop);
  }, []);

  // ---- Canvas Sizing ----
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.scale(dpr, dpr);
      }
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  // ---- Start/Stop Render Loop ----
  useEffect(() => {
    animationFrameId.current = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animationFrameId.current);
  }, [renderLoop]);

  // ---- Keyboard Shortcuts ----
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't handle shortcuts when typing in text input
      if (
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLInputElement
      ) {
        return;
      }

      const state = useCanvasStore.getState();

      // Ctrl/Cmd shortcuts
      if (e.ctrlKey || e.metaKey) {
        if (e.key === "z") {
          e.preventDefault();
          if (e.shiftKey) {
            state.redo();
          } else {
            state.undo();
          }
          return;
        }
        if (e.key === "y") {
          e.preventDefault();
          state.redo();
          return;
        }
        if (e.key === "c") {
          e.preventDefault();
          state.copyElement();
          return;
        }
        if (e.key === "v") {
          e.preventDefault();
          state.pasteElement();
          return;
        }
        if (e.key === "d") {
          e.preventDefault();
          state.duplicateElement();
          return;
        }
        return;
      }

      // Delete selected element
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        state.selectedElementId
      ) {
        state.pushHistory();
        state.deleteElement(state.selectedElementId);
        return;
      }

      // Space for temporary pan
      if (e.key === " " && !e.repeat) {
        e.preventDefault();
        previousTool.current = state.activeTool;
        spacePressed.current = true;
        state.setTool("pan");
        return;
      }

      // Tool shortcuts
      const keyMap: Record<string, ToolType> = {
        v: "select",
        h: "pan",
        d: "draw",
        r: "rectangle",
        c: "circle",
        l: "line",
        a: "arrow",
        t: "text",
        i: "image",
        e: "eraser",
      };

      const tool = keyMap[e.key.toLowerCase()];
      if (tool) {
        state.setTool(tool);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === " " && spacePressed.current) {
        spacePressed.current = false;
        if (previousTool.current) {
          useCanvasStore.getState().setTool(previousTool.current);
          previousTool.current = null;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // ---- Helper: get mouse position relative to canvas ----
  const getMousePos = useCallback(
    (e: React.MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    },
    []
  );

  // ---- Mouse Down ----
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const mousePos = getMousePos(e);
      const state = useCanvasStore.getState();
      const { camera } = state;
      const tool = state.activeTool;
      const worldPos = screenToWorld(mousePos.x, mousePos.y, camera);

      // Middle mouse button — force pan
      if (e.button === 1) {
        isPanningRef.current = true;
        setIsPanning(true);
        lastMousePos.current = mousePos;
        return;
      }

      // Only handle left click from here
      if (e.button !== 0) return;

      switch (tool) {
        case "pan": {
          isPanningRef.current = true;
          setIsPanning(true);
          lastMousePos.current = mousePos;
          break;
        }

        case "draw": {
          state.pushHistory();
          const newElement: FreehandElement = {
            id: crypto.randomUUID(),
            type: "freehand",
            points: [[worldPos.x, worldPos.y, 0.5]],
            color: state.activeColor,
            strokeWidth: state.strokeWidth,
          };
          state.addElement(newElement);
          currentElementId.current = newElement.id;
          isDrawing.current = true;
          break;
        }

        case "rectangle": {
          state.pushHistory();
          const newRect: RectangleElement = {
            id: crypto.randomUUID(),
            type: "rectangle",
            x: worldPos.x,
            y: worldPos.y,
            width: 0,
            height: 0,
            color: state.activeColor,
            fill: state.fillColor,
            strokeWidth: state.strokeWidth,
          };
          state.addElement(newRect);
          currentElementId.current = newRect.id;
          startWorldPos.current = worldPos;
          isDrawing.current = true;
          break;
        }

        case "circle": {
          state.pushHistory();
          const newCircle: CircleElement = {
            id: crypto.randomUUID(),
            type: "circle",
            cx: worldPos.x,
            cy: worldPos.y,
            radius: 0,
            color: state.activeColor,
            fill: state.fillColor,
            strokeWidth: state.strokeWidth,
          };
          state.addElement(newCircle);
          currentElementId.current = newCircle.id;
          startWorldPos.current = worldPos;
          isDrawing.current = true;
          break;
        }

        case "line": {
          state.pushHistory();
          const newLine: LineElement = {
            id: crypto.randomUUID(),
            type: "line",
            x1: worldPos.x,
            y1: worldPos.y,
            x2: worldPos.x,
            y2: worldPos.y,
            color: state.activeColor,
            strokeWidth: state.strokeWidth,
          };
          state.addElement(newLine);
          currentElementId.current = newLine.id;
          isDrawing.current = true;
          break;
        }

        case "arrow": {
          state.pushHistory();
          const newArrow: ArrowElement = {
            id: crypto.randomUUID(),
            type: "arrow",
            x1: worldPos.x,
            y1: worldPos.y,
            x2: worldPos.x,
            y2: worldPos.y,
            color: state.activeColor,
            strokeWidth: state.strokeWidth,
          };
          state.addElement(newArrow);
          currentElementId.current = newArrow.id;
          isDrawing.current = true;
          break;
        }

        case "text": {
          setTextInputState({
            screenX: mousePos.x,
            screenY: mousePos.y,
            worldX: worldPos.x,
            worldY: worldPos.y,
          });
          break;
        }

        case "image": {
          handleImageUpload(worldPos.x, worldPos.y);
          break;
        }

        case "select": {
          // Hit test: iterate in reverse (topmost first)
          const elements = state.elements;
          let hitElementId: string | null = null;
          for (let i = elements.length - 1; i >= 0; i--) {
            if (hitTest(elements[i], worldPos.x, worldPos.y)) {
              hitElementId = elements[i].id;
              break;
            }
          }
          state.setSelectedElementId(hitElementId);
          if (hitElementId) {
            const hitElement = elements.find((e) => e.id === hitElementId)!;
            isDragging.current = true;
            startWorldPos.current = worldPos;
            elementStartPos.current = getElementPosition(hitElement);
            dragStartElement.current = { ...hitElement };
            state.pushHistory();
          }
          break;
        }

        case "eraser": {
          const elements = state.elements;
          for (let i = elements.length - 1; i >= 0; i--) {
            if (hitTest(elements[i], worldPos.x, worldPos.y)) {
              state.pushHistory();
              state.deleteElement(elements[i].id);
              break;
            }
          }
          isDrawing.current = true; // Enable continuous erasing
          break;
        }
      }
    },
    [getMousePos]
  );

  // ---- Mouse Move ----
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      const mousePos = getMousePos(e);
      const state = useCanvasStore.getState();
      const { camera } = state;
      const worldPos = screenToWorld(mousePos.x, mousePos.y, camera);

      // Panning (pan tool, middle mouse, or space+drag)
      if (isPanningRef.current) {
        const dx = mousePos.x - lastMousePos.current.x;
        const dy = mousePos.y - lastMousePos.current.y;
        state.setCamera({ x: camera.x + dx, y: camera.y + dy });
        lastMousePos.current = mousePos;
        return;
      }

      // Dragging selected element
      if (isDragging.current && state.selectedElementId) {
        const element = state.elements.find(
          (e) => e.id === state.selectedElementId
        );
        if (element && dragStartElement.current) {
          const dx = worldPos.x - startWorldPos.current.x;
          const dy = worldPos.y - startWorldPos.current.y;
          const update = getMoveUpdate(
            dragStartElement.current,
            dx,
            dy,
            elementStartPos.current
          );
          state.updateElement(state.selectedElementId, update);
        }
        return;
      }

      if (!isDrawing.current) return;

      const tool = state.activeTool;

      switch (tool) {
        case "draw": {
          if (currentElementId.current) {
            const el = state.elements.find(
              (e) => e.id === currentElementId.current
            ) as FreehandElement | undefined;
            if (el) {
              state.updateElement(currentElementId.current, {
                points: [...el.points, [worldPos.x, worldPos.y, 0.5]],
              } as Partial<CanvasElement>);
            }
          }
          break;
        }

        case "rectangle": {
          if (currentElementId.current) {
            const start = startWorldPos.current;
            state.updateElement(currentElementId.current, {
              x: Math.min(start.x, worldPos.x),
              y: Math.min(start.y, worldPos.y),
              width: Math.abs(worldPos.x - start.x),
              height: Math.abs(worldPos.y - start.y),
            } as Partial<CanvasElement>);
          }
          break;
        }

        case "circle": {
          if (currentElementId.current) {
            const start = startWorldPos.current;
            const dx = worldPos.x - start.x;
            const dy = worldPos.y - start.y;
            const radius = Math.sqrt(dx * dx + dy * dy);
            state.updateElement(currentElementId.current, {
              radius,
            } as Partial<CanvasElement>);
          }
          break;
        }

        case "line":
        case "arrow": {
          if (currentElementId.current) {
            state.updateElement(currentElementId.current, {
              x2: worldPos.x,
              y2: worldPos.y,
            } as Partial<CanvasElement>);
          }
          break;
        }

        case "eraser": {
          // Continuous erasing
          const elements = state.elements;
          for (let i = elements.length - 1; i >= 0; i--) {
            if (hitTest(elements[i], worldPos.x, worldPos.y)) {
              state.deleteElement(elements[i].id);
              break;
            }
          }
          break;
        }
      }
    },
    [getMousePos]
  );

  // ---- Mouse Up ----
  const handleMouseUp = useCallback(() => {
    isPanningRef.current = false;
    setIsPanning(false);
    isDrawing.current = false;
    isDragging.current = false;
    currentElementId.current = null;
    dragStartElement.current = null;
  }, []);

  // ---- Wheel (Zoom) ----
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const mousePos = getMousePos(e);
      const state = useCanvasStore.getState();
      const { camera } = state;

      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const newZoom = clamp(camera.zoom * zoomFactor, 0.1, 10);

      // Zoom toward mouse position
      const worldBeforeZoom = screenToWorld(mousePos.x, mousePos.y, camera);
      const newCameraX = mousePos.x - worldBeforeZoom.x * newZoom;
      const newCameraY = mousePos.y - worldBeforeZoom.y * newZoom;

      state.setCamera({ x: newCameraX, y: newCameraY, zoom: newZoom });
    },
    [getMousePos]
  );

  // ---- Image Upload Handler ----
  const handleImageUpload = useCallback(
    (worldX: number, worldY: number) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
          const dataURL = event.target?.result as string;
          const img = new Image();
          img.onload = () => {
            const maxDim = 800;
            let w = img.naturalWidth;
            let h = img.naturalHeight;
            if (w > maxDim || h > maxDim) {
              const scale = maxDim / Math.max(w, h);
              w *= scale;
              h *= scale;
            }

            const state = useCanvasStore.getState();
            state.pushHistory();
            state.addElement({
              id: crypto.randomUUID(),
              type: "image",
              x: worldX - w / 2,
              y: worldY - h / 2,
              width: w,
              height: h,
              dataURL: dataURL,
            });
          };
          img.src = dataURL;
        };
        reader.readAsDataURL(file);
      };
      input.click();
    },
    []
  );

  // ---- Text Submit Handler ----
  const handleTextSubmit = useCallback(
    (text: string) => {
      if (!textInputState) return;
      const state = useCanvasStore.getState();
      state.pushHistory();
      state.addElement({
        id: crypto.randomUUID(),
        type: "text",
        x: textInputState.worldX,
        y: textInputState.worldY,
        text: text,
        fontSize: state.fontSize,
        color: state.activeColor,
        fontFamily: "sans-serif",
      });
      setTextInputState(null);
    },
    [textInputState]
  );

  return (
    <div ref={containerRef} className="absolute inset-0">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ cursor: getCursor(activeTool, isPanning) }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
      />
      {textInputState && (
        <TextInput
          x={textInputState.screenX}
          y={textInputState.screenY}
          fontSize={
            useCanvasStore.getState().fontSize *
            useCanvasStore.getState().camera.zoom
          }
          color={useCanvasStore.getState().activeColor}
          onSubmit={handleTextSubmit}
          onCancel={() => setTextInputState(null)}
        />
      )}
    </div>
  );
}
