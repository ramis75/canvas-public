import { CanvasElement } from "@/types/canvas";
import { drawElement, getElementBounds } from "@/utils/drawElement";

/**
 * Calculate the bounding box that contains all elements with padding.
 */
function getAllElementsBounds(elements: CanvasElement[]): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  if (elements.length === 0) {
    return { x: 0, y: 0, width: 800, height: 600 };
  }

  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  for (const el of elements) {
    const bounds = getElementBounds(el);
    minX = Math.min(minX, bounds.x);
    minY = Math.min(minY, bounds.y);
    maxX = Math.max(maxX, bounds.x + bounds.width);
    maxY = Math.max(maxY, bounds.y + bounds.height);
  }

  const padding = 40;
  return {
    x: minX - padding,
    y: minY - padding,
    width: maxX - minX + padding * 2,
    height: maxY - minY + padding * 2,
  };
}

/**
 * Wait for all image elements to fully load in the cache.
 */
function waitForImages(elements: CanvasElement[]): Promise<void> {
  const imageElements = elements.filter((el) => el.type === "image");
  if (imageElements.length === 0) return Promise.resolve();

  const promises = imageElements.map((el) => {
    if (el.type !== "image") return Promise.resolve();
    return new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => resolve();
      img.onerror = () => resolve(); // Skip broken images
      img.src = el.dataURL;
    });
  });

  return Promise.all(promises).then(() => {});
}

/**
 * Export the canvas content as a PNG image and trigger a download.
 */
export async function exportToPNG(elements: CanvasElement[]): Promise<void> {
  if (elements.length === 0) return;

  await waitForImages(elements);

  const bounds = getAllElementsBounds(elements);
  const dpr = 2; // Export at 2x for crisp images

  const canvas = document.createElement("canvas");
  canvas.width = bounds.width * dpr;
  canvas.height = bounds.height * dpr;
  const ctx = canvas.getContext("2d")!;

  // White background
  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, bounds.width, bounds.height);

  // Translate so the top-left of the bounding box is at canvas origin
  ctx.translate(-bounds.x, -bounds.y);

  // Draw all elements
  for (const element of elements) {
    drawElement(ctx, element);
  }

  // Trigger download
  const dataURL = canvas.toDataURL("image/png");
  downloadFile(dataURL, "canvas-export.png");
}

/**
 * Export the canvas content as an SVG and trigger a download.
 */
export function exportToSVG(elements: CanvasElement[]): void {
  if (elements.length === 0) return;

  const bounds = getAllElementsBounds(elements);
  const svgParts: string[] = [];

  svgParts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}" width="${bounds.width}" height="${bounds.height}">`
  );

  // White background
  svgParts.push(
    `<rect x="${bounds.x}" y="${bounds.y}" width="${bounds.width}" height="${bounds.height}" fill="white"/>`
  );

  for (const element of elements) {
    svgParts.push(elementToSVG(element));
  }

  svgParts.push("</svg>");

  const svgContent = svgParts.join("\n");
  const blob = new Blob([svgContent], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  downloadFile(url, "canvas-export.svg");
  URL.revokeObjectURL(url);
}

/**
 * Convert a single canvas element to its SVG representation.
 */
function elementToSVG(element: CanvasElement): string {
  switch (element.type) {
    case "rectangle": {
      const fillAttr =
        element.fill && element.fill !== "transparent"
          ? `fill="${element.fill}"`
          : 'fill="none"';
      return `<rect x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}" stroke="${element.color}" stroke-width="${element.strokeWidth}" stroke-linejoin="round" ${fillAttr}/>`;
    }

    case "circle": {
      const fillAttr =
        element.fill && element.fill !== "transparent"
          ? `fill="${element.fill}"`
          : 'fill="none"';
      return `<circle cx="${element.cx}" cy="${element.cy}" r="${Math.abs(element.radius)}" stroke="${element.color}" stroke-width="${element.strokeWidth}" ${fillAttr}/>`;
    }

    case "line":
      return `<line x1="${element.x1}" y1="${element.y1}" x2="${element.x2}" y2="${element.y2}" stroke="${element.color}" stroke-width="${element.strokeWidth}" stroke-linecap="round"/>`;

    case "arrow": {
      const angle = Math.atan2(
        element.y2 - element.y1,
        element.x2 - element.x1
      );
      const headLength = Math.max(element.strokeWidth * 4, 15);
      const headAngle = Math.PI / 6;
      const ax1 = element.x2 - headLength * Math.cos(angle - headAngle);
      const ay1 = element.y2 - headLength * Math.sin(angle - headAngle);
      const ax2 = element.x2 - headLength * Math.cos(angle + headAngle);
      const ay2 = element.y2 - headLength * Math.sin(angle + headAngle);
      return `<g>
        <line x1="${element.x1}" y1="${element.y1}" x2="${element.x2}" y2="${element.y2}" stroke="${element.color}" stroke-width="${element.strokeWidth}" stroke-linecap="round"/>
        <line x1="${element.x2}" y1="${element.y2}" x2="${ax1}" y2="${ay1}" stroke="${element.color}" stroke-width="${element.strokeWidth}" stroke-linecap="round"/>
        <line x1="${element.x2}" y1="${element.y2}" x2="${ax2}" y2="${ay2}" stroke="${element.color}" stroke-width="${element.strokeWidth}" stroke-linecap="round"/>
      </g>`;
    }

    case "text": {
      const escapedText = escapeXML(element.text);
      const lines = escapedText.split("\n");
      if (lines.length === 1) {
        return `<text x="${element.x}" y="${element.y}" font-size="${element.fontSize}" font-family="${element.fontFamily}" fill="${element.color}" dominant-baseline="text-before-edge">${lines[0]}</text>`;
      }
      const tspans = lines
        .map(
          (line, i) =>
            `<tspan x="${element.x}" dy="${i === 0 ? 0 : element.fontSize * 1.2}">${line}</tspan>`
        )
        .join("");
      return `<text font-size="${element.fontSize}" font-family="${element.fontFamily}" fill="${element.color}" dominant-baseline="text-before-edge">${tspans}</text>`;
    }

    case "image":
      return `<image href="${element.dataURL}" x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}"/>`;

    case "freehand": {
      if (element.points.length < 2) return "";
      // Render as a path of connected line segments with round caps
      let d = `M ${element.points[0][0]} ${element.points[0][1]}`;
      for (let i = 1; i < element.points.length; i++) {
        d += ` L ${element.points[i][0]} ${element.points[i][1]}`;
      }
      return `<path d="${d}" stroke="${element.color}" stroke-width="${element.strokeWidth * 3}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.9"/>`;
    }

    default:
      return "";
  }
}

/**
 * Escape special XML characters.
 */
function escapeXML(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Trigger a file download in the browser.
 */
function downloadFile(url: string, filename: string): void {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
