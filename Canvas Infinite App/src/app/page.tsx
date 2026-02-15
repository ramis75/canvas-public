"use client";

import Canvas from "@/components/Canvas";
import Toolbar from "@/components/Toolbar";

export default function Home() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-gray-50">
      <Canvas />
      <Toolbar />
    </main>
  );
}
