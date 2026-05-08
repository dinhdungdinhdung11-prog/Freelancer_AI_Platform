import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import api from '../api';
import ClientSidebar from '../components/ClientSidebar';
import FreelancerSidebar from '../components/FreelancerSidebar';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';

function AIChat() {
    const navigate = useNavigate();
    const userId = sessionStorage.getItem('user_id');
    const messagesEndRef = useRef(null);

    const [company, setCompany] = useState(null);
    const [profile, setProfile] = useState(null);
    const [role, setRole] = useState(sessionStorage.getItem('user_role') || 'client');
    const [loading, setLoading] = useState(true);

    // STATE QUẢN LÝ CHAT
    const { t } = useTranslation();
    const [inputValue, setInputValue] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [messages, setMessages] = useState([
        {
            id: 1,
            sender: 'ai',
            text: t('aiChat.welcome')
        }
    ]);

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
        if (window.confirm(t('aiChat.logoutConfirm'))) {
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

    // HÀM TẢI LỊCH SỬ CHAT TỪ DJANGO
    useEffect(() => {
        const fetchChatHistory = async () => {
            try {
                // Gọi API lấy lịch sử chat
                const response = await api.get('chat-history/');
                const historyData = response.data.results || response.data;

                // Mặc định Backend đang xếp tin mới nhất lên đầu (-timestamp)
                // Đảo ngược mảng lại để tin cũ ở trên, tin mới ở dưới cùng
                const sortedHistory = historyData.reverse();

                // Biến đổi dữ liệu Backend thành định dạng mảng messages của React
                const formattedMessages = [];
                sortedHistory.forEach(item => {
                    formattedMessages.push({
                        id: `user-${item.id}`,
                        sender: 'user',
                        text: item.user_message
                    });
                    formattedMessages.push({
                        id: `ai-${item.id}`,
                        sender: 'ai',
                        text: item.ai_response
                    });
                });

                // Nếu có lịch sử, chèn nó vào ngay sau câu chào mặc định của AI
                if (formattedMessages.length > 0) {
                    setMessages(prev => [
                        prev[0], // Giữ lại câu "Xin chào! Tôi là AI..." ở trên cùng
                        ...formattedMessages
                    ]);
                }
            } catch (error) {
                console.error("Lỗi khi tải lịch sử chat:", error);
            }
        };

        if (userId) fetchChatHistory();
    }, [userId]);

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
        } catch (error) {
            console.error("Lỗi gửi tin nhắn:", error);
            const errorMessage = { id: Date.now() + 1, sender: 'ai', text: t('aiChat.overload') };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsTyping(false);
        }
    };

    // HÀM PHÂN TÍCH CV (DÀNH RIÊNG CHO FREELANCER)
    const handleAnalyzeCV = async () => {
        if (role !== 'freelancer') {
            alert(t('aiChat.freelancerOnly'));
            return;
        }

        const newUserMessage = { id: Date.now(), sender: 'user', text: t('aiChat.analyzeCVPrompt') };
        setMessages(prev => [...prev, newUserMessage]);
        setIsTyping(true);

        try {
            const response = await api.post('ai-analyze-cv/');
            let analysisText = "";
            
            if (typeof response.data.analysis === 'object') {
                const data = response.data.analysis;
                analysisText = `### ${t('aiChat.cvAnalysisTitle')}\n\n`;
                analysisText += `**🌟 ${t('aiChat.summary')}:** ${data.summary}\n\n`;
                analysisText += `**💪 ${t('aiChat.strengths')}:**\n${data.strengths.map(s => `- ${s}`).join('\n')}\n\n`;
                analysisText += `**🎯 ${t('aiChat.weaknesses')}:**\n${data.weaknesses.map(w => `- ${w}`).join('\n')}\n\n`;
                analysisText += `**🚀 ${t('aiChat.proposedRoadmap')}:**\n`;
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
            const msg = error.response?.data?.error || t('aiChat.cvReadError');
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

    if (loading) return <div className="flex justify-center items-center min-h-screen text-primary font-bold">{t('aiChat.loading')}</div>;

    return (
        <div className="bg-surface font-body text-on-surface antialiased min-h-screen overflow-hidden">
            {/* TopNavBar Đồng bộ */}
            <nav className="fixed top-0 w-full z-50 glass-nav flex justify-between items-center px-6 py-3 shadow-xl shadow-teal-950/5">
                <div className="flex items-center gap-4">
                    <span className="text-xl font-bold tracking-tighter text-teal-700">FreelanceAI</span>
                </div>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => navigate('/notifications')}
                        className="p-2 text-slate-500 hover:bg-teal-50/50 rounded-full transition-colors active:scale-95 duration-200 relative"
                    >
                        <span className="material-symbols-outlined">notifications</span>
                    </button>
                    <button className="p-2 text-slate-500 hover:bg-teal-50/50 rounded-full transition-colors active:scale-95 duration-200">
                        <span className="material-symbols-outlined">dark_mode</span>
                    </button>
                    <div className="h-8 w-[1px] bg-outline-variant/30 mx-2"></div>
                    <span className="text-sm font-medium tracking-tight text-teal-600">
                        {sessionStorage.getItem('username') || 'User'}
                    </span>
                    <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-primary-container/20 bg-slate-100">
                        <img 
                            alt="User Profile" 
                            className="w-full h-full object-cover" 
                            src={(role === 'client' ? company?.logo : profile?.avatar) || `https://ui-avatars.com/api/?name=${sessionStorage.getItem('username') || 'User'}`} 
                        />
                    </div>
                </div>
            </nav>

            {/* Sidebar Đồng bộ */}
            {role === 'client' ? (
                <ClientSidebar companyName={company?.company_name} handleLogout={handleLogout} />
            ) : (
                <FreelancerSidebar profile={profile} username={sessionStorage.getItem('username')} handleLogout={handleLogout} />
            )}

            {/* MAIN CONTENT AREA */}
            <main className="md:ml-64 lg:mr-80 pt-16 h-screen flex flex-col relative">

                {/* Header Info */}
                <div className="px-8 py-4 flex items-center justify-between bg-surface/90 backdrop-blur-sm sticky top-0 z-10 border-b border-outline-variant/10">
                    <div>
                        <h1 className="text-xl font-bold text-on-surface">{t('aiChat.title')}</h1>
                        <p className="text-sm text-on-surface-variant/70">{t('aiChat.subtitle')}</p>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-primary-container/10 rounded-full">
                        <div className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></div>
                        <span className="text-xs font-semibold text-on-primary-container">AI Online</span>
                    </div>
                </div>

                {/* Chat History Area */}
                <div className="flex-1 overflow-y-auto px-8 pb-32 pt-6 space-y-8 scroll-smooth custom-scrollbar">
                    {messages.map((msg) => (
                        <div key={msg.id} className={`flex items-start gap-4 max-w-3xl ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}>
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
                            placeholder={t('aiChat.placeholder')}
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
                    <h3 className="font-bold text-slate-800">{t('aiChat.suggestions')}</h3>
                    <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                    <div onClick={() => handleSendMessage(t('aiChat.writeJDPrompt'))} className="group p-4 bg-white rounded-2xl border border-slate-200 hover:border-primary/40 transition-all cursor-pointer shadow-sm hover:shadow-md">
                        <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center mb-2 group-hover:bg-primary transition-colors">
                            <span className="material-symbols-outlined text-primary text-sm group-hover:text-white">edit_document</span>
                        </div>
                        <h4 className="font-bold text-sm mb-1 text-slate-800">{t('aiChat.writeJD')}</h4>
                        <p className="text-xs text-slate-500">{t('aiChat.writeJDDesc')}</p>
                    </div>

                    <div onClick={() => handleSendMessage(t('aiChat.salaryPrompt'))} className="group p-4 bg-white rounded-2xl border border-slate-200 hover:border-primary/40 transition-all cursor-pointer shadow-sm hover:shadow-md">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center mb-2 group-hover:bg-indigo-500 transition-colors">
                            <span className="material-symbols-outlined text-indigo-600 text-sm group-hover:text-white">payments</span>
                        </div>
                        <h4 className="font-bold text-sm mb-1 text-slate-800">{t('aiChat.salaryAnalysis')}</h4>
                        <p className="text-xs text-slate-500">{t('aiChat.salaryAnalysisDesc')}</p>
                    </div>

                    {role === 'freelancer' ? (
                        <div onClick={handleAnalyzeCV} className="group p-4 bg-primary/5 rounded-2xl border border-primary/20 hover:bg-primary hover:text-white transition-all cursor-pointer shadow-sm hover:shadow-md">
                            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center mb-2 group-hover:bg-white transition-colors">
                                <span className="material-symbols-outlined text-white text-sm group-hover:text-primary">psychology</span>
                            </div>
                            <h4 className="font-bold text-sm mb-1">{t('aiChat.analyzeCV')}</h4>
                            <p className="text-xs opacity-70">{t('aiChat.analyzeCVDesc')}</p>
                        </div>
                    ) : (
                        <div onClick={() => handleSendMessage(t('aiChat.analyzeCandidatePrompt'))} className="group p-4 bg-white rounded-2xl border border-slate-200 hover:border-primary/40 transition-all cursor-pointer shadow-sm hover:shadow-md">
                            <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center mb-2 group-hover:bg-orange-500 transition-colors">
                                <span className="material-symbols-outlined text-orange-600 text-sm group-hover:text-white">quick_reference_all</span>
                            </div>
                            <h4 className="font-bold text-sm mb-1 text-slate-800">{t('aiChat.analyzeCandidate')}</h4>
                            <p className="text-xs text-slate-500">{t('aiChat.analyzeCandidateDesc')}</p>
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
            <style>{`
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