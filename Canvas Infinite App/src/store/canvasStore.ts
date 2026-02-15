import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { CanvasElement, Camera, ToolType } from "@/types/canvas";

interface CanvasState {
  // State
  elements: CanvasElement[];
  camera: Camera;
  activeTool: ToolType;
  activeColor: string;
  fillColor: string;
  strokeWidth: number;
  fontSize: number;
  selectedElementId: string | null;

  // History (undo/redo)
  history: CanvasElement[][];
  historyIndex: number;

  // Actions
  addElement: (element: CanvasElement) => void;
  updateElement: (id: string, updates: Partial<CanvasElement>) => void;
  deleteElement: (id: string) => void;
  setElements: (elements: CanvasElement[]) => void;
  setCamera: (camera: Partial<Camera>) => void;
  setTool: (tool: ToolType) => void;
  setActiveColor: (color: string) => void;
  setFillColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setFontSize: (size: number) => void;
  setSelectedElementId: (id: string | null) => void;

  // History actions
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;

  // Clear all
  clearCanvas: () => void;
}

const MAX_HISTORY = 50;

export const useCanvasStore = create<CanvasState>()(
  persist(
    (set, get) => ({
      // Default state
      elements: [],
      camera: { x: 0, y: 0, zoom: 1 },
      activeTool: "draw",
      activeColor: "#000000",
      fillColor: "transparent",
      strokeWidth: 3,
      fontSize: 24,
      selectedElementId: null,
      history: [[]],
      historyIndex: 0,

      addElement: (element) => {
        set((state) => ({
          elements: [...state.elements, element],
        }));
      },

      updateElement: (id, updates) => {
        set((state) => ({
          elements: state.elements.map((el) =>
            el.id === id ? ({ ...el, ...updates } as CanvasElement) : el
          ),
        }));
      },

      deleteElement: (id) => {
        set((state) => ({
          elements: state.elements.filter((el) => el.id !== id),
          selectedElementId:
            state.selectedElementId === id ? null : state.selectedElementId,
        }));
      },

      setElements: (elements) => {
        set({ elements });
      },

      setCamera: (camera) => {
        set((state) => ({
          camera: { ...state.camera, ...camera },
        }));
      },

      setTool: (tool) => set({ activeTool: tool, selectedElementId: null }),
      setActiveColor: (color) => set({ activeColor: color }),
      setFillColor: (color) => set({ fillColor: color }),
      setStrokeWidth: (width) => set({ strokeWidth: width }),
      setFontSize: (size) => set({ fontSize: size }),
      setSelectedElementId: (id) => set({ selectedElementId: id }),

      pushHistory: () => {
        set((state) => {
          let newHistory = state.history.slice(0, state.historyIndex + 1);
          newHistory.push(
            state.elements.map((el) => ({ ...el }))
          );
          // Trim oldest entries if over limit
          if (newHistory.length > MAX_HISTORY) {
            newHistory = newHistory.slice(newHistory.length - MAX_HISTORY);
          }
          return {
            history: newHistory,
            historyIndex: newHistory.length - 1,
          };
        });
      },

      undo: () => {
        set((state) => {
          if (state.historyIndex <= 0) return state;
          const newIndex = state.historyIndex - 1;
          return {
            elements: state.history[newIndex].map((el) => ({ ...el })),
            historyIndex: newIndex,
            selectedElementId: null,
          };
        });
      },

      redo: () => {
        set((state) => {
          if (state.historyIndex >= state.history.length - 1) return state;
          const newIndex = state.historyIndex + 1;
          return {
            elements: state.history[newIndex].map((el) => ({ ...el })),
            historyIndex: newIndex,
            selectedElementId: null,
          };
        });
      },

      clearCanvas: () => {
        const state = get();
        state.pushHistory();
        set({
          elements: [],
          selectedElementId: null,
        });
      },
    }),
    {
      name: "canvas-infinite-storage",
      storage: createJSONStorage(() => ({
        getItem: (name: string) => {
          return localStorage.getItem(name);
        },
        setItem: (name: string, value: string) => {
          try {
            localStorage.setItem(name, value);
          } catch (e) {
            console.warn(
              "localStorage quota exceeded. Consider removing some images.",
              e
            );
          }
        },
        removeItem: (name: string) => {
          localStorage.removeItem(name);
        },
      })),
      partialize: (state) => ({
        elements: state.elements,
        camera: state.camera,
        activeColor: state.activeColor,
        fillColor: state.fillColor,
        strokeWidth: state.strokeWidth,
        fontSize: state.fontSize,
      }),
    }
  )
);
