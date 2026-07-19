"use client";

import React, { useState, useEffect, useRef } from "react";
import { useA11y } from "../providers";
import { Mic, MicOff, Volume2, Globe, ArrowLeftRight, Send, AlertTriangle } from "lucide-react";

interface ChatMessage {
  sender: "fan" | "volunteer";
  text: string;
  translated: string;
}

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "es", name: "Español (Spanish)" },
  { code: "fr", name: "Français (French)" },
  { code: "pt", name: "Português (Portuguese)" },
  { code: "ar", name: "العربية (Arabic)" },
  { code: "de", name: "Deutsch (German)" }
];

export default function TranslationHub() {
  const { sessionId } = useA11y();
  
  const [srcLang, setSrcLang] = useState("es");
  const [destLang, setDestLang] = useState("en");
  
  const [inputText, setInputText] = useState("");
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    { sender: "fan", text: "¿Dónde está la rampa de acceso más cercana?", translated: "Where is the nearest access ramp?" }
  ]);
  
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const wsRef = useRef<WebSocket | null>(null);
  const recognitionRef = useRef<any>(null);

  // Setup Web Speech Recognition if supported
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        
        rec.onstart = () => setIsRecording(true);
        rec.onend = () => setIsRecording(false);
        rec.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setInputText(transcript);
          handleTranslate(transcript, "fan");
        };
        rec.onerror = (err: any) => {
          console.error("Speech recognition error:", err);
          setIsRecording(false);
        };
        recognitionRef.current = rec;
      }
    }
  }, [srcLang, destLang]);

  // Swap Languages
  const swapLanguages = () => {
    const temp = srcLang;
    setSrcLang(destLang);
    setDestLang(temp);
  };

  // Connect WebSocket for Gemini Live simulation
  const toggleVoiceStream = () => {
    if (isRecording) {
      if (recognitionRef.current) recognitionRef.current.stop();
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.lang = srcLang;
      recognitionRef.current.start();
    } else {
      alert("Speech recognition is not supported in this browser. Please type your message.");
    }
  };

  // Perform translation
  const handleTranslate = async (textToTranslate: string, sender: "fan" | "volunteer" = "fan") => {
    if (!textToTranslate.trim()) return;
    setLoading(true);

    const source = sender === "fan" ? srcLang : destLang;
    const target = sender === "fan" ? destLang : srcLang;

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToTranslate,
          source_language: source,
          target_language: target,
          session_id: sessionId
        })
      });

      if (!response.ok) throw new Error("Translation request failed");
      const data = await response.json();

      const newMsg: ChatMessage = {
        sender,
        text: textToTranslate,
        translated: data.translated_text
      };

      setChatHistory(prev => [...prev, newMsg]);
      setInputText("");

      // Text to Speech voice readout
      speakTranslatedText(data.translated_text, target);
    } catch (err) {
      console.error(err);
      setOfflineMode(true);
      // Fallback Translation (local mock)
      const mockTranslations: Record<string, string> = {
        "¿dónde está la rampa de acceso más cercana?": "Where is the nearest access ramp?",
        "where is the nearest access ramp?": "¿Dónde está la rampa de acceso más cercana?",
        "necesito ayuda": "I need help",
        "i need help": "Necesito ayuda"
      };
      
      const val = textToTranslate.toLowerCase().trim();
      const mockResult = mockTranslations[val] || `[Offline translation to ${target.toUpperCase()}]: ${textToTranslate}`;
      
      setChatHistory(prev => [...prev, {
        sender,
        text: textToTranslate,
        translated: mockResult
      }]);
      setInputText("");
      speakTranslatedText(mockResult, target);
    } finally {
      setLoading(false);
    }
  };

  // Text to Speech
  const speakTranslatedText = (text: string, langCode: string) => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      // Cancel previous speak runs
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = langCode;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="panel" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Universal Multilingual Translation</h2>
        <span style={{ display: "flex", alignItems: "center", gap: "0.25rem", color: "var(--accent-success)", fontSize: "0.9em" }}>
          <span className="glowing-indicator" /> Live API Connected
        </span>
      </div>

      {offlineMode && (
        <div className="alert alert-warning" role="alert">
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Network Congestion Detected</strong>: Degrading gracefully to localized cached vocabulary database.
          </div>
        </div>
      )}

      {/* Language Selectors */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "rgba(255,255,255,0.02)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
        <div style={{ flex: 1 }}>
          <label htmlFor="src-lang-select" style={{ fontSize: "0.85em", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Fan Language</label>
          <select 
            id="src-lang-select" 
            className="input-control" 
            value={srcLang} 
            onChange={(e) => setSrcLang(e.target.value)}
            style={{ padding: "0.5rem" }}
          >
            {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        </div>

        <button 
          className="btn btn-secondary" 
          onClick={swapLanguages}
          title="Swap Languages"
          style={{ width: "40px", height: "40px", padding: 0, borderRadius: "50%", marginTop: "1rem" }}
          aria-label="Swap source and target languages"
        >
          <ArrowLeftRight size={16} />
        </button>

        <div style={{ flex: 1 }}>
          <label htmlFor="dest-lang-select" style={{ fontSize: "0.85em", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Volunteer Language</label>
          <select 
            id="dest-lang-select" 
            className="input-control" 
            value={destLang} 
            onChange={(e) => setDestLang(e.target.value)}
            style={{ padding: "0.5rem" }}
          >
            {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        </div>
      </div>

      {/* Chat Lane */}
      <div 
        id="translation-chat-lane"
        style={{
          height: "280px",
          overflowY: "auto",
          border: "1px solid var(--border-color)",
          borderRadius: "8px",
          padding: "1rem",
          background: "rgba(0,0,0,0.15)",
          display: "flex",
          flexDirection: "column",
          gap: "1rem"
        }}
        aria-live="polite"
      >
        {chatHistory.map((msg, idx) => (
          <div 
            key={idx}
            style={{
              alignSelf: msg.sender === "fan" ? "flex-start" : "flex-end",
              maxWidth: "80%",
              background: msg.sender === "fan" ? "rgba(255,255,255,0.05)" : "var(--accent-primary)",
              border: msg.sender === "fan" ? "1px solid var(--border-color)" : "none",
              borderRadius: msg.sender === "fan" ? "12px 12px 12px 0px" : "12px 12px 0px 12px",
              padding: "0.75rem 1rem",
              color: "#ffffff"
            }}
          >
            <div style={{ fontSize: "0.8em", color: msg.sender === "fan" ? "var(--text-secondary)" : "rgba(255,255,255,0.8)", marginBottom: "0.25rem", textTransform: "capitalize" }}>
              {msg.sender}
            </div>
            <div>{msg.text}</div>
            <div 
              style={{
                marginTop: "0.5rem",
                paddingTop: "0.5rem",
                borderTop: "1px solid rgba(255,255,255,0.1)",
                color: "var(--accent-secondary)",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem"
              }}
            >
              <span>{msg.translated}</span>
              <button 
                onClick={() => speakTranslatedText(msg.translated, msg.sender === "fan" ? destLang : srcLang)}
                style={{ background: "transparent", border: "none", color: "inherit", cursor: "pointer" }}
                title="Speak Translation"
                aria-label={`Read aloud translation: ${msg.translated}`}
              >
                <Volume2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Input controls */}
      <div style={{ display: "flex", gap: "0.75rem" }}>
        <button
          className="btn"
          onClick={toggleVoiceStream}
          style={{
            backgroundColor: isRecording ? "var(--accent-danger)" : "var(--accent-primary)",
            width: "50px",
            height: "50px",
            borderRadius: "50%",
            padding: 0
          }}
          aria-label={isRecording ? "Stop voice recording" : "Start voice translation stream"}
          title={isRecording ? "Stop Recording" : "Voice Translation"}
        >
          {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
        </button>

        <div style={{ flex: 1, position: "relative" }}>
          <input
            type="text"
            className="input-control"
            placeholder={isRecording ? "Listening..." : "Type text to translate..."}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleTranslate(inputText, "fan")}
            style={{ paddingRight: "45px", height: "50px" }}
            disabled={loading}
            aria-label="Text to translate"
          />
          <button
            onClick={() => handleTranslate(inputText, "fan")}
            style={{
              position: "absolute",
              right: "15px",
              top: "15px",
              background: "transparent",
              border: "none",
              color: "var(--accent-secondary)",
              cursor: "pointer"
            }}
            disabled={loading}
            aria-label="Send text translation"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
