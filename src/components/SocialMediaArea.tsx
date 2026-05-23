import { useState, useRef, useEffect } from "react";
import { motion } from "motion/react";
import { Send, Loader2, Facebook, CheckCircle2, User, Menu, Settings2, Share2, PlusCircle, Check, Mic, MicOff, Sparkles, Image as ImageIcon, X, Database } from "lucide-react";
import { cn } from "../lib/utils";
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from "react-markdown";
import { getGeminiAPIKey } from "./ChatArea";
import { useTranslation } from "react-i18next";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

export default function SocialMediaArea({ 
  sidebarOpen, 
  setSidebarOpen,
}: { 
  sidebarOpen: boolean; 
  setSidebarOpen: (v: boolean) => void;
}) {
  const { t } = useTranslation();
  const [apiProvider, setApiProvider] = useState<"facebook" | "telegram" | "make" | "zernio" | "r2">(() => (localStorage.getItem("SOCIAL_API_PROVIDER") as "facebook" | "telegram" | "make" | "zernio" | "r2") || "facebook");
  const [postTargets, setPostTargets] = useState<string[]>(["facebook", "telegram", "make", "zernio", "r2"]);
  
  const [isFbConnected, setIsFbConnected] = useState(false);
  const [fbPageToken, setFbPageToken] = useState(() => localStorage.getItem("FB_PAGE_TOKEN") || "");
  const [fbPageId, setFbPageId] = useState(() => localStorage.getItem("FB_PAGE_ID") || "");

  const [isTelegramConnected, setIsTelegramConnected] = useState(false);
  const [telegramBotToken, setTelegramBotToken] = useState(() => localStorage.getItem("TELEGRAM_BOT_TOKEN") || "");
  const [telegramChatId, setTelegramChatId] = useState(() => localStorage.getItem("TELEGRAM_CHAT_ID") || "");

  const [isMakeConnected, setIsMakeConnected] = useState(false);
  const [makeWebhookUrl, setMakeWebhookUrl] = useState(() => localStorage.getItem("MAKE_WEBHOOK_URL") || "");

  const [isZernioConnected, setIsZernioConnected] = useState(false);
  const [zernioWebhookUrl, setZernioWebhookUrl] = useState(() => localStorage.getItem("ZERNIO_WEBHOOK_URL") || "");

  const [isR2Connected, setIsR2Connected] = useState(false);
  const [r2AccountId, setR2AccountId] = useState(() => localStorage.getItem("R2_ACCOUNT_ID") || "2c9550239404504ec636c267694b7697");
  const [r2AccessKeyId, setR2AccessKeyId] = useState(() => localStorage.getItem("R2_ACCESS_KEY_ID") || "");
  const [r2SecretAccessKey, setR2SecretAccessKey] = useState(() => localStorage.getItem("R2_SECRET_ACCESS_KEY") || "");
  const [r2BucketName, setR2BucketName] = useState(() => localStorage.getItem("R2_BUCKET_NAME") || "");
  const [r2CustomDomain, setR2CustomDomain] = useState(() => localStorage.getItem("R2_CUSTOM_DOMAIN") || "");
  
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [generatedPost, setGeneratedPost] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [statusType, setStatusType] = useState<"info" | "success" | "error">("info");
  type MediaItem = { id: string; type: 'file' | 'url'; file?: File; url?: string; preview: string };
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [newUrl, setNewUrl] = useState<string>("");

  type PlatformStatus = 'idle' | 'loading' | 'success' | 'error';
  type PublishStatusMap = Record<string, { status: PlatformStatus; message?: string }>;
  const [publishStatuses, setPublishStatuses] = useState<PublishStatusMap>({});
  
  const [showSettings, setShowSettings] = useState(false);
  const [showAiImageGenerator, setShowAiImageGenerator] = useState(false);
  const [aiImagePrompt, setAiImagePrompt] = useState("");
  const [isGeneratingAiImage, setIsGeneratingAiImage] = useState(false);
  const [numberOfAiImages, setNumberOfAiImages] = useState<number>(1);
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

  useEffect(() => {
    setIsFbConnected(!!(fbPageToken && fbPageId));
    setIsTelegramConnected(!!(telegramBotToken && telegramChatId));
    setIsMakeConnected(!!makeWebhookUrl);
    setIsZernioConnected(!!zernioWebhookUrl);
    setIsR2Connected(!!(r2AccountId && r2AccessKeyId && r2SecretAccessKey && r2BucketName));
  }, [fbPageToken, fbPageId, telegramBotToken, telegramChatId, makeWebhookUrl, zernioWebhookUrl, r2AccountId, r2AccessKeyId, r2SecretAccessKey, r2BucketName]);

  const saveSettings = () => {
    localStorage.setItem("SOCIAL_API_PROVIDER", apiProvider);
    localStorage.setItem("FB_PAGE_TOKEN", fbPageToken);
    localStorage.setItem("FB_PAGE_ID", fbPageId);
    localStorage.setItem("TELEGRAM_BOT_TOKEN", telegramBotToken);
    localStorage.setItem("TELEGRAM_CHAT_ID", telegramChatId);
    localStorage.setItem("MAKE_WEBHOOK_URL", makeWebhookUrl);
    localStorage.setItem("ZERNIO_WEBHOOK_URL", zernioWebhookUrl);
    localStorage.setItem("R2_ACCOUNT_ID", r2AccountId);
    localStorage.setItem("R2_ACCESS_KEY_ID", r2AccessKeyId);
    localStorage.setItem("R2_SECRET_ACCESS_KEY", r2SecretAccessKey);
    localStorage.setItem("R2_BUCKET_NAME", r2BucketName);
    localStorage.setItem("R2_CUSTOM_DOMAIN", r2CustomDomain);
    
    setShowSettings(false);
    setStatusMsg("Đã lưu cấu hình kết nối");
    setStatusType("success");
    setTimeout(() => setStatusMsg(""), 3000);
  };

  const handleGenerateContent = async () => {
    if (!prompt.trim()) return;
    
    const geminiKey = getGeminiAPIKey();
    if (!geminiKey) {
      setStatusMsg("Vui lòng cài đặt Gemini API Key trong Cài đặt hệ thống.");
      setStatusType("error");
      return;
    }

    setIsGenerating(true);
    setStatusMsg("");
    setGeneratedPost("");

    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: `Bạn là một chuyên gia Social Media Marketing. Hãy viết một bài đăng mạng xã hội chuyên nghiệp, thu hút, đầy đủ emoji và có hashtag về chủ đề sau. Chú ý: TUYỆT ĐỐI KHÔNG SỬ DỤNG DẤU * (dấu sao/in đậm) trong bài viết:\n\n${prompt}`,
      });

      if (response.text) {
        setGeneratedPost(response.text.replace(/\*/g, ''));
      } else {
        setStatusMsg("Không thể tạo nội dung. Vui lòng thử lại.");
        setStatusType("error");
      }
    } catch (err: any) {
      console.error(err);
      setStatusMsg(`Lỗi tạo nội dung: ${err.message || 'Unknown error'}`);
      setStatusType("error");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateAiImage = async () => {
    if (!aiImagePrompt.trim()) return;

    const geminiKey = getGeminiAPIKey();
    if (!geminiKey) {
      setStatusMsg("Vui lòng cài đặt Gemini API Key trong Cài đặt hệ thống.");
      setStatusType("error");
      return;
    }

    setIsGeneratingAiImage(true);
    setStatusMsg("");

    try {
      const newMediaItems: any[] = [];
      const fetchPromises = Array.from({ length: numberOfAiImages }).map(async (_, i) => {
        const seed = Math.floor(Math.random() * 1000000) + i;
        const encodedPrompt = encodeURIComponent(aiImagePrompt.trim() + ", social media illustration, high resolution");
        const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?seed=${seed}&width=1024&height=1024&nologo=true`;
        
        try {
          const res = await fetch(url);
          const blob = await res.blob();
          const file = new File([blob], `ai_image_${Date.now()}_${Math.random().toString(36).substring(7)}.jpeg`, { type: 'image/jpeg' });
          const preview = URL.createObjectURL(blob);
          
          return {
            id: Math.random().toString(36).substring(7),
            type: 'file' as const,
            file: file,
            preview: preview,
          };
        } catch (e) {
          console.error("Failed to fetch pollinations image", e);
          return null;
        }
      });
      
      const results = await Promise.all(fetchPromises);
      results.forEach(item => {
        if (item) newMediaItems.push(item);
      });
        
      if (newMediaItems.length > 0) {
          setMediaItems(prev => [...prev, ...newMediaItems]);
          setShowAiImageGenerator(false);
          setAiImagePrompt("");
          setStatusMsg("Đã tạo ảnh AI thành công và thêm vào danh sách đính kèm!");
          setStatusType("success");
          setTimeout(() => setStatusMsg(""), 3000);
        } else {
          setStatusMsg("Không tạo được hình ảnh. Vui lòng thử lại với prompt khác.");
          setStatusType("error");
        }
    } catch (err: any) {
      console.error("Image generation error:", err);
      setStatusMsg(`Lỗi tạo ảnh: ${err.message || "Vui lòng thử lại"}`);
      setStatusType("error");
    } finally {
      setIsGeneratingAiImage(false);
    }
  };

  const handlePost = async () => {
    if (postTargets.length === 0) {
      setStatusMsg("Vui lòng chọn ít nhất 1 nền tảng để đăng bài.");
      setStatusType("error");
      return;
    }

    if (postTargets.includes("facebook") && !isFbConnected) {
      setStatusMsg("Vui lòng kết nối tài khoản Facebook (cài đặt Token & Page ID) trước khi đăng bài.");
      setStatusType("error");
      setApiProvider("facebook");
      setShowSettings(true);
      return;
    }

    if (postTargets.includes("telegram") && !isTelegramConnected) {
      setStatusMsg("Vui lòng kết nối Telegram (cài đặt Bot Token & Chat ID) trước khi đăng bài.");
      setStatusType("error");
      setApiProvider("telegram");
      setShowSettings(true);
      return;
    }

    if (postTargets.includes("make") && !isMakeConnected) {
      setStatusMsg("Vui lòng cung cấp Make Webhook URL trước khi đăng bài.");
      setStatusType("error");
      setApiProvider("make");
      setShowSettings(true);
      return;
    }

    if (postTargets.includes("zernio") && !isZernioConnected) {
      setStatusMsg("Vui lòng cung cấp Zernio Webhook URL trước khi đăng bài.");
      setStatusType("error");
      setApiProvider("zernio");
      setShowSettings(true);
      return;
    }

    if (postTargets.includes("r2") && !isR2Connected) {
      setStatusMsg("Vui lòng cấu hình Cloudflare R2 trước khi tải lên dữ liệu.");
      setStatusType("error");
      setApiProvider("r2");
      setShowSettings(true);
      return;
    }

    if (!generatedPost.trim() && mediaItems.length === 0) return;

    setIsPosting(true);
    setStatusMsg(`Đang đăng lên ${postTargets.join(', ')}...`);
    setStatusType("info");

    let successMsg: string[] = [];
    let errorMsg: string[] = [];

    const newStatuses: PublishStatusMap = {};
    postTargets.forEach(t => newStatuses[t] = { status: 'loading' });
    setPublishStatuses(newStatuses);

    const updateStatus = (target: string, status: PlatformStatus, message?: string) => {
      setPublishStatuses(prev => ({ ...prev, [target]: { status, message } }));
    };

    try {
      const tasks = [];

      if (postTargets.includes("facebook")) {
        tasks.push((async () => {
          try {
            let response;
            if (mediaItems.length === 1) {
              const item = mediaItems[0];
              if (item.type === 'file') {
                const formData = new FormData();
                formData.append('source', item.file!);
                formData.append('message', generatedPost);
                formData.append('access_token', fbPageToken);

                response = await fetch(`https://graph.facebook.com/v19.0/${fbPageId}/photos`, {
                  method: 'POST',
                  body: formData,
                });
              } else {
                response = await fetch(`https://graph.facebook.com/v19.0/${fbPageId}/photos`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    url: item.url,
                    message: generatedPost,
                    access_token: fbPageToken,
                  }),
                });
              }
            } else if (mediaItems.length > 1) {
              const photoIds = [];
              for (const item of mediaItems) {
                let r;
                if (item.type === 'file') {
                  const fd = new FormData();
                  fd.append('source', item.file!);
                  fd.append('published', 'false');
                  fd.append('access_token', fbPageToken);
                  r = await fetch(`https://graph.facebook.com/v19.0/${fbPageId}/photos`, { method: 'POST', body: fd });
                } else {
                  r = await fetch(`https://graph.facebook.com/v19.0/${fbPageId}/photos`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: item.url, published: false, access_token: fbPageToken }),
                  });
                }
                const d = await r.json();
                if (d.id) {
                  photoIds.push(d.id);
                } else {
                  throw new Error(d.error?.message || "Lỗi upload ảnh phụ");
                }
              }
              response = await fetch(`https://graph.facebook.com/v19.0/${fbPageId}/feed`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  message: generatedPost,
                  attached_media: photoIds.map(id => ({ media_fbid: id })),
                  access_token: fbPageToken
                }),
              });
            } else {
              response = await fetch(`https://graph.facebook.com/v19.0/${fbPageId}/feed`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  message: generatedPost,
                  access_token: fbPageToken,
                }),
              });
            }

            const data = await response.json();

            if (response.ok && (data.id || data.post_id)) {
              successMsg.push(`FB: ${data.post_id || data.id}`);
              updateStatus("facebook", "success", "Đã đăng");
            } else {
              throw new Error(data.error?.message || "Lỗi không xác định");
            }
          } catch (err: any) {
            console.error("FB Error:", err);
            errorMsg.push(`FB: ${err.message}`);
            updateStatus("facebook", "error", err.message);
          }
        })());
      } 
      
      if (postTargets.includes("telegram")) {
        tasks.push((async () => {
          try {
            let response;
            if (mediaItems.length === 1) {
              const item = mediaItems[0];
              if (item.type === 'file') {
                const formData = new FormData();
                formData.append('chat_id', telegramChatId);
                formData.append('photo', item.file!);
                formData.append('caption', generatedPost);
                formData.append('parse_mode', 'HTML');

                response = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendPhoto`, {
                  method: 'POST',
                  body: formData,
                });
              } else {
                response = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendPhoto`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    chat_id: telegramChatId,
                    photo: item.url,
                    caption: generatedPost,
                    parse_mode: 'HTML',
                  }),
                });
              }
            } else if (mediaItems.length > 1) {
              const formData = new FormData();
              formData.append('chat_id', telegramChatId);
              const mediaArray = mediaItems.map((item, idx) => {
                 const obj: any = { type: 'photo', media: item.type === 'file' ? `attach://photo${idx}` : item.url };
                 if (idx === 0) { obj.caption = generatedPost; obj.parse_mode = 'HTML'; }
                 return obj;
              });
              formData.append('media', JSON.stringify(mediaArray));
              mediaItems.forEach((item, idx) => {
                 if (item.type === 'file') formData.append(`photo${idx}`, item.file!);
              });
              response = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMediaGroup`, { method: 'POST', body: formData });
            } else {
              response = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  chat_id: telegramChatId,
                  text: generatedPost,
                }),
              });
            }

            const data = await response.json();

            if (response.ok && data.ok) {
              successMsg.push(`TG: ${mediaItems.length > 1 ? "Album" : data.result.message_id}`);
              updateStatus("telegram", "success", "Đã đăng");
            } else {
              throw new Error(data.description || "Lỗi không xác định");
            }
          } catch (err: any) {
            console.error("TG Error:", err);
            errorMsg.push(`TG: ${err.message}`);
            updateStatus("telegram", "error", err.message);
          }
        })());
      }

      if (postTargets.includes("make")) {
        tasks.push((async () => {
          try {
            const formData = new FormData();
            formData.append('text', generatedPost);
            
            if (mediaItems.length > 0) {
              const fileItems = mediaItems.filter(i => i.type === 'file');
              const urlItems = mediaItems.filter(i => i.type === 'url');

              if (fileItems.length > 0) {
                formData.append('file', fileItems[0].file!);
                const dataUrl = await new Promise<string>((resolve) => {
                  const reader = new FileReader();
                  reader.onloadend = () => resolve(reader.result as string);
                  reader.readAsDataURL(fileItems[0].file!);
                });
                formData.append('file_base64', dataUrl);
                formData.append('file_name', fileItems[0].file!.name);
              }
              if (urlItems.length > 0) {
                formData.append('image_url', urlItems[0].url!);
              }

              // Array cho Make khi có nhiều ảnh
              fileItems.forEach(item => {
                formData.append('media_files', item.file!);
              });
              urlItems.forEach(item => {
                formData.append('media_urls', item.url!);
              });
            }

            const response = await fetch(makeWebhookUrl, {
              method: 'POST',
              body: formData,
            });

            if (response.ok) {
              successMsg.push(`Make: Thành công`);
              updateStatus("make", "success", "Đã gửi Webhook");
            } else if (response.status === 410) {
              throw new Error(`Scenario TẮT / KHÔNG TỒN TẠI (410)`);
            } else {
              throw new Error(`Lỗi ${response.status}`);
            }
          } catch (err: any) {
            console.error("Make Error:", err);
            if (err.name === 'TypeError' && err.message.includes('fetch')) {
               errorMsg.push(`Make: Lỗi kết nối`);
               updateStatus("make", "error", "Lỗi mạng hoặc bị chặn");
            } else {
               errorMsg.push(`Make: ${err.message}`);
               updateStatus("make", "error", err.message);
            }
          }
        })());
      }

      if (postTargets.includes("zernio")) {
        tasks.push((async () => {
          try {
            const formData = new FormData();
            formData.append('text', generatedPost);
            
            if (mediaItems.length > 0) {
              const fileItems = mediaItems.filter(i => i.type === 'file');
              const urlItems = mediaItems.filter(i => i.type === 'url');

              if (fileItems.length > 0) {
                formData.append('file', fileItems[0].file!);
                const dataUrl = await new Promise<string>((resolve) => {
                  const reader = new FileReader();
                  reader.onloadend = () => resolve(reader.result as string);
                  reader.readAsDataURL(fileItems[0].file!);
                });
                formData.append('file_base64', dataUrl);
                formData.append('file_name', fileItems[0].file!.name);
              }
              if (urlItems.length > 0) {
                formData.append('image_url', urlItems[0].url!);
              }

              fileItems.forEach(item => {
                formData.append('media_files', item.file!);
              });
              urlItems.forEach(item => {
                formData.append('media_urls', item.url!);
              });
            }

            const response = await fetch(zernioWebhookUrl, {
              method: 'POST',
              body: formData,
            });

            if (response.ok) {
              successMsg.push(`Zernio: Thành công`);
              updateStatus("zernio", "success", "Đã gửi Webhook");
            } else if (response.status === 410) {
              throw new Error(`Endpoint TẮT / KHÔNG TỒN TẠI (410)`);
            } else {
              throw new Error(`Lỗi ${response.status}`);
            }
          } catch (err: any) {
            console.error("Zernio Error:", err);
            errorMsg.push(`Zernio: Lỗi kết nối`);
            updateStatus("zernio", "error", err.message || "Lỗi mạng hoặc bị chặn");
          }
        })());
      }

      if (postTargets.includes("r2")) {
        tasks.push((async () => {
          try {
            const s3 = new S3Client({
              region: "auto",
              endpoint: `https://${r2AccountId}.r2.cloudflarestorage.com`,
              credentials: {
                accessKeyId: r2AccessKeyId,
                secretAccessKey: r2SecretAccessKey,
              },
            });

            const timestamp = Date.now();
            let uploadedCount = 0;

            if (generatedPost.trim()) {
              const textFileName = `post_${timestamp}.txt`;
              await s3.send(new PutObjectCommand({
                Bucket: r2BucketName,
                Key: textFileName,
                Body: generatedPost,
                ContentType: "text/plain",
              }));
              uploadedCount++;
            }

            for (let i = 0; i < mediaItems.length; i++) {
              const item = mediaItems[i];
              let fileBody: File | Blob | ArrayBuffer | null = null;
              let contentType = '';
              let fileName = '';

              if (item.type === 'file' && item.file) {
                fileBody = item.file;
                contentType = item.file.type || 'image/jpeg';
                const cleanName = item.file.name.replace(/[^a-zA-Z0-9.-]/g, '_').replace(/_+/g, '_');
                fileName = `media_${timestamp}_${i}_${cleanName}`;
              } else if (item.type === 'url' && item.preview.startsWith('data:')) {
                const base64Data = item.preview.split(',')[1];
                const mimeTypeMatch = item.preview.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+).*,.*/);
                const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/png';
                const byteString = atob(base64Data);
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for (let j = 0; j < byteString.length; j++) {
                  ia[j] = byteString.charCodeAt(j);
                }
                fileBody = ia;
                contentType = mimeType;
                let ext = "png";
                if (mimeType.includes("jpeg") || mimeType.includes("jpg")) ext = "jpg";
                fileName = `media_${timestamp}_${i}.${ext}`;
              } else if (item.type === 'url' && item.url) {
                const res = await fetch(item.url);
                const blob = await res.blob();
                fileBody = blob;
                contentType = blob.type || 'image/jpeg';
                const parsedUrl = new URL(item.url);
                const cleanName = parsedUrl.pathname.split('/').pop()?.replace(/[^a-zA-Z0-9.-]/g, '_') || 'image';
                fileName = `media_${timestamp}_${i}_${cleanName}`;
              }

              if (fileBody && fileName) {
                await s3.send(new PutObjectCommand({
                  Bucket: r2BucketName,
                  Key: fileName,
                  Body: fileBody as any,
                  ContentType: contentType,
                }));
                uploadedCount++;
              }
            }

            if (uploadedCount > 0) {
              successMsg.push(`R2: Đã tải lên ${uploadedCount} file`);
              updateStatus("r2", "success", `Đã lưu ${uploadedCount} file`);
            } else {
              updateStatus("r2", "idle");
            }
          } catch (err: any) {
            console.error("R2 Error:", err);
            errorMsg.push(`R2: ${err.message}`);
            updateStatus("r2", "error", err.message || "Lỗi tải lên");
          }
        })());
      }

      await Promise.allSettled(tasks);

      if (errorMsg.length > 0) {
        setStatusMsg(`Lỗi: ${errorMsg.join(" | ")} ${successMsg.length > 0 ? ` (Thành công: ${successMsg.join(", ")})` : ''}`);
        setStatusType("error");
      } else {
        setStatusMsg(`Đăng bài thành công! (${successMsg.join(", ")})`);
        setStatusType("success");
        setMediaItems([]);
      }
    } catch (err: any) {
      console.error('API Error:', err);
      setStatusMsg(`Lỗi khi đăng bài: ${err.message}`);
      setStatusType("error");
    } finally {
      setIsPosting(false);
    }
  };

  const isCurrentProviderConnected = 
    apiProvider === "facebook" ? isFbConnected : 
    apiProvider === "telegram" ? isTelegramConnected : 
    apiProvider === "make" ? isMakeConnected : 
    apiProvider === "zernio" ? isZernioConnected : 
    apiProvider === "r2" ? isR2Connected : false;

  return (
    <div className="flex flex-col h-full relative" style={{ background: 'radial-gradient(circle at 80% 20%, rgba(124, 58, 237, 0.05) 0%, transparent 40%)' }}>
      
      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-brand-panel border border-brand-border rounded-xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto custom-scrollbar"
          >
            <button 
              onClick={() => setShowSettings(false)}
              className="absolute top-4 right-4 text-brand-muted hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-brand-accent-blue" />
              Cấu hình MXH
            </h2>

            <div className="space-y-6">
              
              <div className="flex bg-brand-bg p-1 rounded-lg border border-brand-border">
                  <button
                    onClick={() => setApiProvider("facebook")}
                    className={cn(
                        "flex-1 py-1.5 text-sm font-medium rounded-md transition-colors",
                        apiProvider === "facebook" ? "bg-[rgba(255,255,255,0.1)] text-white shadow" : "text-brand-muted hover:text-white"
                    )}
                  >
                    Facebook
                  </button>
                  <button
                    onClick={() => setApiProvider("telegram")}
                    className={cn(
                        "flex-1 py-1.5 text-sm font-medium rounded-md transition-colors",
                        apiProvider === "telegram" ? "bg-[rgba(255,255,255,0.1)] text-white shadow" : "text-brand-muted hover:text-white"
                    )}
                  >
                    Telegram
                  </button>
                  <button
                    onClick={() => setApiProvider("make")}
                    className={cn(
                        "flex-1 py-1.5 text-sm font-medium rounded-md transition-colors",
                        apiProvider === "make" ? "bg-[rgba(255,255,255,0.1)] text-white shadow" : "text-brand-muted hover:text-white"
                    )}
                  >
                    Make Webhook
                  </button>
                  <button
                    onClick={() => setApiProvider("zernio")}
                    className={cn(
                        "flex-1 py-1.5 text-sm font-medium rounded-md transition-colors",
                        apiProvider === "zernio" ? "bg-[rgba(255,255,255,0.1)] text-white shadow" : "text-brand-muted hover:text-white"
                    )}
                  >
                    Zernio
                  </button>
                  <button
                    onClick={() => setApiProvider("r2")}
                    className={cn(
                        "flex-1 py-1.5 text-sm font-medium rounded-md transition-colors",
                        apiProvider === "r2" ? "bg-[rgba(255,255,255,0.1)] text-white shadow" : "text-brand-muted hover:text-white"
                    )}
                  >
                    R2
                  </button>
              </div>

              {apiProvider === "facebook" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-muted mb-2">Facebook Page ID / Group ID</label>
                    <input 
                      type="text"
                      value={fbPageId}
                      onChange={(e) => setFbPageId(e.target.value)}
                      placeholder="VD: 1234567890"
                      className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-brand-muted mb-2">Access Token (Page hoặc User)</label>
                    <input 
                      type="password"
                      value={fbPageToken}
                      onChange={(e) => setFbPageToken(e.target.value)}
                      placeholder="EAAB..."
                      className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                    />
                    <p className="text-xs text-brand-muted mt-2 space-y-1">
                      <b>Cách lấy Access Token:</b><br />
                      1. Vào <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">Graph API Explorer</a><br />
                      2. Thêm quyền: <code>pages_manage_posts</code> (nếu là Page) hoặc <code>publish_to_groups</code> (nếu là Group)<br />
                      3. Ở mục "User or Page", chọn tên Page hoặc lấy User Token<br />
                      4. Bấm "Generate Access Token" và copy dải mã đó lắp vào đây.
                    </p>
                  </div>
                </motion.div>
              )}

              {apiProvider === "telegram" && (
                 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-muted mb-2">Telegram Bot Token</label>
                    <input 
                      type="password"
                      value={telegramBotToken}
                      onChange={(e) => setTelegramBotToken(e.target.value)}
                      placeholder="VD: 123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
                      className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-brand-muted mb-2">Chat ID hoặc Channel Username</label>
                    <input 
                      type="text"
                      value={telegramChatId}
                      onChange={(e) => setTelegramChatId(e.target.value)}
                      placeholder="VD: @my_channel_name hoặc -100123456"
                      className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                    />
                    <p className="text-xs text-brand-muted mt-2 space-y-1">
                      <b>Cách lấy kết nối Telegram:</b><br />
                      1. Chat với <a href="https://t.me/botfather" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">@BotFather</a> để tạo Bot và lấy Token.<br />
                      2. Thêm Bot vào Group/Channel của bạn và cấp quyền Admin (Post Messages).<br />
                      3. Nhập <b>Username của Channel</b> (VD: <code>@vovedu_news</code>) vào ô Chat ID.
                    </p>
                  </div>
                </motion.div>
              )}

              {apiProvider === "make" && (
                 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-muted mb-2">Make Webhook URL</label>
                    <input 
                      type="text"
                      value={makeWebhookUrl}
                      onChange={(e) => setMakeWebhookUrl(e.target.value)}
                      placeholder="https://hook.eu1.make.com/..."
                      className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                    />
                    <p className="text-xs text-brand-muted mt-2 space-y-1">
                      <b>Cách lấy Make Webhook URL:</b><br />
                      1. Trong Make.com, tạo một scenario mới.<br />
                      2. Thêm module: <b>Webhooks</b> &rarr; <b>Custom webhook</b>.<br />
                      3. Tạo một Hook mới và copy URL dán vào đây.<br />
                      4. Hệ thống gửi lên dạng Multipart. Khi đăng nhiều ảnh cùng lúc: ảnh tải lên sẽ nằm trong mảng `media_files` (dạng collection file của Make), còn link ảnh ở mảng `media_urls`.<br />
                      5. Nối module Facebook Pages sau đó trên Make.com. (Ánh xạ `media_files[1]: data` cho ảnh 1, `media_files[2]: data` cho ảnh 2...)
                    </p>
                  </div>
                </motion.div>
              )}

              {apiProvider === "zernio" && (
                 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-muted mb-2">Zernio Webhook URL</label>
                    <input 
                      type="text"
                      value={zernioWebhookUrl}
                      onChange={(e) => setZernioWebhookUrl(e.target.value)}
                      placeholder="https://webhook.zernio.com/..."
                      className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                    />
                    <p className="text-xs text-brand-muted mt-2 space-y-1">
                      <b>Cách lấy Zernio Webhook URL:</b><br />
                      1. Cấu hình kịch bản tự động trong phần mềm hoặc dịch vụ Zernio của bạn để nhận Webhook.<br />
                      2. Copy Webhook URL do Zernio cấp dán vào đây.<br />
                      3. Dữ liệu văn bản sẽ gửi trong trường <b>text</b>, ảnh file trong <b>media_files</b>, link ảnh trong <b>media_urls</b>.
                    </p>
                  </div>
                </motion.div>
              )}

              {apiProvider === "r2" && (
                 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-muted mb-2">R2 Account ID</label>
                    <input 
                      type="text"
                      value={r2AccountId}
                      onChange={(e) => setR2AccountId(e.target.value)}
                      placeholder="Nhập Cloudflare Account ID"
                      className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-muted mb-2">Access Key ID</label>
                    <input 
                      type="text"
                      value={r2AccessKeyId}
                      onChange={(e) => setR2AccessKeyId(e.target.value)}
                      placeholder="Nhập Access Key ID"
                      className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-muted mb-2">Secret Access Key</label>
                    <input 
                      type="password"
                      value={r2SecretAccessKey}
                      onChange={(e) => setR2SecretAccessKey(e.target.value)}
                      placeholder="Nhập Secret Access Key"
                      className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-muted mb-2">Tên Bucket</label>
                    <input 
                      type="text"
                      value={r2BucketName}
                      onChange={(e) => setR2BucketName(e.target.value)}
                      placeholder="Ví dụ: my-bucket"
                      className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                    />
                  </div>
                  <p className="text-xs text-brand-muted mt-2 space-y-1">
                    <b>Hướng dẫn cấu hình Cloudflare R2:</b><br />
                    1. Đăng nhập vào Cloudflare, truy cập R2 Object Storage.<br />
                    2. Tìm <b>Account ID</b> ở góc trên bên phải hoặc URL bảng điều khiển R2.<br />
                    3. Tạo 1 Bucket.<br />
                    4. Chuyển qua "Manage R2 API Tokens" và tạo token cấp phép "Object Read & Write" để lấy Access Key ID và Secret Access Key.<br />
                    5. Bạn cần cấu hình CORS cho bucket để hệ thống có thể upload tải lên trực tiếp.
                  </p>
                </motion.div>
              )}

              <button 
                onClick={saveSettings}
                className="w-full bg-brand-accent-blue/20 text-brand-accent-blue border border-brand-accent-blue/50 hover:bg-brand-accent-blue/30 font-medium py-3 rounded-lg transition-colors mt-4 flex justify-center items-center gap-2"
              >
                <Check className="w-4 h-4" />
                Lưu cấu hình
              </button>
            </div>
          </motion.div>
        </div>
      )}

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
            <div className="text-[20px] flex items-center justify-center text-blue-500">
              <Share2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-[600] text-brand-text">{t("social.title")}</h1>
              <div className="flex items-center gap-1.5 text-xs text-brand-muted">
                {t("social.desc")}
              </div>
            </div>
          </div>
        </div>
        
        <button
          onClick={() => setShowSettings(true)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${isCurrentProviderConnected ? 'bg-blue-500/10 text-blue-400 border-blue-500/30 hover:bg-blue-500/20' : 'bg-[rgba(255,255,255,0.05)] text-brand-muted border-brand-border hover:text-white'}`}
        >
          {isCurrentProviderConnected ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Settings2 className="w-3.5 h-3.5" />}
          {isCurrentProviderConnected ? t("social.connected") : t("social.config")}
        </button>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col">
        <div className="max-w-4xl flex-1 mx-auto w-full space-y-6">
          
          {statusMsg && (
            <div className={`p-4 rounded-xl text-sm border flex items-center gap-2 ${
              statusType === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' :
              statusType === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
              'bg-blue-500/10 border-blue-500/20 text-blue-400'
            }`}>
              {statusType === 'success' ? <CheckCircle2 className="w-4 h-4" /> : 
               statusType === 'error' ? <div className="w-4 h-4 flex items-center justify-center font-bold">!</div> : 
               <Loader2 className="w-4 h-4 animate-spin" />}
              {statusMsg}
            </div>
          )}

          <div className="bg-brand-panel border border-brand-border rounded-xl p-5 shadow-sm">
            <h3 className="text-white font-medium mb-3">{t("social.step1")}</h3>
            
            <div className="mb-3 flex flex-wrap gap-2">
              <button
                onClick={() => setPrompt("Tìm kiếm thông tin tuyển sinh mới nhất trên website https://edu.vov.vn/. Sau đó, dựa vào các thông tin vừa tìm được, hãy viết một bài đăng mạng xã hội quảng bá tuyển sinh cực kỳ thu hút cho trường Cao đẳng Phát thanh - Truyền hình I (VOVEDU). Kêu gọi học sinh đăng ký xét tuyển ngay. Bắt buộc kèm theo link website: https://edu.vov.vn/ . Giọng văn năng động, trẻ trung, chuyên nghiệp, nêu bật lợi thế đào tạo thực hành. Có đầy đủ emoji và các hashtag liên quan như #VOVEDU #Tuyensinh #PhatThanhTruyenHinh")}
                className="px-3 py-1.5 text-xs font-medium rounded-full bg-[rgba(255,255,255,0.05)] border border-brand-border text-brand-muted hover:text-white hover:bg-[rgba(255,255,255,0.1)] transition-colors flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Mẫu: Tuyển sinh VOVEDU
              </button>
              
              <button
                onClick={() => setPrompt("Viết bài đăng mạng xã hội giới thiệu ngành Điện tử (Điện tử VTE) một cách cực kỳ sinh động và thu hút. Nêu bật các ưu điểm vượt trội: môi trường học tập chú trọng thực hành, trang thiết bị tiên tiến, tay nghề vững vàng và cam kết việc làm sau khi ra trường. Khuyến khích người xem tìm hiểu ngay qua link: https://www.facebook.com/share/1GDPRBs9ys/?mibextid=wwXIfr hoặc truy cập fanpage. Giọng văn trẻ trung, năng động, đầy nhiệt huyết. Bố cục chia đoạn rõ ràng, kèm đầy đủ emoji và các hashtag: #VTE #DienTuVTE #VOVEDU #HocNghe #TuongLaiVungChac")}
                className="px-3 py-1.5 text-xs font-medium rounded-full bg-[rgba(255,255,255,0.05)] border border-brand-border text-brand-muted hover:text-white hover:bg-[rgba(255,255,255,0.1)] transition-colors flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Mẫu: Điện tử VTE
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm text-brand-muted mb-2">{t("social.topic")}</label>
              <div className="flex bg-brand-bg border border-brand-border rounded-lg items-start focus-within:border-brand-accent-blue transition-colors">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={t("social.prompt_placeholder")}
                  className="w-full min-h-[100px] bg-transparent px-4 py-3 text-white focus:outline-none resize-y"
                />
                <button
                  type="button"
                  onClick={toggleListen}
                  className={cn(
                    "p-2 m-2 rounded-full shrink-0 transition-all",
                    isListening 
                      ? "bg-red-500/20 text-red-500 hover:bg-red-500/30" 
                      : "text-brand-muted hover:text-white hover:bg-[rgba(255,255,255,0.05)]"
                  )}
                >
                  {isListening ? <Mic className="w-5 h-5 animate-pulse" /> : <MicOff className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <button
              onClick={handleGenerateContent}
              disabled={isGenerating || !prompt.trim()}
              className="flex items-center justify-center gap-2 px-6 py-2.5 bg-brand-accent-purple/20 text-brand-accent-purple hover:bg-brand-accent-purple/30 border border-brand-accent-purple/50 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
              {t("social.generate")}
            </button>
          </div>

          <div className="bg-brand-panel border border-brand-border rounded-xl p-5 shadow-sm">
            <h3 className="text-white font-medium mb-3">
              {t("social.step2")}
            </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                <label className={cn("relative flex flex-col p-3 rounded-xl border cursor-pointer transition-all overflow-hidden", postTargets.includes('facebook') ? "bg-blue-500/10 border-blue-500/50" : "bg-brand-bg border-brand-border hover:border-brand-border/80")}>
                  <input 
                    type="checkbox" 
                    className="hidden"
                    checked={postTargets.includes('facebook')}
                    onChange={(e) => {
                      if (e.target.checked) setPostTargets([...postTargets, 'facebook']);
                      else setPostTargets(postTargets.filter(t => t !== 'facebook'));
                    }}
                  />
                  <div className="flex items-center mb-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1877F2]/20 text-[#1877F2] mr-3">
                      <Facebook className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm text-white">Facebook Page</div>
                      <div className="text-xs text-brand-muted">
                       {isFbConnected ? <span className="text-blue-400">{t("social.connected")}</span> : <span className="text-yellow-500">{t("social.not_connected")}</span>}
                      </div>
                    </div>
                    <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", postTargets.includes('facebook') ? "border-blue-500 bg-blue-500" : "border-brand-muted")}>
                      {postTargets.includes('facebook') && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </div>
                  {publishStatuses['facebook'] && (
                    <div className="mt-1 pt-2 border-t border-brand-border/50 flex items-center justify-between text-xs">
                       <span className="text-brand-muted">Tiến trình:</span>
                       {publishStatuses['facebook'].status === 'loading' && <span className="text-blue-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> Đang đăng...</span>}
                       {publishStatuses['facebook'].status === 'success' && <span className="text-green-400 flex items-center gap-1"><Check className="w-3 h-3"/> Thành công</span>}
                       {publishStatuses['facebook'].status === 'error' && <span className="text-red-400 flex items-center gap-1"><X className="w-3 h-3"/> Thất bại</span>}
                    </div>
                  )}
                </label>

                <label className={cn("relative flex flex-col p-3 rounded-xl border cursor-pointer transition-all overflow-hidden", postTargets.includes('telegram') ? "bg-sky-500/10 border-sky-500/50" : "bg-brand-bg border-brand-border hover:border-brand-border/80")}>
                  <input 
                    type="checkbox" 
                    className="hidden"
                    checked={postTargets.includes('telegram')}
                    onChange={(e) => {
                      if (e.target.checked) setPostTargets([...postTargets, 'telegram']);
                      else setPostTargets(postTargets.filter(t => t !== 'telegram'));
                    }}
                  />
                  <div className="flex items-center mb-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#0088cc]/20 text-[#0088cc] mr-3">
                      <Send className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm text-white">Telegram Channel</div>
                      <div className="text-xs text-brand-muted">
                       {isTelegramConnected ? <span className="text-sky-400">Đã kết nối</span> : <span className="text-yellow-500">Chưa kết nối</span>}
                      </div>
                    </div>
                    <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", postTargets.includes('telegram') ? "border-sky-500 bg-sky-500" : "border-brand-muted")}>
                      {postTargets.includes('telegram') && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </div>
                  {publishStatuses['telegram'] && (
                    <div className="mt-1 pt-2 border-t border-brand-border/50 flex items-center justify-between text-xs">
                       <span className="text-brand-muted">Tiến trình:</span>
                       {publishStatuses['telegram'].status === 'loading' && <span className="text-sky-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> Đang đăng...</span>}
                       {publishStatuses['telegram'].status === 'success' && <span className="text-green-400 flex items-center gap-1"><Check className="w-3 h-3"/> Thành công</span>}
                       {publishStatuses['telegram'].status === 'error' && <span className="text-red-400 flex items-center gap-1"><X className="w-3 h-3"/> Thất bại</span>}
                    </div>
                  )}
                </label>

                <label className={cn("relative flex flex-col p-3 rounded-xl border cursor-pointer transition-all overflow-hidden", postTargets.includes('make') ? "bg-purple-500/10 border-purple-500/50" : "bg-brand-bg border-brand-border hover:border-brand-border/80")}>
                  <input 
                    type="checkbox" 
                    className="hidden"
                    checked={postTargets.includes('make')}
                    onChange={(e) => {
                      if (e.target.checked) setPostTargets([...postTargets, 'make']);
                      else setPostTargets(postTargets.filter(t => t !== 'make'));
                    }}
                  />
                  <div className="flex items-center mb-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-500/20 text-purple-400 mr-3">
                      <Settings2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm text-white">Make Webhook</div>
                      <div className="text-xs text-brand-muted">
                       {isMakeConnected ? <span className="text-purple-400">Đã kết nối</span> : <span className="text-yellow-500">Chưa cấu hình</span>}
                      </div>
                    </div>
                    <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", postTargets.includes('make') ? "border-purple-500 bg-purple-500" : "border-brand-muted")}>
                      {postTargets.includes('make') && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </div>
                  {publishStatuses['make'] && (
                    <div className="mt-1 pt-2 border-t border-brand-border/50 flex items-center justify-between text-xs">
                       <span className="text-brand-muted">Tiến trình:</span>
                       {publishStatuses['make'].status === 'loading' && <span className="text-purple-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> Đang gửi...</span>}
                       {publishStatuses['make'].status === 'success' && <span className="text-green-400 flex items-center gap-1"><Check className="w-3 h-3"/> Thành công</span>}
                       {publishStatuses['make'].status === 'error' && <span className="text-red-400 flex items-center gap-1"><X className="w-3 h-3"/> Thất bại</span>}
                    </div>
                  )}
                </label>

                <label className={cn("relative flex flex-col p-3 rounded-xl border cursor-pointer transition-all overflow-hidden", postTargets.includes('zernio') ? "bg-orange-500/10 border-orange-500/50" : "bg-brand-bg border-brand-border hover:border-brand-border/80")}>
                  <input 
                    type="checkbox" 
                    className="hidden"
                    checked={postTargets.includes('zernio')}
                    onChange={(e) => {
                      if (e.target.checked) setPostTargets([...postTargets, 'zernio']);
                      else setPostTargets(postTargets.filter(t => t !== 'zernio'));
                    }}
                  />
                  <div className="flex items-center mb-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-500/20 text-orange-400 mr-3">
                      <Settings2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm text-white">Zernio Webhook</div>
                      <div className="text-xs text-brand-muted">
                       {isZernioConnected ? <span className="text-orange-400">Đã kết nối</span> : <span className="text-yellow-500">Chưa cấu hình</span>}
                      </div>
                    </div>
                    <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", postTargets.includes('zernio') ? "border-orange-500 bg-orange-500" : "border-brand-muted")}>
                      {postTargets.includes('zernio') && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </div>
                  {publishStatuses['zernio'] && (
                    <div className="mt-1 pt-2 border-t border-brand-border/50 flex items-center justify-between text-xs">
                       <span className="text-brand-muted">Tiến trình:</span>
                       {publishStatuses['zernio'].status === 'loading' && <span className="text-orange-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> Đang gửi...</span>}
                       {publishStatuses['zernio'].status === 'success' && <span className="text-green-400 flex items-center gap-1"><Check className="w-3 h-3"/> Thành công</span>}
                       {publishStatuses['zernio'].status === 'error' && <span className="text-red-400 flex items-center gap-1"><X className="w-3 h-3"/> Thất bại</span>}
                    </div>
                  )}
                </label>

                <label className={cn("relative flex flex-col p-3 rounded-xl border cursor-pointer transition-all overflow-hidden", postTargets.includes('r2') ? "bg-emerald-500/10 border-emerald-500/50" : "bg-brand-bg border-brand-border hover:border-brand-border/80")}>
                  <input 
                    type="checkbox" 
                    className="hidden"
                    checked={postTargets.includes('r2')}
                    onChange={(e) => {
                      if (e.target.checked) setPostTargets([...postTargets, 'r2']);
                      else setPostTargets(postTargets.filter(t => t !== 'r2'));
                    }}
                  />
                  <div className="flex items-center mb-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 mr-3">
                      <Database className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm text-white">Cloudflare R2</div>
                      <div className="text-xs text-brand-muted">
                       {isR2Connected ? <span className="text-emerald-400">Đã cấu hình</span> : <span className="text-yellow-500">Chưa cấu hình</span>}
                      </div>
                    </div>
                    <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", postTargets.includes('r2') ? "border-emerald-500 bg-emerald-500" : "border-brand-muted")}>
                      {postTargets.includes('r2') && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </div>
                  {publishStatuses['r2'] && (
                    <div className="mt-1 pt-2 border-t border-brand-border/50 flex items-center justify-between text-xs">
                       <span className="text-brand-muted">Tiến trình:</span>
                       {publishStatuses['r2'].status === 'loading' && <span className="text-emerald-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> Đang tải lên...</span>}
                       {publishStatuses['r2'].status === 'success' && <span className="text-green-400 flex items-center gap-1"><Check className="w-3 h-3"/> Thành công</span>}
                       {publishStatuses['r2'].status === 'error' && <span className="text-red-400 flex items-center gap-1"><X className="w-3 h-3"/> Thất bại</span>}
                    </div>
                  )}
                </label>
              </div>
              
              <div className="bg-brand-bg rounded-lg border border-brand-border p-4 mb-4 min-h-[150px]">
                {isGenerating ? (
                  <div className="h-full flex items-center justify-center text-brand-muted opacity-70">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" /> Đang thiết kế nội dung...
                  </div>
                ) : (
                  <textarea
                    value={generatedPost}
                    onChange={(e) => setGeneratedPost(e.target.value)}
                    className="w-full min-h-[250px] bg-transparent text-gray-200 focus:outline-none resize-y"
                    placeholder={t("social.post_placeholder")}
                  />
                )}
              </div>

              {!isGenerating && (
                 <div className="mb-4">
                   {mediaItems.length > 0 && (
                     <div className="flex gap-3 overflow-x-auto pb-3 mb-2 custom-scrollbar">
                       {mediaItems.map((item) => (
                         <div key={item.id} className="relative inline-block flex-shrink-0">
                           <img src={item.preview} alt="Preview" className="h-24 w-24 rounded-md object-cover border border-brand-border" onError={(e) => (e.currentTarget.style.display = 'none')} />
                           <button
                             onClick={() => setMediaItems(mediaItems.filter(i => i.id !== item.id))}
                             className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition-colors"
                           >
                             <X className="w-3 h-3" />
                           </button>
                         </div>
                       ))}
                     </div>
                   )}
                   <input
                     type="file"
                     accept="image/*"
                     id="media-upload"
                     multiple
                     className="hidden"
                     onChange={(e) => {
                       if (e.target.files) {
                         const newItems = Array.from(e.target.files).map(file => ({
                           id: Math.random().toString(36).substring(7),
                           type: 'file' as const,
                           file,
                           preview: URL.createObjectURL(file)
                         }));
                         setMediaItems(prev => [...prev, ...newItems]);
                         e.target.value = ''; // Reset input to allow selecting the same file again
                       }
                     }}
                   />
                   <div className="flex flex-col sm:flex-row gap-2">
                     <label htmlFor="media-upload" className="cursor-pointer flex-1 flex items-center justify-center gap-2 text-brand-muted hover:text-white transition-colors text-sm border border-dashed border-brand-border hover:border-brand-accent-blue px-3 py-3 rounded-md hover:bg-[rgba(255,255,255,0.02)]">
                       <ImageIcon className="w-4 h-4" />
                       {t("social.add_image")} (nhiều ảnh)
                     </label>
                     <div className="flex-1 flex gap-2">
                       <input 
                         type="text"
                         value={newUrl}
                         onChange={(e) => setNewUrl(e.target.value)}
                         placeholder="Hoặc dán URL ảnh..."
                         className="flex-1 bg-transparent border border-dashed border-brand-border rounded-md px-3 text-sm text-white placeholder:text-brand-muted focus:outline-none focus:border-brand-accent-blue transition-colors"
                       />
                       <button
                         onClick={() => {
                           if (newUrl.trim()) {
                             setMediaItems([...mediaItems, { id: Math.random().toString(36).substring(7), type: 'url', url: newUrl.trim(), preview: newUrl.trim() }]);
                             setNewUrl("");
                           }
                         }}
                         disabled={!newUrl.trim()}
                         className="px-4 py-2 bg-brand-accent-blue/20 text-brand-accent-blue rounded-md text-sm font-medium hover:bg-brand-accent-blue/30 disabled:opacity-50 transition-colors"
                       >
                         Thêm
                       </button>
                     </div>
                   </div>

                   {/* AI Image Generation Area */}
                   <div className="mt-2 text-center">
                     <div className="flex items-center justify-center gap-2 mb-2">
                       <div className="h-[1px] flex-1 bg-brand-border/50"></div>
                       <span className="text-xs text-brand-muted shrink-0 px-2 min-w-max">Thiết kế sáng tạo</span>
                       <div className="h-[1px] flex-1 bg-brand-border/50"></div>
                     </div>
                     {!showAiImageGenerator ? (
                       <button
                         onClick={() => setShowAiImageGenerator(true)}
                         className="w-full sm:w-auto px-4 py-2 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 hover:text-purple-300 border border-purple-500/30 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 mx-auto"
                       >
                         <Sparkles className="w-4 h-4" />
                         Tạo ảnh bằng AI (Imagen 3)
                       </button>
                     ) : (
                       <div className="flex gap-2">
                         <input 
                           type="text"
                           value={aiImagePrompt}
                           onChange={(e) => setAiImagePrompt(e.target.value)}
                           onKeyDown={(e) => {
                             if (e.key === 'Enter') handleGenerateAiImage();
                           }}
                           placeholder="Mô tả hình ảnh bạn muốn tạo..."
                           className="flex-1 bg-brand-bg border border-brand-border text-white px-3 py-2 rounded-md text-sm focus:outline-none focus:border-purple-500 transition-colors"
                         />
                         <select
                           value={numberOfAiImages}
                           onChange={(e) => setNumberOfAiImages(Number(e.target.value))}
                           className="bg-brand-bg border border-brand-border text-white px-2 py-2 rounded-md text-sm focus:outline-none focus:border-purple-500"
                           title="Số lượng ảnh"
                         >
                           <option value={1}>1 ảnh</option>
                           <option value={2}>2 ảnh</option>
                           <option value={3}>3 ảnh</option>
                           <option value={4}>4 ảnh</option>
                         </select>
                         <button
                           onClick={handleGenerateAiImage}
                           disabled={!aiImagePrompt.trim() || isGeneratingAiImage}
                           className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-sm font-medium disabled:opacity-50 transition-colors flex items-center justify-center min-w-[100px]"
                         >
                           {isGeneratingAiImage ? <Loader2 className="w-4 h-4 animate-spin" /> : "Tạo ngay"}
                         </button>
                         <button
                           onClick={() => setShowAiImageGenerator(false)}
                           className="px-3 py-2 bg-brand-border/50 hover:bg-brand-border text-white rounded-md transition-colors"
                           title="Đóng"
                         >
                           <X className="w-4 h-4" />
                         </button>
                       </div>
                     )}
                   </div>
                 </div>
              )}

              <button
                onClick={handlePost}
                disabled={isPosting || !generatedPost.trim() || isGenerating || postTargets.length === 0}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 text-white rounded-lg font-medium transition-colors bg-brand-accent-blue hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPosting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Share2 className="w-5 h-5" />}
                {isPosting ? t("social.publishing") : t("social.publish")}
              </button>
            </div>

        </div>
      </div>
    </div>
  );
}

