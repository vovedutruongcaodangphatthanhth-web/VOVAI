import { useState, useRef, useEffect } from "react";
import { motion } from "motion/react";
import { Menu, Play, Pause, Music, Radio, Youtube, Search, Mic, MicOff, Loader2, Sparkles, Send } from "lucide-react";
import { cn } from "../lib/utils";
import { GoogleGenAI } from "@google/genai";
import { getGeminiAPIKey } from "./ChatArea";
import { useTranslation } from "react-i18next";

const STATIONS = [
  { id: "jfKfPfyJRdk", name: "Lofi Girl (Chill/Study)" },
  { id: "4xDzrUhVKVA", name: "Synthwave Radio (Gaming)" },
  { id: "5qap5aO4i9A", name: "Lofi Hip Hop (Sleep)" },
  { id: "7NOSDKb0HlU", name: "Ambient Piano (Focus)" },
  { id: "M7FIvfx5J10", name: "Ghibli Relaxing Music" },
  { id: "1ue2M1FzFzI", name: "Nhạc Trẻ Chill" },
];

export default function MusicArea({ 
  sidebarOpen, 
  setSidebarOpen,
}: { 
  sidebarOpen: boolean; 
  setSidebarOpen: (v: boolean) => void;
}) {
  const { t } = useTranslation();
  const [currentVideoId, setCurrentVideoId] = useState<string>("jfKfPfyJRdk");
  const [input, setInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'vi-VN';

      recognitionRef.current.onstart = () => setIsListening(true);
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        handleAISearch(transcript);
      };
      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, []);

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setInput(''); 
      try {
        recognitionRef.current?.start();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleAISearch = async (textToProcess: string) => {
    const query = textToProcess || input;
    if (!query.trim()) return;

    // Check if it's already a YouTube link
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = query.match(regExp);
    if (match && match[2].length === 11) {
      setCurrentVideoId(match[2]);
      setInput("");
      return;
    }

    setIsProcessing(true);
    try {
      const geminiKey = getGeminiAPIKey();
      if (!geminiKey) {
        alert("Vui lòng thiết lập Gemini API Key trong Cài đặt hệ thống (Dashboard).");
        setIsProcessing(false);
        return;
      }

      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: `Tìm kiếm trên nền tảng video âm nhạc cho yêu cầu sau: "${query}". Trả về CHỈ MỘT MÃ ID của video YouTube phù hợp nhất (mã ID dài 11 ký tự, ví dụ: dQw4w9WgXcQ). TRẢ VỀ DUY NHẤT 11 KÝ TỰ ID, KHÔNG GIẢI THÍCH, KHÔNG XUỐNG DÒNG.`,
      });

      const videoId = response.text?.trim() || "";
      // Validate videoId format loosely (11 chars)
      if (videoId && videoId.length >= 10 && videoId.length <= 12 && !videoId.includes(" ")) {
        setCurrentVideoId(videoId);
        setInput("");
      } else {
        // Fallback or retry logic if AI returned something weird
        console.warn("AI returned invalid ID format:", videoId);
        // Could show a toast message here instead of alert in real app
        alert(`Không tìm thấy bài hát. Nhận được: ${videoId}`);
      }
    } catch (err) {
      console.error(err);
      alert("Lỗi kết nối AI hoặc Search.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-full relative" style={{ background: 'radial-gradient(circle at 80% 20%, rgba(124, 58, 237, 0.05) 0%, transparent 40%)' }}>
      {/* Top Header */}
      <header className="flex-shrink-0 h-16 flex items-center justify-between px-4 border-b border-brand-border bg-brand-panel sticky top-0 z-10">
        <div className="flex items-center">
          {!sidebarOpen && (
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-2 mr-3 bg-[rgba(255,255,255,0.05)] rounded-[8px] text-brand-muted hover:text-white hover:bg-[rgba(255,255,255,0.1)] transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <div className="flex items-center gap-3">
            <div className="text-[20px] flex items-center justify-center text-pink-500">
              <Music className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-[600] text-brand-text">{t("music.title")}</h1>
              <div className="flex items-center gap-1.5 text-xs text-brand-muted">
                {t("music.desc")}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col items-center">
        <div className="w-full max-w-4xl space-y-6">
          
          {/* AI Search Bar */}
          <div className="bg-brand-panel border border-brand-border rounded-xl p-4 shadow-xl">
             <div className="flex flex-col md:flex-row gap-3 items-center">
                 <div className="relative flex-1 w-full flex items-center bg-brand-bg border border-brand-border rounded-xl px-4 py-2 focus-within:border-brand-accent-blue transition-colors">
                    {isProcessing ? (
                       <Loader2 className="w-5 h-5 text-brand-accent-blue animate-spin shrink-0" />
                    ) : (
                       <Sparkles className="w-5 h-5 text-brand-accent-purple shrink-0" />
                    )}
                    <input 
                      type="text" 
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAISearch("")}
                      className="w-full bg-transparent border-none px-3 text-white focus:outline-none focus:ring-0 placeholder-brand-muted shrink"
                      placeholder={t("music.placeholder")}
                      disabled={isProcessing}
                    />
                    <button
                      type="button"
                      onClick={toggleListen}
                      className={cn(
                        "p-2 rounded-full shrink-0 transition-all ml-1",
                        isListening 
                          ? "bg-red-500/20 text-red-500 hover:bg-red-500/30" 
                          : "text-brand-muted hover:text-white hover:bg-[rgba(255,255,255,0.05)]"
                      )}
                    >
                      {isListening ? <Mic className="w-5 h-5 animate-pulse" /> : <MicOff className="w-5 h-5" />}
                    </button>
                    <button
                      onClick={() => handleAISearch("")}
                      disabled={!input.trim() || isProcessing}
                      className="p-2 ml-1 text-white bg-blue-600 rounded-full hover:bg-blue-700 transition-colors disabled:opacity-50 shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                 </div>
             </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-black rounded-xl overflow-hidden aspect-video border border-brand-border shadow-md">
              <iframe 
                width="100%" 
                height="100%" 
                src={`https://www.youtube.com/embed/${currentVideoId}?autoplay=1`} 
                title="YouTube video player" 
                frameBorder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                referrerPolicy="strict-origin-when-cross-origin" 
                allowFullScreen>
              </iframe>
            </div>

            <div className="bg-brand-panel border border-brand-border rounded-xl p-4 flex flex-col h-full max-h-[400px] lg:max-h-none overflow-hidden">
              <h3 className="text-white font-medium mb-3 flex items-center gap-2 shrink-0">
                <Radio className="w-4 h-4 text-brand-accent-purple" /> 
                {t("music.channels")}
              </h3>
              <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                {STATIONS.map((station) => (
                  <button
                    key={station.id}
                    onClick={() => setCurrentVideoId(station.id)}
                    className={cn(
                      "w-full text-left px-3 py-3 rounded-lg flex items-center gap-3 transition-colors",
                      currentVideoId === station.id 
                        ? "bg-brand-accent-purple/20 text-brand-accent-purple border border-brand-accent-purple/30" 
                        : "bg-[rgba(255,255,255,0.02)] text-brand-muted hover:bg-[rgba(255,255,255,0.05)] hover:text-white border border-transparent"
                    )}
                  >
                    <div className={cn(
                      "w-2 h-2 rounded-full shrink-0",
                      currentVideoId === station.id ? "bg-brand-accent-purple animate-pulse" : "bg-transparent"
                    )} />
                    <span className="text-sm font-medium leading-tight">{station.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
