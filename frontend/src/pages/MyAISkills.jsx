import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import ReactMarkdown from "react-markdown";
import FreelancerSidebar from "../components/FreelancerSidebar";

const MyAISkills = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const steps = [
    "Đang kết nối với AI mentor...",
    "Đang trích xuất dữ liệu từ PDF CV của bạn...",
    "Đang đánh giá kỹ năng và điểm mạnh của bạn...",
    "Đang xây dựng lộ trình phát triển cá nhân hóa...",
  ];
  const [analysis, setAnalysis] = useState(null);
  const [profile, setProfile] = useState(null);
  const role = sessionStorage.getItem("user_role");

  // Lấy thông tin profile để hiển thị avatar đồng bộ trên Header
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get("freelancers/me/");
        setProfile(res.data);
      } catch (err) {
        console.error("Không thể lấy thông tin profile", err);
      }
    };
    fetchProfile();
  }, []);

  const handleLogout = () => {
    sessionStorage.clear();
    navigate("/login");
  };

  const handleDeepAnalysis = async () => {
    setLoading(true);
    setLoadingStep(0);

    // Hiệu ứng chạy chữ giả lập
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev < 3 ? prev + 1 : prev));
    }, 2500);

    try {
      const res = await api.post("/ai-analyze-cv/");
      if (res.data.analysis) {
        setAnalysis(res.data.analysis);
      }
    } catch (error) {
      alert(error.response?.data?.error || "Cần upload CV trước!");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4fbf7] font-['Inter']">
      {/* 1. TopNavBar Đồng bộ */}
      <nav className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-xl flex items-center justify-between px-8 h-16 shadow-sm border-b border-outline-variant/20">
        <div className="flex items-center gap-8">
          <span className="text-xl font-black tracking-tight text-teal-700">
            FreelanceAI
          </span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/notifications")}
            className="p-2 text-slate-600 hover:bg-teal-50/50 rounded-full transition-all"
          >
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-primary-container/20 bg-slate-100">
            <img
              alt="User Profile"
              className="w-full h-full object-cover"
              src={
                profile?.avatar ||
                `https://ui-avatars.com/api/?name=${sessionStorage.getItem("username") || "User"}`
              }
            />
          </div>
        </div>
      </nav>

      {/* 2. Sidebar */}
      <FreelancerSidebar
        profile={profile}
        username={sessionStorage.getItem("username")}
        handleLogout={handleLogout}
      />

      {/* 3. Main Content Area: Đẩy sang phải 64 (Sidebar) và xuống 16 (NavBar) */}
      <div className="flex pt-16 md:ml-64 min-h-screen">
        {/* CỘT CHÍNH (Phần phân tích) */}
        <div className="flex-1 p-8 border-r border-slate-200/60">
          <div className="max-w-3xl mx-auto w-full">
            <div className="flex justify-between items-start mb-8">
              <div>
                <h1 className="text-xl font-bold text-slate-800">
                  My AI Skills
                </h1>
                <p className="text-slate-500 text-sm mt-1 font-medium">
                  Đánh giá năng lực & Lộ trình phát triển bằng giải pháp AI
                </p>
              </div>
              <span className="bg-teal-50 text-teal-600 text-[10px] font-bold px-3 py-1 rounded-full border border-teal-100 uppercase tracking-wider">
                AI Analysis Ready
              </span>
            </div>

            {/* Card Hành động - */}
            <div className="bg-white rounded-[2rem] p-16 border border-slate-200/60 shadow-[0_10px_40px_rgba(0,0,0,0.03)] mb-8 text-center relative overflow-hidden group">
              {/* Hiệu ứng mờ ảo phía sau để lấp đầy khoảng trống */}
              <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-teal-50 rounded-full blur-3xl opacity-50"></div>
              <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-orange-50 rounded-full blur-3xl opacity-50"></div>

              <div className="relative z-10">
                {/* Icon được làm nổi bật hơn */}
                <div className="w-24 h-24 bg-gradient-to-br from-teal-50 to-white rounded-[2rem] shadow-inner flex items-center justify-center mx-auto mb-8 border border-teal-100/50 transform group-hover:scale-110 transition-transform duration-500">
                  <span className="material-symbols-outlined text-5xl text-teal-600 font-light">
                    temp_preferences_custom
                  </span>
                </div>

                <h2 className="text-2xl font-black text-slate-800 mb-3 tracking-tighter">
                  AI Career Mentor
                </h2>
                <p className="text-slate-500 text-base max-w-md mx-auto mb-10 leading-relaxed font-medium">
                  Phân tích sâu CV của bạn với AI để khám phá những cơ hội tiềm
                  ẩn và lộ trình sự nghiệp tối ưu nhất.
                </p>

                {/* Nút bấm được làm to và đậm nét hơn để làm trọng tâm */}
                <button
                  onClick={handleDeepAnalysis}
                  disabled={loading}
                  className="bg-[#006b5c] text-white px-12 py-4 rounded-2xl font-bold shadow-xl shadow-teal-900/10 hover:shadow-teal-900/20 hover:-translate-y-1 active:scale-95 transition-all flex items-center gap-3 mx-auto disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-xl">
                    {loading ? "sync" : "magic_button"}
                  </span>
                  <span className="text-lg">
                    {loading ? "Đang đọc CV của bạn..." : "Bắt đầu Phân tích"}
                  </span>
                </button>

                {loading && (
                  <div className="mt-12 w-full flex flex-col items-center justify-center animate-in fade-in zoom-in duration-500">
                    {/* Thanh Progress Bar - Căn giữa bằng max-w và mx-auto */}
                    <div className="w-full max-w-sm h-1.5 bg-slate-100 rounded-full overflow-hidden mb-6 shadow-inner">
                      <div
                        className="h-full bg-[#006b5c] transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(0,107,92,0.4)]"
                        style={{ width: `${(loadingStep + 1) * 25}%` }}
                      ></div>
                    </div>

                    {/* Container cho icon và chữ - Dùng flex-col và items-center để căn giữa tuyệt đối */}
                    <div className="flex flex-col items-center text-center">
                      {/* Thay icon cũ bằng icon đơn giản hơn, xoay mượt hơn */}
                      <span className="material-symbols-outlined text-teal-600 animate-spin text-3xl mb-3">
                        autorenew
                      </span>

                      <div className="space-y-1">
                        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-teal-800 leading-none">
                          {steps[loadingStep]}
                        </p>
                        <p className="text-[10px] text-slate-400 italic font-medium">
                          Hệ thống đang xử lý dữ liệu phức tạp, vui lòng đợi...
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                {/* Thêm một dòng chú thích nhỏ phía dưới nút để làm đầy không gian */}
                {/* Hiển thị kết quả sau khi phân tích */}
                {analysis && (
                  <div className="mt-12 space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-700 mx-auto max-w-4xl">
                    <div className="flex items-center gap-4 mb-6">
                      <div className="h-[1px] flex-1 bg-slate-200"></div>
                      <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em]">
                        Kết quả phân tích chi tiết
                      </h3>
                      <div className="h-[1px] flex-1 bg-slate-200"></div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* BOX ĐIỂM MẠNH */}
                      <div className="bg-white rounded-[2rem] p-8 border border-emerald-100 shadow-sm flex flex-col">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center">
                            <span className="material-symbols-outlined text-emerald-600">
                              verified
                            </span>
                          </div>
                          <h4 className="font-bold text-emerald-900">
                            Điểm mạnh cốt lõi
                          </h4>
                        </div>
                        <div className="prose prose-sm prose-emerald max-w-none text-slate-600 flex-1 whitespace-pre-wrap text-left">
                          <ReactMarkdown>
                            {typeof analysis === 'string' 
                              ? (analysis.split(/điểm yếu|cần cải thiện/i)[0] || "AI đang đánh giá các điểm mạnh của bạn...")
                              : (analysis.strengths?.join("\n\n") || "AI đang đánh giá các điểm mạnh của bạn...")
                            }
                          </ReactMarkdown>
                        </div>
                      </div>

                      {/* BOX ĐIỂM YẾU / CẦN CẢI THIỆN */}
                      <div className="bg-white rounded-[2rem] p-8 border border-orange-100 shadow-sm flex flex-col">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
                            <span className="material-symbols-outlined text-orange-600">
                              trending_up
                            </span>
                          </div>
                          <h4 className="font-bold text-orange-900">
                            Cần cải thiện
                          </h4>
                        </div>
                        <div className="prose prose-sm prose-orange max-w-none text-slate-600 flex-1 whitespace-pre-wrap text-left">
                          <ReactMarkdown>
                            {typeof analysis === 'string'
                              ? (analysis.match(/điểm yếu|cần cải thiện([\s\S]*?)(?=lộ trình|kế hoạch)/i)?.[1] || "AI không tìm thấy điểm yếu cụ thể.")
                              : (analysis.weaknesses?.join("\n\n") || "AI không tìm thấy điểm yếu cụ thể.")
                            }
                          </ReactMarkdown>
                        </div>
                      </div>
                    </div>

                    {/* BOX LỘ TRÌNH PHÁT TRIỂN - Đã sửa lỗi hiển thị */}
                    <div className="bg-[#006b5c] rounded-[2rem] p-10 shadow-xl shadow-teal-900/10 text-white relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                        <span className="material-symbols-outlined text-[120px]">
                          alt_route
                        </span>
                      </div>

                      <div className="relative z-10">
                        {/* PHẦN TIÊU ĐỀ ĐÃ CĂN GIỮA */}
                        <div className="flex flex-col items-center text-center mb-8">
                          {/* Icon Container */}
                          <div className="w-14 h-14 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20 mb-4 shadow-inner">
                            <span className="material-symbols-outlined text-white text-3xl">
                              moving
                            </span>
                          </div>

                          {/* Text Container */}
                          <div className="flex flex-col items-center">
                            <h4 className="font-black text-white text-2xl tracking-tighter uppercase">
                              Chiến lược phát triển 2026
                            </h4>
                            <p className="text-teal-100 text-[10px] mt-2 opacity-80 uppercase tracking-[0.4em] font-black">
                              Action Plan
                            </p>
                          </div>
                        </div>
                        <div
                          className="prose prose-sm prose-invert max-w-none 
                    prose-p:text-teal-50 prose-p:leading-relaxed 
                    prose-li:marker:text-teal-300 prose-strong:text-teal-200
                    border-t border-white/10 pt-6 text-left whitespace-pre-wrap"
                        >
                          <ReactMarkdown>
                            {typeof analysis === 'string'
                              ? (analysis.split(/lộ trình|kế hoạch|chiến lược/i).length > 1 
                                  ? analysis.split(/lộ trình|kế hoạch|chiến lược/i).slice(1).join("\n")
                                  : "AI đang chuẩn bị lộ trình phù hợp cho bạn...")
                              : (analysis.roadmap ? JSON.stringify(analysis.roadmap, null, 2) : "AI đang chuẩn bị lộ trình phù hợp cho bạn...")
                            }
                          </ReactMarkdown>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-center pt-6">
                      <button className="flex items-center gap-2 text-slate-400 hover:text-teal-600 transition-all text-[11px] font-black uppercase tracking-[0.2em] group">
                        <span className="material-symbols-outlined text-sm group-hover:bounce">
                          download
                        </span>
                        Xuất file báo cáo (PDF)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI (Gợi ý câu hỏi - Đồng bộ AI Chat) */}
        <div className="w-80 p-6 hidden lg:block">
          <h3 className="text-sm font-bold text-slate-800 mb-6 flex items-center gap-2">
            Gợi ý cho bạn{" "}
            <span className="material-symbols-outlined text-sm text-teal-600 font-bold">
              flare
            </span>
          </h3>

          <div className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm group cursor-pointer hover:border-teal-300 transition-all">
              <div className="w-8 h-8 bg-teal-50 rounded-lg flex items-center justify-center mb-3">
                <span className="material-symbols-outlined text-teal-600 text-sm">
                  menu_book
                </span>
              </div>
              <h4 className="text-xs font-bold mb-1 group-hover:text-teal-600">
                Cách viết CV chuẩn AI
              </h4>
              <p className="text-[10px] text-slate-500">
                Mẹo giúp AI trích xuất kỹ năng chính xác 99%.
              </p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm">
              <div className="w-8 h-8 bg-orange-50 rounded-lg flex items-center justify-center mb-3">
                <span className="material-symbols-outlined text-orange-600 text-sm">
                  trending_up
                </span>
              </div>
              <h4 className="text-xs font-bold mb-1">Xếp hạng của bạn</h4>
              <p className="text-[10px] text-slate-500">
                Hồ sơ của bạn đang thuộc top 15% Freelancer.
              </p>
            </div>

            <div className="bg-teal-700 p-5 rounded-2xl text-white">
              <p className="text-[10px] font-bold opacity-70 uppercase mb-2">
                AI Insight
              </p>
              <p className="text-xs leading-relaxed font-medium">
                Kỹ năng **React** của bạn đang rất được các Client săn đón tuần
                này.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyAISkills;
