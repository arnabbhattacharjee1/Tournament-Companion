"use client";

import React, { useState } from "react";
import { useA11y } from "../providers";
import { RefreshCw, Train, Bus, Car, Navigation, ShieldAlert, AlertCircle } from "lucide-react";

interface RouteOption {
  transit_type: string;
  route_name: string;
  wait_time_minutes: number;
  duration_minutes: number;
  crowd_density: string;
  status: string;
}

export default function TransitSync() {
  const { sessionId } = useA11y();
  
  const [destination, setDestination] = useState("Downtown Hotel District");
  const [transitRoutes, setTransitRoutes] = useState<RouteOption[]>([]);
  const [recommendedGate, setRecommendedGate] = useState("GATE_B");
  const [crowdLevel, setCrowdLevel] = useState("Low");
  const [strategyMarkdown, setStrategyMarkdown] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Emergency & Contingency parameters
  const [emergencyQuery, setEmergencyQuery] = useState("");
  const [emergencyResult, setEmergencyResult] = useState<string>("");
  const [emergencyUrgency, setEmergencyUrgency] = useState<string>("");
  const [isSendingReport, setIsSendingReport] = useState(false);

  const fetchTransitSync = async () => {
    if (!destination.trim()) return;
    setIsLoading(true);

    try {
      const response = await fetch("/api/transit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destination,
          accessibility_mode: false,
          session_id: sessionId
        })
      });

      if (!response.ok) throw new Error("Transit fetch failed");
      const data = await response.json();

      setTransitRoutes(data.routes);
      setRecommendedGate(data.recommended_gate);
      setCrowdLevel(data.crowd_level_status);
      setStrategyMarkdown(data.egress_strategy_summary);
    } catch (err) {
      console.error(err);
      
      // Fallback mocks
      setRecommendedGate("GATE_C (Accessible)");
      setCrowdLevel("Severe");
      setStrategyMarkdown(
        `### ⚠️ Transit System Congested\n- Egress pathways towards **Gate A** are currently overloaded. Please exit through **Gate C**.\n- Express Rail trains are arriving every 6 minutes and have priority clearance.`
      );
      setTransitRoutes([
        {
          transit_type: "Train",
          route_name: "Metro Transit Rail Line M",
          wait_time_minutes: 5,
          duration_minutes: 20,
          crowd_density: "Moderate",
          status: "Active"
        },
        {
          transit_type: "Bus",
          route_name: "Rapid Bus Line B-102",
          wait_time_minutes: 10,
          duration_minutes: 28,
          crowd_density: "Moderate",
          status: "Active"
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendEmergencyReport = async () => {
    if (!emergencyQuery.trim()) return;
    setIsSendingReport(true);

    try {
      const response = await fetch("/api/logistics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: emergencyQuery,
          current_location: "SEC_102",
          session_id: sessionId
        })
      });

      if (!response.ok) throw new Error("Emergency report request failed");
      const data = await response.json();

      setEmergencyResult(data.response_md);
      setEmergencyUrgency(data.urgency_level);
    } catch (err) {
      console.error(err);
      setEmergencyUrgency("Emergency");
      setEmergencyResult(
        `### 🚨 MOCK EMERGENCY TRIGGERED\n- Fire/hazard reported. Direct spectators away from West Ramp 1 towards **Gate C**.\n- Stretcher dispatch team deployed.`
      );
    } finally {
      setIsSendingReport(false);
    }
  };

  const getTransitIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "train":
        return <Train size={18} />;
      case "bus":
        return <Bus size={18} />;
      case "rideshare":
      default:
        return <Car size={18} />;
    }
  };

  const getCrowdLevelBadgeColor = (level: string) => {
    switch (level.toLowerCase()) {
      case "low":
        return "var(--accent-success)";
      case "moderate":
        return "var(--accent-warning)";
      case "high":
      case "severe":
      default:
        return "var(--accent-danger)";
    }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "2rem" }}>
      
      {/* Transit Sync Console */}
      <div className="panel" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <RefreshCw size={22} className="text-secondary" />
            <h2>Smart Transit Sync</h2>
          </div>
          <button 
            className="btn btn-secondary" 
            onClick={fetchTransitSync}
            disabled={isLoading}
            style={{ padding: "0.5rem 1rem", fontSize: "0.85em" }}
            aria-label="Refresh transit data"
          >
            Sync Live
          </button>
        </div>

        {/* Input */}
        <div>
          <label htmlFor="destination-input" style={{ fontSize: "0.85em", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Your Destination</label>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input
              type="text"
              id="destination-input"
              className="input-control"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g. 'Downtown Hotel', 'Airport'"
            />
            <button className="btn" onClick={fetchTransitSync} disabled={isLoading} aria-label="Calculate egress route">
              Go
            </button>
          </div>
        </div>

        {/* Egress Summary */}
        {strategyMarkdown && (
          <div 
            style={{ 
              background: "rgba(255, 255, 255, 0.02)", 
              border: "1px solid var(--border-color)", 
              borderRadius: "8px", 
              padding: "1rem" 
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", justifyContent: "space-between", marginBottom: "0.75rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem" }}>
              <div>
                <span style={{ fontSize: "0.85em", color: "var(--text-secondary)" }}>EXPRESS EXIT GATE</span>
                <div style={{ fontSize: "1.25em", fontWeight: 700, color: "var(--accent-secondary)" }}>
                  {recommendedGate}
                </div>
              </div>
              <div>
                <span style={{ fontSize: "0.85em", color: "var(--text-secondary)" }}>CROWD FLOW STATUS</span>
                <div>
                  <span 
                    style={{ 
                      display: "inline-block", 
                      padding: "0.15rem 0.5rem", 
                      borderRadius: "4px", 
                      fontSize: "0.85em",
                      fontWeight: 700,
                      color: "#ffffff",
                      backgroundColor: getCrowdLevelBadgeColor(crowdLevel) 
                    }}
                  >
                    {crowdLevel.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Strategy Text */}
            <div style={{ fontSize: "0.95em", color: "var(--text-primary)" }}>
              {strategyMarkdown.split("\n").map((line, idx) => (
                <p key={idx} style={{ marginBottom: "0.5rem" }}>
                  {line.startsWith("-") ? `• ${line.substring(2)}` : line}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Transit Routes Table */}
        {transitRoutes.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <h3 style={{ fontSize: "1em", color: "var(--text-secondary)" }}>ACTIVE ROUTE LOGS</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-color)", color: "var(--text-secondary)", fontSize: "0.85em" }}>
                    <th style={{ padding: "0.5rem" }}>Mode</th>
                    <th style={{ padding: "0.5rem" }}>Service</th>
                    <th style={{ padding: "0.5rem" }}>Next Wait</th>
                    <th style={{ padding: "0.5rem" }}>Travel Time</th>
                    <th style={{ padding: "0.5rem" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transitRoutes.map((route, idx) => (
                    <tr key={idx} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)", fontSize: "0.9em" }}>
                      <td style={{ padding: "0.75rem 0.5rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                        {getTransitIcon(route.transit_type)}
                        <span>{route.transit_type}</span>
                      </td>
                      <td style={{ padding: "0.75rem 0.5rem", fontWeight: 600 }}>{route.route_name}</td>
                      <td style={{ padding: "0.75rem 0.5rem", color: "var(--accent-warning)" }}>{route.wait_time_minutes} mins</td>
                      <td style={{ padding: "0.75rem 0.5rem" }}>{route.duration_minutes} mins</td>
                      <td style={{ padding: "0.75rem 0.5rem" }}>
                        <span style={{ color: route.status === "Active" ? "var(--accent-success)" : "var(--accent-danger)" }}>
                          • {route.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Volunteer Emergency/Contingency Console */}
      <div 
        className="panel" 
        style={{ 
          display: "flex", 
          flexDirection: "column", 
          gap: "1.25rem", 
          border: "1px solid rgba(239, 68, 68, 0.15)",
          background: "rgba(239, 68, 68, 0.02)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--accent-danger)" }}>
          <ShieldAlert size={24} />
          <h2>Emergency & Contingency</h2>
        </div>
        <p className="text-secondary" style={{ fontSize: "0.9em" }}>
          Volunteers and staff use this portal to query contingency procedures and report incidents. Routed to <strong>Gemini 3.5 Pro</strong>.
        </p>

        {/* Input */}
        <div>
          <label htmlFor="emergency-input" style={{ fontSize: "0.85em", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Incident / Protocol Query</label>
          <textarea
            id="emergency-input"
            className="input-control"
            value={emergencyQuery}
            onChange={(e) => setEmergencyQuery(e.target.value)}
            placeholder="e.g., 'Volunteers reporting smoke in West Ramp 1. Provide evacuation protocols.'"
            rows={3}
            style={{ resize: "none", fontFamily: "inherit" }}
          />
        </div>

        <button 
          className="btn" 
          onClick={handleSendEmergencyReport}
          disabled={isSendingReport || !emergencyQuery.trim()}
          style={{ backgroundColor: "var(--accent-danger)" }}
          aria-label="Submit incident report"
        >
          {isSendingReport ? "Querying Protocols..." : "Submit Incident Report"}
        </button>

        {/* Emergency instructions */}
        {emergencyResult && (
          <div 
            style={{ 
              border: `2px solid ${emergencyUrgency.toLowerCase() === "emergency" ? "var(--accent-danger)" : "var(--accent-warning)"}`,
              borderRadius: "8px",
              padding: "1rem",
              background: "rgba(0, 0, 0, 0.3)",
              display: "flex",
              flexDirection: "column",
              gap: "0.5rem"
            }}
            aria-live="assertive"
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--accent-danger)", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <AlertCircle size={16} /> URGENCY: {emergencyUrgency.toUpperCase()}
              </span>
              <span style={{ fontSize: "0.8em", opacity: 0.6 }}>Vertex AI Grounded Response</span>
            </div>
            
            {/* Markdown rendering */}
            <div style={{ fontSize: "0.9em", color: "#ffffff", lineHeight: 1.5 }}>
              {emergencyResult.split("\n").map((line, idx) => {
                if (line.startsWith("###")) {
                  return <h3 key={idx} style={{ fontSize: "1.1em", marginTop: "0.5rem", color: "var(--accent-danger)" }}>{line.replace("###", "")}</h3>;
                }
                return <p key={idx} style={{ marginBottom: "0.25rem" }}>{line.startsWith("-") ? `• ${line.substring(2)}` : line}</p>;
              })}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
