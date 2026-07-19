"use client";

import React from "react";
import { useA11y } from "../providers";
import { Eye, Type } from "lucide-react";

export default function AccessibilityControls() {
  const { textScale, setTextScale, highContrast, setHighContrast } = useA11y();

  const handleScaleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTextScale(parseFloat(e.target.value));
  };

  return (
    <div 
      style={{ 
        display: "flex", 
        alignItems: "center", 
        gap: "1.25rem", 
        background: "var(--bg-tertiary)", 
        border: "2px solid var(--border-color)", 
        padding: "0.5rem 1rem", 
        borderRadius: "8px",
        boxShadow: "var(--glass-shadow)"
      }}
      aria-label="Accessibility Settings"
    >
      {/* Font Scaling Slider */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <Type size={16} className="text-secondary" aria-hidden="true" />
        <label htmlFor="text-scale-slider" style={{ fontSize: "0.85em", fontWeight: 600, color: "var(--text-primary)", whiteSpace: "nowrap" }}>
          Text: {Math.round(textScale * 100)}%
        </label>
        <input
          type="range"
          id="text-scale-slider"
          min="1.0"
          max="1.5"
          step="0.15"
          value={textScale}
          onChange={handleScaleChange}
          style={{ width: "70px", accentColor: "var(--accent-secondary)", cursor: "pointer", height: "4px" }}
          aria-valuemin={100}
          aria-valuemax={150}
          aria-valuenow={Math.round(textScale * 100)}
          aria-valuetext={`${Math.round(textScale * 100)} percent text size`}
        />
      </div>

      {/* Vertical divider line */}
      <div style={{ width: "1px", height: "16px", backgroundColor: "var(--border-color)" }} />

      {/* High Contrast Mode Toggle */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <Eye size={16} className="text-secondary" aria-hidden="true" />
        <label htmlFor="high-contrast-toggle" style={{ fontSize: "0.85em", fontWeight: 600, cursor: "pointer", color: "var(--text-primary)", whiteSpace: "nowrap" }}>
          Contrast
        </label>
        <button
          id="high-contrast-toggle"
          role="switch"
          aria-checked={highContrast}
          onClick={() => setHighContrast(!highContrast)}
          style={{
            width: "36px",
            height: "20px",
            borderRadius: "10px",
            backgroundColor: highContrast ? "var(--accent-success)" : "rgba(255, 255, 255, 0.15)",
            border: "1.5px solid var(--text-primary)",
            position: "relative",
            cursor: "pointer",
            padding: 0,
            transition: "background-color 0.2s"
          }}
        >
          <span
            style={{
              width: "12px",
              height: "12px",
              borderRadius: "50%",
              backgroundColor: highContrast ? "#000000" : "#ffffff",
              position: "absolute",
              top: "2px",
              left: highContrast ? "18px" : "2px",
              transition: "left 0.2s"
            }}
          />
        </button>
      </div>
    </div>
  );
}
