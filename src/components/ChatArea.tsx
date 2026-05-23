import { useState, useRef, useEffect } from "react";
import { motion } from "motion/react";
import { Send, Loader2, Bot, User, Menu, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { GoogleGenAI, Modality } from "@google/genai";
import ReactMarkdown from "react-markdown";
import { useTranslation } from "react-i18next";

export const getGeminiAPIKey = () => {
  if (typeof window !== "undefined") {
    const localKey = localStorage.getItem("GEMINI_API_KEY");
    if (localKey) return localKey;
  }
  return import.meta.env.VITE_GEMINI_API_KEY || (typeof process !== "undefined" ? process.env.GEMINI_API_KEY : "");
};

let ai: GoogleGenAI | null = null;
try {
  const apiKey = getGeminiAPIKey();
  if (apiKey) {
    ai = new GoogleGenAI({ apiKey });
  }
} catch (error) {
  console.error("Failed to initialize Gemini API:", error);
}

export const reinitializeAi = () => {
  try {
    const apiKey = getGeminiAPIKey();
    if (apiKey) {
      ai = new GoogleGenAI({ apiKey });
    } else {
      ai = null;
    }
  } catch (error) {
    console.error("Failed to reinitialize Gemini API:", error);
  }
};

let globalAudioContext: AudioContext | null = null;
let currentAudioSource: AudioBufferSourceNode | null = null;

const playBase64PCM = (base64: string) => {
  stopAudio();
  if (!globalAudioContext) {
    globalAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  }

  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const int16Array = new Int16Array(bytes.buffer);
  const audioBuffer = globalAudioContext.createBuffer(1, int16Array.length, 24000);
  const channelData = audioBuffer.getChannelData(0);

  for (let i = 0; i < int16Array.length; i++) {
    channelData[i] = int16Array[i] / 32768.0;
  }

  const source = globalAudioContext.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(globalAudioContext.destination);
  source.start();
  currentAudioSource = source;
};

export const stopAudio = () => {
  if (currentAudioSource) {
    try {
      currentAudioSource.stop();
      currentAudioSource.disconnect();
    } catch(e) {}
    currentAudioSource = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};

interface Message {
  role: "user" | "model";
  text: string;
}

export default function ChatArea({ 
  sidebarOpen, 
  setSidebarOpen,
  title = "VOV AI",
  greeting = "Xin chào! Tôi là VOV AI. Bạn muốn tôi giúp gì hôm nay? (Viết bài, tạo code, lên lịch, v.v.)",
  systemInstruction = "Bạn là VOV AI, một trợ lý thông minh đa năng với phong cách hiện đại. Hãy trả lời ngắn gọn, súc tích và luôn sẵn sàng hỗ trợ bằng tiếng Việt. Nếu có code, hãy dùng block code.",
  botIcon = "🤖"
}: { 
  sidebarOpen: boolean; 
  setSidebarOpen: (v: boolean) => void;
  title?: string;
  greeting?: string;
  systemInstruction?: string;
  botIcon?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([
    { role: "model", text: greeting }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const chatSessionRef = useRef<any>(null);

  useEffect(() => {
    if (ai && !chatSessionRef.current) {
      try {
        chatSessionRef.current = ai.chats.create({
          model: "gemini-3.5-flash",
          config: {
            systemInstruction: systemInstruction,
          }
        });
      } catch(err) {
        console.error("Lỗi khi khởi tạo Chat:", err);
      }
    }
  }, [systemInstruction]);
  useEffect(() => {
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'vi-VN';

      recognitionRef.current.onstart = () => setIsListening(true);
      recognitionRef.current.onend = () => setIsListening(false);
      recognitionRef.current.onerror = (e: any) => {
        console.error('Speech recognition error', e);
        setIsListening(false);
      };
      
      recognitionRef.current.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setInput(currentTranscript);
      };
    }
  }, []);

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setInput(''); 
      try {
        stopAudio();
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        recognitionRef.current?.start();
      } catch (err) {
        console.error("Speech recognition could not start", err);
        setIsListening(false);
      }
    }
  };

  const speakText = async (text: string) => {
    if (!autoSpeak) return;
    stopAudio();
    
    // Clean text: remove markdown formatting and code blocks for clearer voice output
    const cleanedText = text
      .replace(/```[\s\S]*?```/g, " đoạn mã code ")
      .replace(/[*_#`~>]/g, "")
      .replace(/https?:\/\/[^\s]+/g, " liên kết web ");
      
    if ('speechSynthesis' in window) {
      try {
        const utterance = new SpeechSynthesisUtterance(cleanedText);
        utterance.lang = 'vi-VN';
        utterance.rate = 1.1;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error("Lỗi khi tạo giọng nói:", err);
      }
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    stopAudio();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput("");
    
    // Safety check in case the fallback key is removed and env var is empty
    if (!ai || !chatSessionRef.current) {
      setMessages(prev => [...prev, 
        { role: "user", text: userMsg },
        { 
          role: "model", 
          text: "⚠️ **Lỗi thiết lập AI:** Tôi không tìm thấy `GEMINI_API_KEY` để hoạt động. Vui lòng bấm vào nút **Cài đặt** ở góc dưới bên trái để nhập API Key của bạn."
        }
      ]);
      return;
    }

    const updatedMessages = [...messages, { role: "user" as const, text: userMsg }];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      // Create a temporary model message to show streaming
      setMessages(prev => [...prev, { role: "model", text: "" }]);
      
      const responseStream = await chatSessionRef.current.sendMessageStream({
         message: userMsg
      });

      let fullText = "";

      for await (const chunk of responseStream) {
        if (chunk.text) {
          fullText += chunk.text;
          setMessages(prev => {
            const newMsgs = [...prev];
            newMsgs[newMsgs.length - 1].text = fullText;
            return newMsgs;
          });
        }
      }
      
      // Speak the completed text
      speakText(fullText);
    } catch (error: any) {
      console.error("Chat Error:", error);
      setMessages(prev => {
        const newMsgs = [...prev];
        newMsgs[newMsgs.length - 1].text = `Xin lỗi, đã xảy ra lỗi khi kết nối với máy chủ AI. Chi tiết: ${error.message || "Vui lòng thử lại"}`;
        return newMsgs;
      });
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
          <div className="text-[20px] flex items-center justify-center">
            {botIcon}
          </div>
          <div>
            <h1 className="font-[600] text-brand-text">{title}</h1>
            <div className="flex items-center gap-1.5 text-xs text-brand-muted">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Sẵn sàng trực tuyến
            </div>
          </div>
        </div>
        
        <div className="ml-auto flex items-center">
          <button
            onClick={() => {
              if (autoSpeak) {
                  stopAudio();
                  if (window.speechSynthesis) window.speechSynthesis.cancel();
              }
              setAutoSpeak(!autoSpeak);
            }}
            className="p-2 text-brand-muted hover:text-white transition-colors rounded-full hover:bg-[rgba(255,255,255,0.05)]"
            title={autoSpeak ? "Tắt đọc giọng nói" : "Bật đọc giọng nói"}
          >
            {autoSpeak ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 opacity-50" />}
          </button>
        </div>
      </header>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {messages.map((msg, idx) => {
            const isUser = msg.role === "user";
            return (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-4 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1 ${isUser ? 'bg-slate-800 text-slate-300' : 'bg-gradient-to-br from-blue-500/20 to-purple-600/20 text-purple-400 border border-purple-500/20'}`}>
                  {isUser ? <User className="w-4 h-4" /> : <div className="text-[14px]">{botIcon}</div>}
                </div>
                
                <div className={`max-w-[85%] md:max-w-[75%] px-[16px] py-[16px] rounded-[16px] ${
                  isUser 
                    ? 'bg-brand-panel text-brand-text rounded-tr-none border border-brand-border' 
                    : 'bg-brand-panel text-brand-text rounded-tl-none border border-brand-border'
                }`}>
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  ) : (
                    <>
                      {msg.text.length === 0 && isLoading && idx === messages.length - 1 ? (
                        <div className="flex items-center gap-1.5 py-1">
                          <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                          <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                          <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" />
                        </div>
                      ) : (
                        <div className="markdown-body">
                          <ReactMarkdown>{msg.text}</ReactMarkdown>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}
          <div ref={messagesEndRef} className="h-4" />
        </div>
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 p-4 md:p-[20px] pb-[40px]">
        <div className="max-w-4xl mx-auto relative group">
          <form 
            onSubmit={handleSend}
            className="relative bg-brand-panel border border-brand-border rounded-[16px] flex items-center p-2 transition-colors shadow-2xl"
          >
            <div className="text-[20px] px-3">{botIcon}</div>
            <button
              type="button"
              onClick={toggleListen}
              className={`flex-shrink-0 p-2 mr-2 rounded-full transition-colors outline-none ${
                isListening ? 'text-red-400 bg-[rgba(248,113,113,0.1)] animate-pulse' : 'text-brand-muted hover:text-white hover:bg-[rgba(255,255,255,0.05)]'
              }`}
              title={isListening ? t("chat.listening") : "Nhập bằng giọng nói"}
            >
              {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={isLoading}
              placeholder={t("chat.placeholder")}
              className="flex-1 max-h-48 min-h-[44px] bg-[rgba(255,255,255,0.05)] text-brand-text px-[12px] py-[12px] resize-none outline-none placeholder-brand-muted disabled:opacity-50 rounded-[8px] text-[14px] border border-transparent mr-2"
              rows={1}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="flex-shrink-0 px-[24px] py-[10px] bg-grad text-white rounded-[8px] text-[14px] font-[600] disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-all border-none"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin mx-auto" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </form>
          <div className="text-center mt-3 text-xs text-brand-muted font-medium">
            {title} có thể mắc lỗi. Vui lòng kiểm tra lại thông tin quan trọng.
          </div>
        </div>
      </div>
    </div>
  );
}
