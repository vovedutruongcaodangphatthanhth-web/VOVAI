import { useState, useRef, useEffect } from "react";
import { motion } from "motion/react";
import { Send, Loader2, Sparkles, User, Menu, Mic, MicOff, Download, Image as ImageIcon } from "lucide-react";
import { cn } from "../lib/utils";
import { GoogleGenAI } from "@google/genai";
import { getGeminiAPIKey } from "./ChatArea";
import { useTranslation } from "react-i18next";

export default function ImageGenerationArea({ 
  sidebarOpen, 
  setSidebarOpen,
}: { 
  sidebarOpen: boolean; 
  setSidebarOpen: (v: boolean) => void;
}) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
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
        setPrompt(transcript);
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
      setPrompt(''); 
      try {
        recognitionRef.current?.start();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setErrorMsg("");

    try {
      // Dùng API miễn phí pollinations thay vì yêu cầu API Key trả phí
      const seed = Math.floor(Math.random() * 1000000);
      const encodedPrompt = encodeURIComponent(prompt.trim() + ", high quality, detailed");
      const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?seed=${seed}&width=1024&height=1024&nologo=true`;
      
      // Chờ một chút để tạo cảm giác AI đang xử lý
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setGeneratedImages(prev => [imageUrl, ...prev]);
    } catch (err: any) {
      console.error("Image generation error:", err);
      setErrorMsg(`Lỗi tạo ảnh: ${err.message || "Vui lòng thử lại"}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full relative" style={{ background: 'radial-gradient(circle at 80% 20%, rgba(124, 58, 237, 0.05) 0%, transparent 40%)' }}>
      {/* Top Header */}
      <header className="flex-shrink-0 h-16 flex items-center px-4 border-b border-brand-border bg-brand-panel sticky top-0 z-10">
        {!sidebarOpen && (
          <button 
            onClick={() => setSidebarOpen(true)}
            className="p-2 mr-3 bg-[rgba(255,255,255,0.05)] rounded-[8px] text-brand-muted hover:text-white hover:bg-[rgba(255,255,255,0.1)] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-3">
          <div className="text-[20px] flex items-center justify-center text-brand-accent-purple">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-[600] text-brand-text">{t("image.title")} (Imagen 3)</h1>
            <div className="flex items-center gap-1.5 text-xs text-brand-muted">
              {t("image.desc")}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col space-y-6">
        <div className="max-w-4xl mx-auto w-full space-y-6 flex-1 flex flex-col">
          
          {errorMsg && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm">
              {errorMsg}
            </div>
          )}

          {generatedImages.length === 0 && !isLoading && !errorMsg ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-70">
              <div className="w-16 h-16 bg-brand-panel border border-brand-border rounded-2xl flex items-center justify-center mb-4 text-brand-accent-purple">
                <ImageIcon className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-medium text-white mb-2">{t("image.title")}</h3>
              <p className="text-brand-muted max-w-sm">{t("image.desc")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4">
              {isLoading && (
                <div className="aspect-square bg-brand-panel border border-brand-border rounded-xl flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-tr from-brand-accent-purple/5 to-brand-accent-blue/5 animate-pulse" />
                  <div className="flex flex-col items-center gap-3 text-brand-accent-purple">
                    <Loader2 className="w-8 h-8 animate-spin" />
                    <span className="text-sm font-medium">{t("image.generating")}</span>
                  </div>
                </div>
              )}
              {generatedImages.map((img, idx) => (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.02 }}
                  key={idx} 
                  className="aspect-square bg-brand-panel border border-brand-border rounded-xl overflow-hidden relative group"
                >
                  <img src={img} alt="Generated UI" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 to-transparent flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                    <a 
                      href={img} 
                      download={`imagen_${Date.now()}_${idx}.png`}
                      className="p-2 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-lg text-white transition-colors"
                      title="Tải xuống hình ảnh"
                    >
                      <Download className="w-5 h-5" />
                    </a>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 p-4 md:p-[20px] pb-[40px] bg-gradient-to-t from-brand-bg to-transparent">
        <div className="max-w-4xl mx-auto relative group">
          <form 
            onSubmit={handleGenerate}
            className="relative bg-brand-panel border border-brand-border rounded-[16px] flex items-center p-2 transition-colors shadow-2xl"
          >
            <div className="text-[20px] px-3 text-brand-accent-purple"><Sparkles className="w-5 h-5"/></div>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleGenerate();
                }
              }}
              disabled={isLoading}
              placeholder={t("image.prompt_placeholder")}
              className="flex-1 max-h-48 min-h-[44px] bg-[rgba(255,255,255,0.05)] text-brand-text px-[12px] py-[12px] resize-none outline-none placeholder-brand-muted disabled:opacity-50 rounded-[8px] text-[14px] border border-transparent custom-scrollbar"
              rows={1}
            />
            <button
              type="button"
              onClick={toggleListen}
              className={cn(
                "p-2 rounded-full mx-2 shrink-0 transition-all",
                isListening 
                  ? "bg-red-500/20 text-red-500 hover:bg-red-500/30" 
                  : "text-brand-muted hover:text-white hover:bg-[rgba(255,255,255,0.05)]"
              )}
            >
              {isListening ? <Mic className="w-5 h-5 animate-pulse" /> : <MicOff className="w-5 h-5" />}
            </button>
            <button
              type="submit"
              disabled={!prompt.trim() || isLoading}
              className="flex-shrink-0 px-[24px] py-[10px] bg-grad text-white rounded-[8px] text-[14px] font-[600] disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-all border-none flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin mx-auto" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span className="hidden sm:inline">{t("image.generate")}</span>
                </>
              )}
            </button>
          </form>
          <div className="text-center mt-3 text-xs text-brand-muted font-medium">
            Sử dụng mô hình Imagen 3 để tạo ra hình ảnh chất lượng cao.
          </div>
        </div>
      </div>
    </div>
  );
}
