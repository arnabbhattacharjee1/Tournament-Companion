"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

interface A11yContextType {
  textScale: number; // multiplier e.g. 1.0, 1.15, 1.3, 1.5
  highContrast: boolean;
  sessionId: string;
  setTextScale: (scale: number) => void;
  setHighContrast: (contrast: boolean) => void;
}

const A11yContext = createContext<A11yContextType | undefined>(undefined);

export function A11yProvider({ children }: { children: React.ReactNode }) {
  const [textScale, setTextScale] = useState<number>(1.0);
  const [highContrast, setHighContrast] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string>("");

  useEffect(() => {
    // Generate a unique session ID for the Firestore mapping
    const savedSession = localStorage.getItem("tc_session_id");
    if (savedSession) {
      setSessionId(savedSession);
    } else {
      const newSession = "session_" + Math.random().toString(36).substring(2, 15);
      localStorage.setItem("tc_session_id", newSession);
      setSessionId(newSession);
    }

    // Load user preferences
    const savedContrast = localStorage.getItem("tc_high_contrast");
    if (savedContrast === "true") setHighContrast(true);

    const savedScale = localStorage.getItem("tc_text_scale");
    if (savedScale) setTextScale(parseFloat(savedScale));
  }, []);

  const changeTextScale = (scale: number) => {
    setTextScale(scale);
    localStorage.setItem("tc_text_scale", scale.toString());
  };

  const changeHighContrast = (contrast: boolean) => {
    setHighContrast(contrast);
    localStorage.setItem("tc_high_contrast", contrast ? "true" : "false");
  };

  // Dynamically set CSS variables in DOM element
  useEffect(() => {
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.style.setProperty("--font-scale", textScale.toString());
      if (highContrast) {
        root.classList.add("high-contrast");
      } else {
        root.classList.remove("high-contrast");
      }
    }
  }, [textScale, highContrast]);

  return (
    <A11yContext.Provider
      value={{
        textScale,
        highContrast,
        sessionId,
        setTextScale: changeTextScale,
        setHighContrast: changeHighContrast,
      }}
    >
      {children}
    </A11yContext.Provider>
  );
}

export function useA11y() {
  const context = useContext(A11yContext);
  if (!context) {
    throw new Error("useA11y must be used within an A11yProvider");
  }
  return context;
}
