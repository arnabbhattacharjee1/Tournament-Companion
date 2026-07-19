"use client";

import React, { useState, useEffect } from "react";

interface LandingPageProps {
  onEnter: () => void;
}

export default function LandingPage({ onEnter }: LandingPageProps) {
  const [isExiting, setIsExiting] = useState(false);
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    // Stagger the content reveal
    const timer = setTimeout(() => setShowContent(true), 300);
    return () => clearTimeout(timer);
  }, []);

  const handleEnter = () => {
    setIsExiting(true);
    setTimeout(() => onEnter(), 800);
  };

  return (
    <div className={`landing-page ${isExiting ? "landing-exit" : ""}`}>
      {/* Animated background particles */}
      <div className="landing-particles" aria-hidden="true">
        {Array.from({ length: 20 }).map((_, i) => (
          <span
            key={i}
            className="particle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 8}s`,
              animationDuration: `${6 + Math.random() * 8}s`,
              width: `${2 + Math.random() * 4}px`,
              height: `${2 + Math.random() * 4}px`,
            }}
          />
        ))}
      </div>

      {/* Radial glow behind the ball */}
      <div className="landing-glow" aria-hidden="true" />

      {/* Pitch lines decoration */}
      <div className="pitch-lines" aria-hidden="true">
        <div className="center-circle" />
        <div className="center-line" />
      </div>

      {/* Main content */}
      <div className={`landing-content ${showContent ? "landing-content-visible" : ""}`}>
        {/* Pre-heading badge */}
        <div className="landing-badge">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="8" r="7" />
            <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
          </svg>
          <span>FIFA WORLD CUP 2026™</span>
        </div>

        {/* Animated Football */}
        <div className="football-container" aria-hidden="true">
          <div className="football-shadow" />
          <div className="football-wrapper">
            <svg
              className="football-svg"
              viewBox="0 0 200 200"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Ball base */}
              <defs>
                <radialGradient id="ballGrad" cx="40%" cy="35%" r="60%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="70%" stopColor="#e8e8e8" />
                  <stop offset="100%" stopColor="#c0c0c0" />
                </radialGradient>
                <filter id="ballShadow">
                  <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000" floodOpacity="0.3" />
                </filter>
              </defs>
              <circle cx="100" cy="100" r="90" fill="url(#ballGrad)" filter="url(#ballShadow)" />

              {/* Pentagon patches */}
              <g fill="#1a1a2e" stroke="#1a1a2e" strokeWidth="1.5">
                {/* Top pentagon */}
                <polygon points="100,28 118,42 112,62 88,62 82,42" />
                {/* Upper right */}
                <polygon points="152,62 168,82 158,104 136,102 132,78" />
                {/* Lower right */}
                <polygon points="156,128 148,150 126,158 114,140 128,120" />
                {/* Lower left */}
                <polygon points="44,128 72,120 86,140 74,158 52,150" />
                {/* Upper left */}
                <polygon points="48,62 68,78 64,102 42,104 32,82" />
              </g>

              {/* Seam lines connecting pentagons */}
              <g stroke="#bbb" strokeWidth="1.2" fill="none" opacity="0.6">
                <line x1="100" y1="28" x2="100" y2="10" />
                <line x1="82" y1="42" x2="48" y2="62" />
                <line x1="118" y1="42" x2="152" y2="62" />
                <line x1="88" y1="62" x2="68" y2="78" />
                <line x1="112" y1="62" x2="132" y2="78" />
                <line x1="64" y1="102" x2="72" y2="120" />
                <line x1="136" y1="102" x2="128" y2="120" />
                <line x1="42" y1="104" x2="44" y2="128" />
                <line x1="158" y1="104" x2="156" y2="128" />
                <line x1="86" y1="140" x2="100" y2="172" />
                <line x1="114" y1="140" x2="100" y2="172" />
                <line x1="74" y1="158" x2="66" y2="178" />
                <line x1="126" y1="158" x2="134" y2="178" />
              </g>

              {/* Specular highlight */}
              <ellipse cx="72" cy="58" rx="22" ry="14" fill="white" opacity="0.35" transform="rotate(-25 72 58)" />
            </svg>
          </div>
        </div>

        {/* Main heading */}
        <h1 className="landing-title">
          Tournament<br />
          <span className="landing-title-accent">Companion</span>
        </h1>

        {/* Subtitle */}
        <p className="landing-subtitle">
          Your AI-powered guide for real-time translation, stadium navigation,
          and smart transit coordination.
        </p>

        {/* Feature pills */}
        <div className="landing-features">
          <div className="feature-pill">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            <span>Multilingual Translation</span>
          </div>
          <div className="feature-pill">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
            <span>Stadium Wayfinder</span>
          </div>
          <div className="feature-pill">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
            <span>Smart Egress Sync</span>
          </div>
        </div>

        {/* CTA */}
        <button className="landing-cta" onClick={handleEnter}>
          <span>Enter Companion</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>

        {/* Host cities ticker */}
        <div className="landing-cities" aria-hidden="true">
          <span>Mexico City</span>
          <span className="city-dot" />
          <span>New York</span>
          <span className="city-dot" />
          <span>Los Angeles</span>
          <span className="city-dot" />
          <span>Toronto</span>
          <span className="city-dot" />
          <span>Miami</span>
          <span className="city-dot" />
          <span>Dallas</span>
        </div>
      </div>
    </div>
  );
}
