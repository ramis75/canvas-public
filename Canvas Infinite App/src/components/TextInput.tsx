"use client";

import React, { useRef, useEffect, useState } from "react";

interface TextInputProps {
  x: number;
  y: number;
  fontSize: number;
  color: string;
  onSubmit: (text: string) => void;
  onCancel: () => void;
}

export default function TextInput({
  x,
  y,
  fontSize,
  color,
  onSubmit,
  onCancel,
}: TextInputProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState("");

  useEffect(() => {
    // Focus on mount with a small delay to ensure it's rendered
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 10);
    return () => clearTimeout(timer);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (value.trim()) onSubmit(value);
      else onCancel();
    }
    if (e.key === "Escape") {
      onCancel();
    }
    // Prevent canvas keyboard shortcuts from firing
    e.stopPropagation();
  };

  const handleBlur = () => {
    if (value.trim()) onSubmit(value);
    else onCancel();
  };

  return (
    <textarea
      ref={inputRef}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      className="absolute border-none outline-none bg-transparent resize-none overflow-hidden p-0 m-0"
      style={{
        left: x,
        top: y,
        fontSize: fontSize,
        color: color,
        fontFamily: "sans-serif",
        minWidth: "100px",
        minHeight: `${fontSize + 4}px`,
        lineHeight: "1.2",
        zIndex: 50,
        caretColor: color,
      }}
    />
  );
}
