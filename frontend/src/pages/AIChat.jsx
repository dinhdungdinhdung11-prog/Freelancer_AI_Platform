import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import api from '../api';
import ClientSidebar from '../components/ClientSidebar';
import FreelancerSidebar from '../components/FreelancerSidebar';
import FreelancerTopNav from '../components/FreelancerTopNav';

function AIChat() {
    const navigate = useNavigate();
    const userId = sessionStorage.getItem('user_id');
    const messagesEndRef = useRef(null);

    const [company, setCompany] = useState(null);
    const [profile, setProfile] = useState(null);
    const [role, setRole] = useState(sessionStorage.getItem('user_role') || 'client');
    const [loading, setLoading] = useState(true);

    // STATE QUẢN LÝ CHAT
    const [inputValue, setInputValue] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [messages, setMessages] = useState([]);
    const [chatHistoryList, setChatHistoryList] = useState([]);
    const [selectedHistoryId, setSelectedHistoryId] = useState(null);

    const welcomeMessage = {
        id: 'welcome',
        sender: 'ai',
        text: 'Xin chào! Tôi là AI Assistant của FreelanceAI. Tôi có thể giúp bạn tối ưu JD, phân tích thị trường lương, hoặc đánh giá ứng viên. Bạn muốn bắt đầu từ đâu?'
    };

    // Cuộn xuống cuối mỗi khi có tin nhắn mới
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    // XỬ LÝ ĐĂNG XUẤT
    const handleLogout = (e) => {
        if (e) e.preventDefault();
        if (window.confirm("Bạn có chắc chắn muốn đăng xuất không?")) {
            sessionStorage.clear();
            navigate('/');
        }
    };

    // LẤY THÔNG TIN USER (Company cho Client, Profile cho Freelancer)
    useEffect(() => {
        const fetchUserData = async () => {
            try {
                if (role === 'client') {
                    const response = await api.get('companies/');
                    const allCompanies = response.data.results || response.data;
                    const currentCompany = allCompanies.find(c => String(c.user) === String(userId));
                    if (currentCompany) setCompany(currentCompany);
                } else {
                    const response = await api.get('freelancers/');
                    const allProfiles = response.data.results || response.data;
                    const myProfile = allProfiles.find(p => String(p.user) === String(userId));
                    if (myProfile) setProfile(myProfile);
                }
            } catch (error) {
                console.error("Lỗi khi tải dữ liệu:", error);
            } finally {
                setLoading(false);
            }
        };

        if (userId) fetchUserData();
        else setLoading(false);
    }, [userId, role]);

    // HÀM TẢI DANH SÁCH LỊCH SỬ ĐỂ HIỂN THỊ Ở SIDEBAR
    const fetchChatHistoryList = async () => {
        try {
            const response = await api.get('chat-history/');
            const historyData = response.data.results || response.data;
            setChatHistoryList(historyData);
        } catch (error) {
            console.error("Lỗi khi tải danh sách lịch sử:", error);
        }
    };

    useEffect(() => {
        if (userId) fetchChatHistoryList();
    }, [userId]);

    // HÀM CHỌN MỘT TIN NHẮN CŨ ĐỂ XEM
    const handleSelectHistory = (historyItem) => {
        setSelectedHistoryId(historyItem.id);
        const userMsgId = `msg-user-${historyItem.id}`;
        setMessages([
            welcomeMessage,
            { id: userMsgId, sender: 'user', text: historyItem.user_message },
            { id: `msg-ai-${historyItem.id}`, sender: 'ai', text: historyItem.ai_response }
        ]);

        // Đợi React render xong rồi mới cuộn đến tin nhắn
        setTimeout(() => {
            const element = document.getElementById(userMsgId);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    };

    // HÀM BẮT ĐẦU CHAT MỚI
    const handleNewChat = () => {
        setSelectedHistoryId(null);
        setMessages([welcomeMessage]);
    };

    // Khởi tạo tin nhắn chào mừng
    useEffect(() => {
        if (messages.length === 0) setMessages([welcomeMessage]);
    }, []);

    // HÀM GỬI TIN NHẮN
    const handleSendMessage = async (textToSend) => {
        const text = textToSend || inputValue;
        if (!text.trim()) return;

        const newUserMessage = { id: Date.now(), sender: 'user', text: text };
        setMessages(prev => [...prev, newUserMessage]);
        setInputValue("");
        setIsTyping(true);

        try {
            const response = await api.post('ai-chat/', { user_message: text });
            const newAiMessage = {
                id: Date.now() + 1,
                sender: 'ai',
                text: response.data.ai_response
            };
            setMessages(prev => [...prev, newAiMessage]);
            fetchChatHistoryList(); // Cập nhật lại danh sách bên trái
        } catch (error) {
            console.error("Lỗi gửi tin nhắn:", error);
            const errorMessage = { id: Date.now() + 1, sender: 'ai', text: 'Xin lỗi, hệ thống AI đang quá tải. Vui lòng thử lại sau.' };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsTyping(false);
        }
    };

    // HÀM PHÂN TÍCH CV (DÀNH RIÊNG CHO FREELANCER)
    const handleAnalyzeCV = async () => {
        if (role !== 'freelancer') {
            alert("Chức năng này dành cho Freelancer.");
            return;
        }

        const newUserMessage = { id: Date.now(), sender: 'user', text: "Hãy phân tích CV của tôi và cho tôi lời khuyên." };
        setMessages(prev => [...prev, newUserMessage]);
        setIsTyping(true);

        try {
            const response = await api.post('ai-analyze-cv/');
            let analysisText = "";

            if (typeof response.data.analysis === 'object') {
                const data = response.data.analysis;
                analysisText = `### Phân tích hồ sơ & Lộ trình đề xuất\n\n`;
                analysisText += `**🌟 Tóm tắt:** ${data.summary}\n\n`;
                analysisText += `**💪 Điểm mạnh:**\n${data.strengths.map(s => `- ${s}`).join('\n')}\n\n`;
                analysisText += `**🎯 Cần cải thiện:**\n${data.weaknesses.map(w => `- ${w}`).join('\n')}\n\n`;
                analysisText += `**🚀 Lộ trình đề xuất:**\n`;
                data.roadmap.forEach(m => {
                    analysisText += `\n**${m.milestone}**\n`;
                    m.tasks.forEach(t => {
                        analysisText += `- ${t.task} (${t.priority})\n`;
                    });
                });
            } else {
                analysisText = response.data.analysis;
            }

            const newAiMessage = {
                id: Date.now() + 1,
                sender: 'ai',
                text: analysisText
            };
            setMessages(prev => [...prev, newAiMessage]);
        } catch (error) {
            console.error("Lỗi phân tích CV:", error);
            const msg = error.response?.data?.error || "Có lỗi xảy ra khi đọc CV của bạn.";
            const errorMessage = { id: Date.now() + 1, sender: 'ai', text: msg };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsTyping(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    if (loading) return <div className="flex justify-center items-center min-h-screen text-primary font-bold">Đang tải giao diện AI...</div>;

    return (
        <div className="bg-surface font-body text-on-surface antialiased min-h-screen overflow-hidden">
            {/* TopNavBar Đồng bộ */}
            <FreelancerTopNav
                profile={role === 'client' ? { avatar: company?.logo } : profile}
                username={sessionStorage.getItem('username')}
                notifications={[]}
            />

            {/* Sidebar Đồng bộ */}
            {role === 'client' ? (
                <ClientSidebar companyName={company?.company_name} handleLogout={handleLogout} />
            ) : (
                <FreelancerSidebar profile={profile} username={sessionStorage.getItem('username')} handleLogout={handleLogout} />
            )}

            {/* INNER SIDEBAR: CHAT HISTORY (ChatGPT Style) */}
            <aside className="hidden md:flex flex-col fixed left-64 top-16 w-72 h-[calc(100vh-64px)] bg-white border-r border-slate-200 z-30">
                <div className="p-4">
                    <button
                        onClick={handleNewChat}
                        className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold transition-all shadow-md shadow-teal-600/20 mb-4"
                    >
                        <span className="material-symbols-outlined text-sm">add</span>
                        Chat mới
                    </button>

                    <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 px-2">Lịch sử gần đây</h3>

                    <div className="space-y-1 overflow-y-auto max-h-[calc(100vh-200px)] custom-scrollbar pr-1">
                        {chatHistoryList.length === 0 ? (
                            <div className="px-4 py-8 text-center border-2 border-dashed border-slate-100 rounded-2xl">
                                <span className="material-symbols-outlined text-slate-300 text-3xl mb-2">history</span>
                                <p className="text-xs text-slate-400">Chưa có lịch sử chat</p>
                            </div>
                        ) : (
                            chatHistoryList.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => handleSelectHistory(item)}
                                    className={`w-full text-left p-3 rounded-xl transition-all group flex items-start gap-3 ${selectedHistoryId === item.id
                                            ? 'bg-teal-50 text-teal-700 border border-teal-100'
                                            : 'hover:bg-slate-50 text-slate-600'
                                        }`}
                                >
                                    <span className="material-symbols-outlined text-sm mt-0.5 opacity-50 group-hover:opacity-100">chat_bubble</span>
                                    <span className="text-xs font-semibold line-clamp-2 leading-relaxed">
                                        {item.user_message}
                                    </span>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            <main className="md:ml-[544px] lg:mr-80 pt-16 h-screen flex flex-col relative transition-all">

                {/* Header Info */}
                <div className="px-8 py-4 flex items-center justify-between bg-surface/90 backdrop-blur-sm sticky top-0 z-10 border-b border-outline-variant/10">
                    <div>
                        <h1 className="text-xl font-bold text-on-surface">Chat với AI Assistant</h1>
                        <p className="text-sm text-on-surface-variant/70">Phân tích tin tuyển dụng & Đánh giá hồ sơ</p>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-primary-container/10 rounded-full">
                        <div className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></div>
                        <span className="text-xs font-semibold text-on-primary-container">AI Online</span>
                    </div>
                </div>

                {/* Chat History Area */}
                <div className="flex-1 overflow-y-auto px-8 pb-32 pt-6 space-y-8 scroll-smooth custom-scrollbar">
                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            id={msg.id}
                            className={`flex items-start gap-4 max-w-3xl animate-in fade-in slide-in-from-bottom-2 duration-300 ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
                        >
                            {/* Avatar */}
                            {msg.sender === 'ai' ? (
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-container flex items-center justify-center shrink-0 shadow-sm">
                                    <span className="material-symbols-outlined text-white text-lg">smart_toy</span>
                                </div>
                            ) : (
                                <img
                                    alt="Me"
                                    className="w-10 h-10 rounded-full border-2 border-primary-container/30 shrink-0 object-cover"
                                    src={(role === 'client' ? company?.logo : profile?.avatar) || `https://ui-avatars.com/api/?name=${sessionStorage.getItem('username') || 'User'}`}
                                />
                            )}

                            {/* Message Bubble */}
                            <div className={`p-4 leading-relaxed ${msg.sender === 'user'
                                ? 'bg-primary text-white rounded-3xl rounded-tr-none shadow-md font-medium'
                                : 'bg-white text-slate-800 rounded-2xl rounded-tl-none shadow-sm border border-outline-variant/20 prose prose-slate prose-sm max-w-none'
                                }`}
                            >
                                {msg.sender === 'ai' ? (
                                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                                ) : (
                                    <div className="whitespace-pre-wrap">{msg.text}</div>
                                )}
                            </div>
                        </div>
                    ))}

                    {/* Typing Indicator */}
                    {isTyping && (
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-container flex items-center justify-center shrink-0 shadow-sm">
                                <span className="material-symbols-outlined text-white text-lg">smart_toy</span>
                            </div>
                            <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-outline-variant/20 flex gap-1 items-center h-12">
                                <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce"></div>
                                <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                <div className="w-2 h-2 bg-primary/80 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Section */}
                <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-surface via-surface to-transparent">
                    <div className="max-w-4xl mx-auto flex items-end gap-3 bg-white p-2 pl-4 rounded-3xl shadow-xl shadow-teal-900/5 border border-outline-variant/20 focus-within:border-primary/50 transition-colors">
                        <button className="p-3 hover:bg-slate-50 rounded-full transition-colors text-slate-400 hover:text-primary">
                            <span className="material-symbols-outlined">attach_file</span>
                        </button>
                        <textarea
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="flex-1 bg-transparent border-none focus:ring-0 py-4 text-on-surface resize-none max-h-32 min-h-[56px] text-sm"
                            placeholder="Nhập yêu cầu phân tích, tạo JD, hoặc hỏi AI..."
                            rows="1"
                        ></textarea>
                        <button
                            onClick={() => handleSendMessage()}
                            disabled={!inputValue.trim()}
                            className={`p-4 rounded-full transition-all shadow-md flex items-center justify-center ${inputValue.trim() ? 'bg-primary text-white hover:bg-teal-800 active:scale-95' : 'bg-slate-100 text-slate-400'}`}
                        >
                            <span className="material-symbols-outlined text-lg">send</span>
                        </button>
                    </div>
                </div>
            </main>

            {/* Right Sidebar: AI Insights & Suggestions */}
            <aside className="hidden lg:block w-80 h-screen fixed right-0 top-0 pt-24 pb-8 px-6 bg-slate-50/50 border-l border-outline-variant/20 overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="font-bold text-slate-800">Gợi ý câu hỏi</h3>
                    <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                    <div onClick={() => handleSendMessage("Giúp tôi viết một JD hoàn chỉnh cho vị trí Senior Django Developer.")} className="group p-4 bg-white rounded-2xl border border-slate-200 hover:border-primary/40 transition-all cursor-pointer shadow-sm hover:shadow-md">
                        <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center mb-2 group-hover:bg-primary transition-colors">
                            <span className="material-symbols-outlined text-primary text-sm group-hover:text-white">edit_document</span>
                        </div>
                        <h4 className="font-bold text-sm mb-1 text-slate-800">Viết JD tuyển dụng</h4>
                        <p className="text-xs text-slate-500">Tạo mô tả công việc chuyên nghiệp chỉ trong vài giây.</p>
                    </div>

                    <div onClick={() => handleSendMessage("Phân tích mức lương trung bình cho vị trí React Developer tại Việt Nam hiện tại.")} className="group p-4 bg-white rounded-2xl border border-slate-200 hover:border-primary/40 transition-all cursor-pointer shadow-sm hover:shadow-md">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center mb-2 group-hover:bg-indigo-500 transition-colors">
                            <span className="material-symbols-outlined text-indigo-600 text-sm group-hover:text-white">payments</span>
                        </div>
                        <h4 className="font-bold text-sm mb-1 text-slate-800">Phân tích mức lương</h4>
                        <p className="text-xs text-slate-500">Xem báo cáo thị trường để tối ưu ngân sách dự án.</p>
                    </div>

                    {role === 'freelancer' ? (
                        <div onClick={handleAnalyzeCV} className="group p-4 bg-primary/5 rounded-2xl border border-primary/20 hover:bg-primary hover:text-white transition-all cursor-pointer shadow-sm hover:shadow-md">
                            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center mb-2 group-hover:bg-white transition-colors">
                                <span className="material-symbols-outlined text-white text-sm group-hover:text-primary">psychology</span>
                            </div>
                            <h4 className="font-bold text-sm mb-1">Phân tích CV của tôi</h4>
                            <p className="text-xs opacity-70">AI sẽ đọc CV của bạn và đưa ra điểm mạnh, điểm yếu & lộ trình.</p>
                        </div>
                    ) : (
                        <div onClick={() => handleSendMessage("Tóm tắt và đánh giá năng lực của ứng viên Le Ha My dựa trên CV.")} className="group p-4 bg-white rounded-2xl border border-slate-200 hover:border-primary/40 transition-all cursor-pointer shadow-sm hover:shadow-md">
                            <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center mb-2 group-hover:bg-orange-500 transition-colors">
                                <span className="material-symbols-outlined text-orange-600 text-sm group-hover:text-white">quick_reference_all</span>
                            </div>
                            <h4 className="font-bold text-sm mb-1 text-slate-800">Phân tích ứng viên</h4>
                            <p className="text-xs text-slate-500">Đọc CV và rút ra điểm mạnh/yếu của Freelancer.</p>
                        </div>
                    )}
                </div>

                <div className="mt-8">
                    <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-3xl border border-slate-700 text-white shadow-lg">
                        <h4 className="font-bold text-sm mb-2 text-teal-400">AI Power Insight</h4>
                        <p className="text-xs text-slate-300 leading-relaxed mb-4">Mức độ tương tác của tin tuyển dụng của bạn đang cao hơn 45% so với tuần trước.</p>
                        <button className="text-xs font-bold text-teal-400 flex items-center gap-1 hover:gap-2 transition-all">
                            Xem báo cáo chi tiết <span className="material-symbols-outlined text-xs">arrow_forward</span>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Thêm chút CSS cho thanh cuộn (Scrollbar) */}
            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

                /* Markdown Basic Styling */
                .prose h1 { font-size: 1.25rem; font-weight: 800; margin-bottom: 0.5rem; color: #0f172a; }
                .prose h2 { font-size: 1.1rem; font-weight: 700; margin-top: 1rem; margin-bottom: 0.5rem; color: #1e293b; }
                .prose h3 { font-size: 1rem; font-weight: 700; margin-top: 0.75rem; margin-bottom: 0.25rem; }
                .prose p { margin-bottom: 0.75rem; line-height: 1.6; }
                .prose ul { list-style-type: disc; margin-left: 1.25rem; margin-bottom: 0.75rem; }
                .prose li { margin-bottom: 0.25rem; }
                .prose strong { font-weight: 700; color: #0f172a; }
            `}</style>
        </div>
    );
}

export default AIChat;