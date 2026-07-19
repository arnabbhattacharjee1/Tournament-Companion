"use client";

import React, { useState, useEffect } from "react";
import { useA11y } from "../providers";
import { Compass, Accessibility, MapPin, Search, ArrowRight, EyeOff } from "lucide-react";

interface Waypoint {
  node_id: string;
  label: string;
  x: number;
  y: number;
}

export default function StadiumNavigator() {
  const { sessionId } = useA11y();
  
  const [startLocation, setStartLocation] = useState("GATE_A");
  const [searchQuery, setSearchQuery] = useState("");
  const [accessibilityOnly, setAccessibilityOnly] = useState(false);
  
  const [routeInstructions, setRouteInstructions] = useState<string[]>([]);
  const [activePathNodes, setActivePathNodes] = useState<string[]>([]);
  const [duration, setDuration] = useState<number | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [genAiResolved, setGenAiResolved] = useState(false);

  // Apply highlights to SVG Map DOM elements
  useEffect(() => {
    // Clear previous selections
    const allSvgElements = document.querySelectorAll(".stadium-map-el");
    allSvgElements.forEach(el => {
      el.classList.remove("map-active-node", "map-active-path");
    });

    // Highlight new path nodes
    activePathNodes.forEach((nodeId, idx) => {
      const el = document.getElementById(`map-node-${nodeId}`);
      if (el) {
        el.classList.add("map-active-node");
      }

      // Draw path line connection if possible
      if (idx > 0) {
        const pathEl = document.getElementById(`map-path-${activePathNodes[idx-1]}-${nodeId}`) || 
                       document.getElementById(`map-path-${nodeId}-${activePathNodes[idx-1]}`);
        if (pathEl) {
          pathEl.classList.add("map-active-path");
        }
      }
    });
  }, [activePathNodes]);

  const handleNavigate = async (queryText: string) => {
    setIsSearching(true);
    const textQuery = queryText || `Go from ${startLocation} to restroom`;

    try {
      const response = await fetch("/api/navigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: textQuery,
          current_location: startLocation,
          accessibility_mode: accessibilityOnly,
          session_id: sessionId
        })
      });

      if (!response.ok) {
        throw new Error("Navigation failed");
      }

      const data = await response.json();
      setRouteInstructions(data.instructions);
      setActivePathNodes(data.path_nodes);
      setDuration(data.duration_estimate_minutes);
      setGenAiResolved(data.resolved_by_genai);
    } catch (err) {
      console.error(err);
      
      // Local offline fallback solver
      const mockPaths: Record<string, { path: string[], time: number, directions: string[] }> = {
        "GATE_A-RESTROOM_ACC_1": {
          path: ["GATE_A", "RAMP_1", "RESTROOM_ACC_1"],
          time: 15,
          directions: [
            "Start at Gate A (Main Entry).",
            "Walk straight and take the West Accessibility Ramp 1 up.",
            "Turn left to reach Accessible Restroom Section 102."
          ]
        },
        "GATE_A-FIRST_AID": {
          path: ["GATE_A", "RAMP_1", "SEC_102", "FIRST_AID"],
          time: 21,
          directions: [
            "Start at Gate A (Main Entry).",
            "Follow the signs to West Accessibility Ramp 1 and walk up.",
            "Pass through Section 102 Seat entrance corridor.",
            "Arrive at First Aid & Medical Station."
          ]
        }
      };

      // Simple matching
      const target = queryText.toLowerCase().includes("aid") || queryText.toLowerCase().includes("first") ? "FIRST_AID" : "RESTROOM_ACC_1";
      const key = `${startLocation}-${target}`;
      const fallback = mockPaths[key] || mockPaths["GATE_A-RESTROOM_ACC_1"];

      setRouteInstructions([
        "⚠️ Offline Fallback Mode Active (Using cached maps)",
        ...fallback.directions
      ]);
      setActivePathNodes(fallback.path);
      setDuration(fallback.time);
      setGenAiResolved(false);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="panel" style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: "2rem", flexWrap: "wrap" }}>
      
      {/* Search and Directions Console */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Compass size={24} className="text-secondary" />
          <h2>Stadium Wayfinding</h2>
        </div>

        {/* Input parameters */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label htmlFor="start-location-select" style={{ fontSize: "0.85em", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Your Current Section/Gate</label>
            <select
              id="start-location-select"
              className="input-control"
              value={startLocation}
              onChange={(e) => setStartLocation(e.target.value)}
            >
              <option value="GATE_A">Gate A (Main Entry)</option>
              <option value="GATE_B">Gate B</option>
              <option value="GATE_C">Gate C (Accessible)</option>
              <option value="GATE_D">Gate D</option>
              <option value="SEC_102">Section 102 (Wheelchair Bays)</option>
              <option value="SEC_120">Section 120</option>
            </select>
          </div>

          <div>
            <label htmlFor="wayfinding-query" style={{ fontSize: "0.85em", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Where are you looking for?</label>
            <div style={{ position: "relative" }}>
              <input
                type="text"
                id="wayfinding-query"
                className="input-control"
                placeholder="e.g. 'wheelchair ramp', 'first aid', 'accessible restroom'"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleNavigate(searchQuery)}
                style={{ paddingRight: "45px" }}
              />
              <button
                onClick={() => handleNavigate(searchQuery)}
                style={{ position: "absolute", right: "15px", top: "12px", background: "transparent", border: "none", color: "var(--accent-primary)", cursor: "pointer" }}
                aria-label="Submit search query"
              >
                <Search size={18} />
              </button>
            </div>
          </div>

          {/* Accessibility toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "rgba(6, 182, 212, 0.05)", border: "1px solid rgba(6, 182, 212, 0.15)", padding: "0.75rem 1rem", borderRadius: "8px" }}>
            <button
              id="accessibility-route-toggle"
              role="checkbox"
              aria-checked={accessibilityOnly}
              onClick={() => setAccessibilityOnly(!accessibilityOnly)}
              style={{
                width: "44px",
                height: "22px",
                borderRadius: "11px",
                backgroundColor: accessibilityOnly ? "var(--accent-secondary)" : "rgba(255,255,255,0.1)",
                border: "none",
                position: "relative",
                cursor: "pointer"
              }}
              aria-label="Prioritize accessible paths"
            >
              <span
                style={{
                  width: "16px",
                  height: "16px",
                  borderRadius: "50%",
                  backgroundColor: "#ffffff",
                  position: "absolute",
                  top: "3px",
                  left: accessibilityOnly ? "25px" : "3px",
                  transition: "left 0.2s"
                }}
              />
            </button>
            <label htmlFor="accessibility-route-toggle" style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 600, color: "var(--accent-secondary)", cursor: "pointer" }}>
              <Accessibility size={18} /> Prioritize Wheelchair & Ramp Access
            </label>
          </div>
        </div>

        {/* Directions Box */}
        {routeInstructions.length > 0 && (
          <div 
            style={{ 
              border: "1px solid var(--border-color)", 
              borderRadius: "8px", 
              padding: "1rem", 
              background: "rgba(0,0,0,0.1)",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem"
            }}
            aria-live="polite"
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: "1em", color: "var(--accent-secondary)" }}>ROUTE DIRECTIONS</h3>
              {duration !== null && (
                <span style={{ fontSize: "0.9em", fontWeight: 600, background: "rgba(255,255,255,0.05)", padding: "0.25rem 0.5rem", borderRadius: "4px" }}>
                  Est. time: {duration} mins
                </span>
              )}
            </div>

            <ol style={{ paddingLeft: "1.2rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {routeInstructions.map((instruction, idx) => (
                <li key={idx} style={{ color: instruction.startsWith("💡") ? "var(--accent-secondary)" : "var(--text-primary)" }}>
                  {instruction}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* Stadium Vector Map Container */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem", alignItems: "center", justifyContent: "center" }}>
        <h3 style={{ alignSelf: "flex-start", fontSize: "0.9em", color: "var(--text-secondary)" }}>INTERACTIVE LEVEL 1 OVERLAY</h3>
        
        <div style={{ width: "100%", height: "350px", border: "1px solid var(--border-color)", borderRadius: "12px", background: "#0c0e1a", overflow: "hidden", position: "relative" }}>
          
          {/* Embedding our Custom SVG Stadium Map */}
          <svg
            id="stadium-vector-map"
            viewBox="0 0 500 500"
            width="100%"
            height="100%"
            style={{ position: "absolute", top: 0, left: 0 }}
          >
            {/* Map styling rules */}
            <style>{`
              .stadium-map-el { transition: all 0.3s ease; }
              .stadium-boundary { fill: none; stroke: rgba(255,255,255,0.08); stroke-width: 8px; }
              .stadium-concourse { fill: #0f1225; stroke: rgba(255,255,255,0.05); stroke-width: 2px; }
              
              /* SVG Path Lines Styling */
              .stadium-path-link { fill: none; stroke: rgba(255,255,255,0.05); stroke-width: 3px; stroke-dasharray: 4; }
              .map-active-path { stroke: var(--accent-secondary); stroke-width: 6px; stroke-dasharray: none; filter: drop-shadow(0 0 6px var(--accent-secondary)); }

              /* Node points styling */
              .stadium-node { fill: #1c2340; stroke: rgba(255,255,255,0.15); stroke-width: 2px; cursor: pointer; }
              .stadium-node:hover { fill: #2b355e; }
              .stadium-node-acc { fill: #15385a; stroke: var(--accent-secondary); }
              
              /* Active node glow state */
              .map-active-node { fill: var(--accent-primary) !important; stroke: #ffffff !important; stroke-width: 3px; r: 12px; filter: drop-shadow(0 0 8px var(--accent-primary)); }
              
              .label-text { fill: rgba(255,255,255,0.5); font-size: 8px; font-weight: 500; pointer-events: none; text-anchor: middle; }
              .label-title { fill: #ffffff; font-size: 10px; font-weight: 700; }
            `}</style>

            <rect width="100%" height="100%" fill="none" />
            
            {/* Stadium Outer Ring and Concourses */}
            <circle cx="250" cy="250" r="220" className="stadium-boundary" />
            <circle cx="250" cy="250" r="180" className="stadium-concourse" />
            <circle cx="250" cy="250" r="110" fill="#060813" stroke="rgba(255,255,255,0.08)" stroke-width="2px" />
            <text x="250" y="255" className="label-title text-anchor-middle" style={{ fill: "rgba(255,255,255,0.25)", fontSize: "16px", textAnchor: "middle" }}>FIELD LEVEL</text>

            {/* Path Connection Edges (between coordinates) */}
            <line id="map-path-GATE_A-RAMP_1" x1="100" y1="150" x2="150" y2="250" className="stadium-map-el stadium-path-link" />
            <line id="map-path-GATE_B-CONCESSION_1" x1="200" y1="150" x2="250" y2="120" className="stadium-map-el stadium-path-link" />
            <line id="map-path-GATE_C-RAMP_2" x1="300" y1="150" x2="350" y2="250" className="stadium-map-el stadium-path-link" />
            <line id="map-path-GATE_D-SEC_120" x1="400" y1="150" x2="370" y2="400" className="stadium-map-el stadium-path-link" />
            <line id="map-path-RAMP_1-RESTROOM_ACC_1" x1="150" y1="250" x2="180" y2="300" className="stadium-map-el stadium-path-link" />
            <line id="map-path-RAMP_1-SEC_102" x1="150" y1="250" x2="180" y2="400" className="stadium-map-el stadium-path-link" />
            <line id="map-path-RAMP_1-RESTROOM_STD_1" x1="150" y1="250" x2="120" y2="300" className="stadium-map-el stadium-path-link" />
            <line id="map-path-RAMP_2-RESTROOM_ACC_2" x1="350" y1="250" x2="320" y2="300" className="stadium-map-el stadium-path-link" />
            <line id="map-path-RAMP_2-SEC_124" x1="350" y1="250" x2="320" y2="400" className="stadium-map-el stadium-path-link" />
            <line id="map-path-RAMP_2-RESTROOM_STD_2" x1="350" y1="250" x2="380" y2="300" className="stadium-map-el stadium-path-link" />
            <line id="map-path-SEC_102-FIRST_AID" x1="180" y1="400" x2="250" y2="350" className="stadium-map-el stadium-path-link" />
            <line id="map-path-SEC_124-FIRST_AID" x1="320" y1="400" x2="250" y2="350" className="stadium-map-el stadium-path-link" />

            {/* Checkpoint Nodes */}
            {/* Gates */}
            <circle id="map-node-GATE_A" cx="100" cy="150" r="8" className="stadium-map-el stadium-node stadium-node-acc" />
            <text x="100" y="138" className="label-text">Gate A</text>

            <circle id="map-node-GATE_B" cx="200" cy="150" r="8" className="stadium-map-el stadium-node stadium-node-acc" />
            <text x="200" y="138" className="label-text">Gate B</text>

            <circle id="map-node-GATE_C" cx="300" cy="150" r="8" className="stadium-map-el stadium-node stadium-node-acc" />
            <text x="300" y="138" className="label-text">Gate C</text>

            <circle id="map-node-GATE_D" cx="400" cy="150" r="8" className="stadium-map-el stadium-node" />
            <text x="400" y="138" className="label-text">Gate D</text>

            {/* Concession */}
            <rect id="map-node-CONCESSION_1" x="242" y="112" width="16" height="16" rx="4" className="stadium-map-el stadium-node stadium-node-acc" />
            <text x="250" y="105" className="label-text">Food Hub</text>

            {/* Ramps */}
            <polygon id="map-node-RAMP_1" points="142,250 150,242 158,250 150,258" className="stadium-map-el stadium-node stadium-node-acc" />
            <text x="150" y="235" className="label-text">West Ramp</text>

            <polygon id="map-node-RAMP_2" points="342,250 350,242 358,250 350,258" className="stadium-map-el stadium-node stadium-node-acc" />
            <text x="350" y="235" className="label-text">East Ramp</text>

            {/* Restrooms */}
            <circle id="map-node-RESTROOM_ACC_1" cx="180" cy="300" r="6" className="stadium-map-el stadium-node stadium-node-acc" />
            <text x="180" y="290" className="label-text">♿ Toilet</text>

            <circle id="map-node-RESTROOM_ACC_2" cx="320" cy="300" r="6" className="stadium-map-el stadium-node stadium-node-acc" />
            <text x="320" y="290" className="label-text">♿ Toilet</text>

            <circle id="map-node-RESTROOM_STD_1" cx="120" cy="300" r="6" className="stadium-map-el stadium-node" />
            <text x="120" y="290" className="label-text">Toilet</text>

            <circle id="map-node-RESTROOM_STD_2" cx="380" cy="300" r="6" className="stadium-map-el stadium-node" />
            <text x="380" y="290" className="label-text">Toilet</text>

            {/* Sections */}
            <circle id="map-node-SEC_102" cx="180" cy="400" r="8" className="stadium-map-el stadium-node stadium-node-acc" />
            <text x="180" y="420" className="label-text">Sec 102</text>

            <circle id="map-node-SEC_120" cx="370" cy="400" r="8" className="stadium-map-el stadium-node" />
            <text x="370" y="420" className="label-text">Sec 120</text>

            <circle id="map-node-SEC_124" cx="320" cy="400" r="8" className="stadium-map-el stadium-node stadium-node-acc" />
            <text x="320" y="420" className="label-text">Sec 124</text>

            {/* Medical / First Aid */}
            <rect id="map-node-FIRST_AID" x="242" y="342" width="16" height="16" rx="4" className="stadium-map-el stadium-node stadium-node-acc" style={{ fill: "rgba(239, 68, 68, 0.2)", stroke: "var(--accent-danger)", strokeWidth: "2px" }} />
            <text x="250" y="335" className="label-text">➕ Medical</text>
          </svg>

        </div>
        <div style={{ display: "flex", gap: "1rem", fontSize: "0.8em" }}>
          <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}><span style={{ display: "inline-block", width: "10px", height: "10px", backgroundColor: "var(--accent-primary)", borderRadius: "50%" }}></span> Route Nodes</span>
          <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}><span style={{ display: "inline-block", width: "15px", height: "3px", backgroundColor: "var(--accent-secondary)" }}></span> Travel Path</span>
          <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>♿ Wheelchair Accessible Node (Blue Border)</span>
        </div>
      </div>

    </div>
  );
}
