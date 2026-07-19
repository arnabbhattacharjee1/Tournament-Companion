"use client";

import React, { useState, useEffect } from "react";
import { useA11y } from "./providers";
import LandingPage from "./components/LandingPage";
import AccessibilityControls from "./components/AccessibilityControls";
import TranslationHub from "./components/TranslationHub";
import StadiumNavigator from "./components/StadiumNavigator";
import TransitSync from "./components/TransitSync";
import { Globe, Compass, RefreshCw, WifiOff, Award } from "lucide-react";

type TabName = "translation" | "navigator" | "transit";

export default function Home() {
  const { sessionId } = useA11y();
  const [activeTab, setActiveTab] = useState<TabName>("translation");
  const [isOnline, setIsOnline] = useState(true);
  const [showLanding, setShowLanding] = useState(true);

  // Register service worker and listen to offline statuses
  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsOnline(navigator.onLine);
      
      const handleOnline = () => setIsOnline(true);
      const handleOffline = () => setIsOnline(false);

      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);

      // Register SW
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker
          .register("/service-worker.js")
          .then((reg) => console.log("Service Worker registered successfully:", reg.scope))
          .catch((err) => console.error("Service Worker registration failed:", err));
      }

      return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }
  }, []);

  return (
    <>
      {showLanding && <LandingPage onEnter={() => setShowLanding(false)} />}
      <main className="container" id="main-content-area">
      
      {/* Header and Branding Banner */}
      <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "1.5rem", marginBottom: "2rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "1.5rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--accent-primary)", marginBottom: "0.25rem" }}>
            <Award size={20} />
            <span style={{ fontWeight: 700, letterSpacing: "0.05em", fontSize: "0.85em" }}>FIFA WORLD CUP 2026</span>
          </div>
          <h1>Tournament Companion</h1>
          <p className="text-secondary" style={{ fontSize: "1.1rem" }}>
            Volunteer Egress Coordinator & Fan Navigation Node
          </p>
        </div>
        
        {/* Right side corner items (Accessibility Controls and Session badge) */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.75rem" }}>
          <AccessibilityControls />
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.8em", color: "var(--text-muted)", fontFamily: "monospace" }}>
              SESSION: {sessionId || "connecting..."}
            </span>
            <span style={{ fontSize: "0.8em", color: "var(--text-muted)", textTransform: "uppercase" }}>
              Host: GCP Cloud Run
            </span>
          </div>
        </div>
      </header>

      {/* Offline Status Warning Banner */}
      {!isOnline && (
        <div className="alert alert-danger" role="alert" style={{ marginBottom: "2rem" }}>
          <WifiOff size={20} style={{ flexShrink: 0 }} />
          <div>
            <strong>Offline Mode Enabled</strong>: Cellular/Wi-Fi connection is fully down. The system has gracefully downgraded to client-side cached databases, deterministic route maps, and offline voice synthesizers.
          </div>
        </div>
      )}



      {/* Primary Navigation Tabs */}
      <nav className="tabs-container" aria-label="Feature Tabs">
        <button
          className={`tab-btn ${activeTab === "translation" ? "active" : ""}`}
          onClick={() => setActiveTab("translation")}
          aria-selected={activeTab === "translation"}
          role="tab"
          id="tab-translation"
          aria-controls="panel-translation"
        >
          <Globe size={18} />
          <span>Translation Node</span>
        </button>

        <button
          className={`tab-btn ${activeTab === "navigator" ? "active" : ""}`}
          onClick={() => setActiveTab("navigator")}
          aria-selected={activeTab === "navigator"}
          role="tab"
          id="tab-navigator"
          aria-controls="panel-navigator"
        >
          <Compass size={18} />
          <span>Stadium Wayfinder</span>
        </button>

        <button
          className={`tab-btn ${activeTab === "transit" ? "active" : ""}`}
          onClick={() => setActiveTab("transit")}
          aria-selected={activeTab === "transit"}
          role="tab"
          id="tab-transit"
          aria-controls="panel-transit"
        >
          <RefreshCw size={18} />
          <span>Egress Transit Sync</span>
        </button>
      </nav>

      {/* Tab Panels */}
      <div style={{ position: "relative" }}>
        <div
          id="panel-translation"
          role="tabpanel"
          aria-labelledby="tab-translation"
          style={{ display: activeTab === "translation" ? "block" : "none" }}
        >
          <TranslationHub />
        </div>

        <div
          id="panel-navigator"
          role="tabpanel"
          aria-labelledby="tab-navigator"
          style={{ display: activeTab === "navigator" ? "block" : "none" }}
        >
          <StadiumNavigator />
        </div>

        <div
          id="panel-transit"
          role="tabpanel"
          aria-labelledby="tab-transit"
          style={{ display: activeTab === "transit" ? "block" : "none" }}
        >
          <TransitSync />
        </div>
      </div>

      {/* Footer Disclaimer */}
      <footer style={{ marginTop: "4rem", borderTop: "1px solid var(--border-color)", paddingTop: "1.5rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.85em" }}>
        <p>FIFA World Cup 2026 — Tournament Companion. Deployed via Firebase App Hosting & Cloud Run.</p>
        <p style={{ marginTop: "0.25rem" }}>Complies strictly with WCAG 2.1 AA and GDPR privacy safeguards.</p>
      </footer>

    </main>
    </>
  );
}
