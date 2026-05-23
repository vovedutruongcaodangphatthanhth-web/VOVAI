import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { Sparkles, PenTool, Image as ImageIcon, Share2, Code, Zap, ArrowRight, Bot } from "lucide-react";
import { cn } from "../lib/utils";

const features = [
  {
    icon: ImageIcon,
    title: "Tạo hình ảnh AI",
    description: "Chuyển ý tưởng thành hình ảnh nghệ thuật độc đáo chỉ trong vài giây."
  },
  {
    icon: PenTool,
    title: "Viết blog & Content",
    description: "Tạo bài viết chuẩn SEO, kịch bản, và nội dung thu hút dễ dàng."
  },
  {
    icon: Share2,
    title: "Quản lý MXH",
    description: "Tự động hóa caption và lịch đăng bài lên tất cả nền tảng."
  },
  {
    icon: Code,
    title: "Tạo phần mềm",
    description: "Hỗ trợ viết mã, fix bug và thiết kế cấu trúc dự án phần mềm."
  },
  {
    icon: Zap,
    title: "Tự động hóa",
    description: "Tạo workflow tự động kết nối các ứng dụng yêu thích của bạn."
  },
  {
    icon: Sparkles,
    title: "Trợ lý Chat",
    description: "Trò chuyện, hỏi đáp thông minh và giao việc trực tiếp bằng giọng nói."
  }
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-brand-bg font-sans selection:bg-brand-accent-purple/30">
      {/* Background gradients */}
      <div 
        className="fixed inset-0 z-0 overflow-hidden pointer-events-none"
        style={{ background: 'radial-gradient(circle at 80% 20%, rgba(124, 58, 237, 0.05) 0%, transparent 40%)' }}
      >
      </div>

      <nav className="relative z-10 flex items-center justify-between px-6 py-4 md:px-12 border-b border-brand-border backdrop-blur-md bg-brand-bg/90">
        <div className="flex items-center gap-2">
          <Bot className="w-8 h-8 text-brand-accent-purple" />
          <span className="text-[20px] font-[800] tracking-[-0.5px] text-brand-text uppercase">VOV <span className="text-gradient">AI</span></span>
        </div>
        <Link 
          to="/dashboard"
          className="px-5 py-2 text-[14px] font-[600] text-brand-text transition-all bg-white/5 border border-brand-border rounded-[8px] hover:bg-white/10"
        >
          Trải nghiệm ngay
        </Link>
      </nav>

      <main className="relative z-10 flex flex-col items-center px-6 pt-24 pb-20 text-center md:pt-32 md:px-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex flex-col items-center"
        >
          <div className="inline-flex items-center gap-2 px-[8px] py-[4px] mb-[12px] text-[10px] uppercase tracking-[1px] font-[600] text-[#818cf8] rounded-[4px] bg-[rgba(79,70,229,0.2)]">
            Powered by Gemini AI
          </div>

          <h1 className="max-w-4xl mb-[8px] text-[48px] font-[900] leading-[1.1] tracking-[-1.5px] text-brand-text">
            Trợ lý làm việc <span className="text-gradient">thật sự</span><br/> thời đại số
          </h1>
          
          <p className="max-w-[500px] text-[16px] text-brand-muted mb-[32px] leading-relaxed">
            Nền tảng AI Agent thay bạn suy nghĩ, sáng tạo và thực thi. Từ viết nội dung, code phần mềm cho đến kết nối tự động hoá mọi công việc.
          </p>

          <Link to="/dashboard" className="inline-block">
            <motion.div 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-[24px] py-[10px] text-[14px] font-[600] text-white transition-all rounded-[8px] bg-grad shadow-lg shadow-brand-accent-purple/20"
            >
              Dùng thử ngay
              <ArrowRight className="w-4 h-4" />
            </motion.div>
          </Link>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="grid w-full max-w-6xl grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[20px] mt-32"
        >
          {features.map((feature, i) => (
            <div 
              key={i}
              className="relative group rounded-[16px] overflow-hidden"
            >
              <div className="relative h-full p-[20px] transition-all bg-[rgba(255,255,255,0.03)] border border-brand-border rounded-[16px] group-hover:bg-[rgba(255,255,255,0.05)] group-hover:border-brand-accent-purple text-left">
                <div className="flex items-center justify-center w-[40px] h-[40px] mb-[16px] rounded-[10px] bg-[rgba(124,58,237,0.1)] text-brand-accent-purple font-bold">
                  <feature.icon className="w-5 h-5" />
                </div>
                <h3 className="mb-[8px] text-[16px] font-[600] text-brand-text">{feature.title}</h3>
                <p className="text-[13px] text-brand-muted leading-[1.5]">{feature.description}</p>
              </div>
            </div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}
