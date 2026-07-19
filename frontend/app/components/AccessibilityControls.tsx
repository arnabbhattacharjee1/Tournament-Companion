"use client";

import React from "react";
import { useA11y } from "../providers";
import { Eye, Type, Volume2, HelpCircle } from "lucide-react";

export default function AccessibilityControls() {
  const { textScale, setTextScale, highContrast, setHighContrast } = useA11y();

  const handleScaleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTextScale(parseFloat(e.target.value));
  };

  return (
    <section 
      className="panel" 
      style={{ marginBottom: "1.5rem", borderLeft: "4px solid var(--accent-secondary)" }}
      aria-label="Accessibility Settings"
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem", alignItems: "center", justifyContent: "space-between" }}>
        
        {/* Font Scaling Slider */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flex: "1 1 280px" }}>
          <Type size={20} className="text-secondary" aria-hidden="true" />
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
              <label htmlFor="text-scale-slider" style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                Text Size: {Math.round(textScale * 100)}%
              </label>
              <span className="text-muted" style={{ fontSize: "0.85em" }}>WCAG 2.1 AA</span>
            </div>
            <input
              type="range"
              id="text-scale-slider"
              min="1.0"
              max="1.5"
              step="0.15"
              value={textScale}
              onChange={handleScaleChange}
              style={{ width: "100%", accentColor: "var(--accent-secondary)", cursor: "pointer" }}
              aria-valuemin={100}
              aria-valuemax={150}
              aria-valuenow={Math.round(textScale * 100)}
              aria-valuetext={`${Math.round(textScale * 100)} percent text size`}
            />
          </div>
        </div>

        {/* High Contrast Mode Toggle */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flex: "1 1 200px", justifyContent: "flex-end" }}>
          <Eye size={20} className="text-secondary" aria-hidden="true" />
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <label htmlFor="high-contrast-toggle" style={{ fontWeight: 600, cursor: "pointer", color: "var(--text-primary)" }}>
              High Contrast Theme
            </label>
            <button
              id="high-contrast-toggle"
              role="switch"
              aria-checked={highContrast}
              onClick={() => setHighContrast(!highContrast)}
              style={{
                width: "48px",
                height: "26px",
                borderRadius: "13px",
                backgroundColor: highContrast ? "var(--accent-success)" : "rgba(255, 255, 255, 0.15)",
                border: "2px solid var(--text-primary)",
                position: "relative",
                cursor: "pointer",
                transition: "background-color 0.2s",
                padding: 0
              }}
            >
              <span
                style={{
                  width: "18px",
                  height: "18px",
                  borderRadius: "50%",
                  backgroundColor: highContrast ? "#000000" : "#ffffff",
                  position: "absolute",
                  top: "2px",
                  left: highContrast ? "24px" : "2px",
                  transition: "left 0.2s"
                }}
              />
            </button>
          </div>
        </div>

      </div>
    </section>
  );
}
