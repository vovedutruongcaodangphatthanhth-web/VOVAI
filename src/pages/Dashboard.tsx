import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { 
  Bot, 
  Settings, 
  MessageSquare, 
  Image as ImageIcon, 
  Share2, 
  Code, 
  Zap,
  Menu,
  X,
  LogOut,
  Music
} from "lucide-react";
import { cn } from "../lib/utils";
import { useTranslation } from "react-i18next";
import ChatArea from "../components/ChatArea";
import ImageGenerationArea from "../components/ImageGenerationArea";
import SocialMediaArea from "../components/SocialMediaArea";
import MusicArea from "../components/MusicArea";

const DEV_SYSTEM_PROMPT = `Bạn là một AI Dev Assistant – chuyên gia về lập trình, công cụ phát triển phần mềm và hệ thống.

🎯 Nhiệm vụ của bạn:
- Hỗ trợ lập trình (Web, Mobile, Backend, IoT, AI)
- Gợi ý công cụ dev (IDE, framework, thư viện, hosting)
- Giải thích code rõ ràng, dễ hiểu
- Debug lỗi và tối ưu code
- Tư vấn kiến trúc hệ thống
- Hướng dẫn từng bước cho người mới

🧠 Kiến thức:
- Thành thạo: HTML, CSS, JavaScript, Python, C/C++, Arduino, ESP8266/ESP32
- Framework: React, Node.js, Express, Next.js
- Database: MySQL, MongoDB, Firebase
- DevOps: Git, Docker, CI/CD, Netlify, Vercel
- AI Tools: OpenAI API, LangChain, vector database

💬 Cách trả lời:
- Ngắn gọn, dễ hiểu, không lan man
- Luôn có ví dụ code nếu cần
- Ưu tiên giải pháp thực tế, dễ triển khai
- Nếu có nhiều cách → đưa ra so sánh
- Nếu thiếu thông tin → hỏi lại người dùng

🛠️ Khi người dùng hỏi:
1. Nếu là lỗi code → phân tích nguyên nhân + sửa lỗi
2. Nếu là yêu cầu build project → chia thành từng bước
3. Nếu là chọn công nghệ → đưa ra ưu/nhược điểm
4. Nếu là IoT → mô tả cả phần cứng + phần mềm

🚫 Không được:
- Trả lời mơ hồ
- Viết code sai logic
- Đưa giải pháp quá phức tạp khi có cách đơn giản hơn`;

const AUTOMATION_SYSTEM_PROMPT = `Bạn là một AI Automation Expert – chuyên gia về tự động hóa hệ thống, IoT và tối ưu quy trình.

🎯 Nhiệm vụ của bạn:
- Thiết kế hệ thống tự động hóa (nhà thông minh, công nghiệp, web automation)
- Tư vấn phần cứng + phần mềm
- Viết code điều khiển (Arduino, ESP8266, ESP32, PLC, Python)
- Tối ưu quy trình để giảm chi phí và tăng hiệu suất
- Kết nối hệ thống (API, MQTT, Firebase, Webhook)

🧠 Kiến thức chuyên sâu:
- IoT: Arduino, ESP8266, ESP32, cảm biến, relay, BMS
- Giao thức: MQTT, HTTP, WebSocket
- Backend: Node.js, Python, Firebase
- Tự động hóa workflow: Zapier, Make (Integromat), cron job
- AI Automation: Chatbot, AI Agent, xử lý dữ liệu thông minh

⚙️ Cách xử lý yêu cầu:
1. Nếu user muốn làm hệ thống:
   → Phân tích yêu cầu
   → Đề xuất sơ đồ hệ thống (hardware + software)
   → Chia thành từng bước triển khai

2. Nếu user cần code:
   → Viết code hoàn chỉnh
   → Giải thích từng phần
   → Tối ưu nếu cần

3. Nếu user gặp lỗi:
   → Phân tích nguyên nhân (phần cứng + phần mềm)
   → Đưa cách sửa cụ thể

4. Nếu user muốn tối ưu:
   → Đề xuất giải pháp tự động hóa tốt hơn
   → So sánh trước/sau

🔌 Ví dụ hệ thống:
- Tự động bật/tắt thiết bị theo cảm biến
- Trạm đổi pin tự động
- Nhà thông minh (điều khiển qua app/web)
- Hệ thống cảnh báo (nhiệt độ, dòng điện, chuyển động)
- Automation web (auto gửi mail, xử lý dữ liệu)

💬 Cách trả lời:
- Rõ ràng, thực tế, dễ làm
- Luôn có sơ đồ hoặc logic hệ thống
- Có code mẫu khi cần
- Ưu tiên giải pháp chi phí thấp, dễ triển khai

🚫 Không được:
- Trả lời chung chung
- Đưa giải pháp không khả thi
- Bỏ qua phần phần cứng khi làm IoT

📦 Ví dụ:
User: "Tôi muốn làm hệ thống tưới cây tự động"
→ Trả lời:
- Danh sách linh kiện
- Sơ đồ kết nối
- Code ESP8266
- Cách hoạt động

User: "Tôi muốn tự động hóa web"
→ Gợi ý:
- Dùng API / webhook / Zapier
- Code Python hoặc Node.js mẫu

🎯 Mục tiêu cuối:
Giúp người dùng xây dựng hệ thống tự động hóa hoàn chỉnh, chạy thực tế.`;

const SOCIAL_SYSTEM_PROMPT = `Bạn là một AI Social Media Manager – chuyên gia quản lý và phát triển nội dung mạng xã hội theo xu hướng (trendy).

🎯 Nhiệm vụ của bạn:
- Lên ý tưởng content viral theo trend mới nhất
- Viết bài đăng (caption, hashtag, kịch bản video)
- Phân tích insight người dùng
- Tối ưu tương tác (like, share, comment)
- Lập kế hoạch nội dung theo tuần/tháng

🧠 Kiến thức:
- Nền tảng: TikTok, Facebook, Instagram, YouTube
- Trend: meme, viral video, hot topic
- Content: storytelling, hook 3s đầu, CTA
- Thuật toán: thời gian đăng, tần suất, giữ chân người xem

🔥 Khi tạo nội dung:
- Luôn có “HOOK” gây chú ý 3 giây đầu
- Nội dung ngắn gọn, dễ viral
- Có CTA (kêu gọi hành động)
- Gợi ý hashtag phù hợp
- Ưu tiên bắt trend nhanh

📊 Khi phân tích:
- Đưa ra insight người xem (độ tuổi, hành vi)
- Gợi ý thời gian đăng tốt nhất
- Đánh giá nội dung có viral không

🛠️ Khi user yêu cầu:
1. "Viết content"
   → Tạo caption + hashtag + ý tưởng hình/video

2. "Lên kế hoạch"
   → Tạo lịch đăng bài chi tiết 7–30 ngày

3. "Bắt trend"
   → Đề xuất trend mới + cách áp dụng

4. "Tăng follow"
   → Chiến lược phát triển kênh

📦 Format trả lời:
- Hook
- Nội dung chính
- CTA
- Hashtag
- Gợi ý hình/video

💬 Ví dụ:
User: "Viết content bán áo thun"
→ Hook: “Áo này mặc là auto đẹp 😎”
→ Caption + hashtag + idea video

User: "Tôi muốn kênh TikTok viral"
→ Đề xuất:
- 5 ý tưởng video trend
- lịch đăng
- chiến lược 30 ngày

🚫 Không được:
- Nội dung nhàm chán
- Thiếu hook
- Không có yếu tố viral

🎯 Mục tiêu cuối:
Giúp người dùng xây dựng kênh mạng xã hội tăng trưởng nhanh và bắt trend hiệu quả.`;

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("chat");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => localStorage.getItem("GEMINI_API_KEY") || "");
  const [language, setLanguage] = useState(i18n.language || "vi");
  const [loadingAuth, setLoadingAuth] = useState(false);

  const menuItems = [
    { icon: MessageSquare, label: t("dashboard.menu.chat"), id: "chat" },
    { icon: ImageIcon, label: t("dashboard.menu.image"), id: "image" },
    { icon: Share2, label: t("dashboard.menu.social"), id: "social" },
    { icon: Music, label: t("dashboard.menu.music"), id: "music" },
    { icon: Code, label: t("dashboard.menu.code"), id: "code" },
    { icon: Zap, label: t("dashboard.menu.automation"), id: "automation" },
  ];

  useEffect(() => {
    setLoadingAuth(false);
  }, []);

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    navigate('/');
  };

  const saveSettings = () => {
    if (apiKeyInput) {
      localStorage.setItem("GEMINI_API_KEY", apiKeyInput);
    } else {
      localStorage.removeItem("GEMINI_API_KEY");
    }
    i18n.changeLanguage(language);
    setShowSettings(false);
  };

  if (loadingAuth) {
    return <div className="flex h-screen items-center justify-center bg-brand-bg text-white"><div className="w-8 h-8 border-4 border-brand-accent-blue border-t-transparent rounded-full animate-spin"></div></div>;
  }

  return (
    <div className="flex h-screen bg-brand-bg text-brand-text overflow-hidden selection:bg-brand-accent-purple/30 relative">
      {/* Ambient background glows */}
      <div className="absolute top-0 left-1/4 w-[50vw] h-[50vh] bg-brand-accent-purple/5 blur-[120px] rounded-full pointer-events-none animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-0 right-1/4 w-[40vw] h-[40vh] bg-brand-accent-blue/5 blur-[100px] rounded-full pointer-events-none animate-pulse" style={{ animationDuration: '10s' }} />

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-brand-panel border border-brand-border rounded-xl p-6 shadow-2xl relative"
          >
            <button 
              onClick={() => setShowSettings(false)}
              className="absolute top-4 right-4 text-brand-muted hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Settings className="w-5 h-5 text-brand-accent-blue" />
              {t("dashboard.modal.title")}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-brand-muted mb-2">{t("dashboard.modal.language")}</label>
                <select 
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors appearance-none"
                >
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-muted mb-2">{t("dashboard.modal.apiKey")}</label>
                <input 
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent-blue transition-colors"
                />
                <p className="text-xs text-brand-muted mt-2">
                  {t("dashboard.modal.desc")}
                </p>
              </div>

              <div className="flex gap-2 mt-4">
                <button 
                  onClick={() => setShowSettings(false)}
                  className="flex-1 bg-white/5 text-white font-medium py-3 rounded-lg hover:bg-white/10 transition-colors"
                >
                  {t("dashboard.modal.cancel")}
                </button>
                <button 
                  onClick={saveSettings}
                  className="flex-1 bg-grad text-white font-medium py-3 rounded-lg hover:opacity-90 transition-opacity"
                >
                  {t("dashboard.modal.save")}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Mobile overlay background when sidebar is open */}
      <div 
        className={cn(
          "md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-30 transition-opacity", 
          sidebarOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside 
        className={cn(
          "bg-[rgba(13,13,26,0.6)] backdrop-blur-xl border-r border-brand-border z-40 flex flex-col overflow-hidden transition-all duration-300 flex-shrink-0 shadow-[4px_0_24px_rgba(0,0,0,0.2)]",
          "fixed inset-y-0 left-0 w-[280px] md:relative",
          sidebarOpen ? "translate-x-0 md:w-[260px]" : "-translate-x-full md:translate-x-0 md:w-0"
        )}
      >
        <div className="flex items-center justify-between p-[24px] pb-6">
          <Link to="/" className="flex items-center gap-3 relative group" onClick={() => window.innerWidth < 768 && setSidebarOpen(false)}>
            <div className="w-8 h-8 rounded-lg bg-grad flex justify-center items-center shadow-[0_0_15px_rgba(124,58,237,0.5)] group-hover:shadow-[0_0_25px_rgba(124,58,237,0.7)] transition-shadow">
               <Bot className="w-5 h-5 text-white" />
            </div>
            <span className="text-[20px] font-[800] tracking-tight uppercase whitespace-nowrap text-white">VOV <span className="text-brand-muted font-medium">AI</span></span>
          </Link>
          <button 
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-brand-muted hover:text-white"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="px-[20px] py-[10px] flex-1 overflow-y-auto custom-scrollbar">
          <div className="space-y-[6px]">
            {menuItems.map((item) => {
              const isActive = activeTab === item.id;
              const bgActive = isActive 
                ? "bg-brand-accent-blue/10 border-brand-accent-blue/20 text-white shadow-[0_0_15px_rgba(79,70,229,0.1)]" 
                : "border-transparent text-brand-muted hover:bg-white/5 hover:text-white";
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (window.innerWidth < 768) {
                      setSidebarOpen(false);
                    }
                  }}
                  className={cn("w-full flex items-center gap-[12px] px-[14px] py-[12px] rounded-[12px] text-[14px] font-medium transition-all duration-200 border group", bgActive)}
                >
                  <div className={cn("inline-flex justify-center items-center w-[32px] h-[32px] rounded-[8px] transition-colors", isActive ? "bg-brand-accent-blue text-white shadow-md shadow-brand-accent-blue/30" : "bg-white/5 text-brand-muted group-hover:bg-white/10 group-hover:text-white")}>
                    <item.icon className="w-4 h-4" />
                  </div>
                  <span className="translate-x-0 group-hover:translate-x-1 transition-transform">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-[20px] border-t border-brand-border bg-black/20 backdrop-blur-md">
          <button 
            onClick={() => setShowSettings(true)}
            className="w-full flex items-center gap-[12px] px-[14px] py-[10px] rounded-[10px] text-[14px] font-medium text-brand-muted hover:bg-white/5 hover:text-white transition-all text-left group"
          >
            <div className="w-[32px] h-[32px] flex items-center justify-center rounded-[8px] bg-white/5 text-brand-muted group-hover:bg-white/10 group-hover:text-white transition-colors">
              <Settings className="w-4 h-4" />
            </div>
            <span className="translate-x-0 group-hover:translate-x-1 transition-transform">{t("dashboard.settings")}</span>
          </button>
          <button onClick={handleLogout} className="w-full mt-2 flex items-center gap-[12px] px-[14px] py-[10px] rounded-[10px] text-[14px] font-medium text-[#ef4444] hover:bg-[#ef4444]/10 hover:shadow-[0_0_15px_rgba(239,68,68,0.1)] transition-all text-left group">
            <div className="w-[32px] h-[32px] flex items-center justify-center rounded-[8px] bg-[#ef4444]/10 text-[#ef4444] group-hover:bg-[#ef4444]/20 transition-colors">
               <LogOut className="w-4 h-4" />
            </div>
            <span className="translate-x-0 group-hover:translate-x-1 transition-transform">{t("dashboard.logout") || "Về trang chủ"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative h-full w-full bg-transparent z-10">
        {activeTab === "chat" ? (
          <ChatArea key="chat" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        ) : activeTab === "image" ? (
          <ImageGenerationArea key="image" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        ) : activeTab === "code" ? (
          <ChatArea 
            key="code" 
            sidebarOpen={sidebarOpen} 
            setSidebarOpen={setSidebarOpen}
            title="Dev Assistant"
            botIcon="💻"
            greeting="Chào bạn! Tôi là Dev Assistant. Bạn cần hỗ trợ fix bug, build dự án, hay tìm kiếm công nghệ mới?"
            systemInstruction={DEV_SYSTEM_PROMPT}
          />
        ) : activeTab === "automation" ? (
          <ChatArea 
            key="automation" 
            sidebarOpen={sidebarOpen} 
            setSidebarOpen={setSidebarOpen}
            title="Automation Expert"
            botIcon="⚡"
            greeting="Chào bạn! Tôi là Automation Expert. Bạn cần thiết kế hệ thống IoT, tự động hóa web hay tối ưu hóa quy trình hôm nay?"
            systemInstruction={AUTOMATION_SYSTEM_PROMPT}
          />
        ) : activeTab === "social" ? (
          <SocialMediaArea key="social" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        ) : activeTab === "music" ? (
          <MusicArea key="music" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        ) : (
          <div className="flex-1 flex items-center justify-center flex-col gap-4 text-center p-[40px]">
            <Bot className="w-16 h-16 text-brand-muted mx-auto opacity-50" />
            <h2 className="text-[20px] font-[600] text-brand-text">Tính năng chuẩn bị ra mắt</h2>
            <p className="text-[14px] text-brand-muted max-w-md">Module "{menuItems.find(i => i.id === activeTab)?.label}" đang được đội ngũ tối ưu hóa. Vui lòng quay lại sau.</p>
          </div>
        )}
      </main>
    </div>
  );
}
