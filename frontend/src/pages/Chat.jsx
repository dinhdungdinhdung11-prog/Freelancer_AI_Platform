import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api';
import FreelancerSidebar from '../components/FreelancerSidebar';
import FreelancerTopNav from '../components/FreelancerTopNav';
import ClientSidebar from '../components/ClientSidebar';
import ClientTopNav from '../components/ClientTopNav';

const ChatPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const userId = sessionStorage.getItem('user_id');
    const userRole = sessionStorage.getItem('user_role'); // Đã sửa thành user_role
    const scrollRef = useRef();

    const [conversations, setConversations] = useState([]);
    const [messages, setMessages] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [newMessage, setNewMessage] = useState('');
    const [loadingConversations, setLoadingConversations] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [profile, setProfile] = useState(null);
    const [company, setCompany] = useState(null); // Profile cho Client
    const [selectedFile, setSelectedFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef();

    const handleLogout = (e) => {
        if (e) e.preventDefault();
        if (window.confirm(t('common.logoutConfirm') || "Bạn có chắc chắn muốn đăng xuất không?")) {
            sessionStorage.clear();
            localStorage.clear();
            navigate('/');
        }
    };

    const fetchProfile = async () => {
        try {
            if (userRole === 'client') {
                const res = await api.get('companies/');
                const allCompanies = res.data.results || res.data;
                const myCompany = allCompanies.find(c => String(c.user) === String(userId));
                setCompany(myCompany);
            } else {
                const res = await api.get('freelancers/');
                const allProfiles = res.data.results || res.data;
                const myProfile = allProfiles.find(p => String(p.user) === String(userId));
                setProfile(myProfile);
            }
        } catch (err) {
            console.error('Failed to fetch profile', err);
        }
    };

    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const targetUserId = queryParams.get('user_id');
        if (targetUserId && !selectedUser) {
            fetchOtherUser(targetUserId);
        }
    }, [location]);

    const fetchOtherUser = async (id) => {
        try {
            const response = await api.get(`messages/conversations/`);
            const convos = response.data;
            const existing = convos.find(c => String(c.other_user_id) === String(id));
            if (existing) {
                setSelectedUser({
                    id: existing.other_user_id,
                    name: existing.other_user_name,
                    avatar: existing.other_user_avatar
                });
            } else {
                setSelectedUser({ id: id, name: t('chat.newUser') || 'Người dùng mới' });
            }
        } catch (error) {
            console.error("Error fetching user info:", error);
        }
    };

    useEffect(() => {
        fetchConversations();
        if (userId) fetchProfile();
        const interval = setInterval(fetchConversations, 10000);
        return () => clearInterval(interval);
    }, [userId]);

    useEffect(() => {
        if (selectedUser) {
            fetchMessages(selectedUser.id);
            markAsRead(selectedUser.id);
            const interval = setInterval(() => fetchMessages(selectedUser.id), 3000);
            return () => clearInterval(interval);
        }
    }, [selectedUser]);

    const prevUserIdRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
            // Check if user is near the bottom
            const isNearBottom = scrollHeight - scrollTop - clientHeight < 150;
            // Check if this is a new conversation loading
            const isNewUser = prevUserIdRef.current !== selectedUser?.id;
            
            if (isNearBottom || isNewUser) {
                scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
                if (messages.length > 0) {
                    prevUserIdRef.current = selectedUser?.id;
                }
            }
        }
    }, [messages, selectedUser]);

    const fetchConversations = async () => {
        try {
            const response = await api.get('messages/conversations/');
            setConversations(response.data);
            setLoadingConversations(false);
        } catch (error) {
            console.error("Error fetching conversations:", error);
        }
    };

    const fetchMessages = async (otherId) => {
        try {
            const response = await api.get(`messages/?other_user_id=${otherId}`);
            setMessages(response.data.results || response.data);
        } catch (error) {
            console.error("Error fetching messages:", error);
        }
    };

    const markAsRead = async (otherId) => {
        try {
            await api.post('messages/mark_as_read/', { other_user_id: otherId });
            fetchConversations();
        } catch (error) {
            console.error("Error marking messages as read:", error);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
        }
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if ((!newMessage.trim() && !selectedFile) || !selectedUser) return;

        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append('receiver', selectedUser.id);
            if (newMessage.trim()) formData.append('content', newMessage);
            if (selectedFile) {
                if (selectedFile.type.startsWith('image/')) {
                    formData.append('image', selectedFile);
                } else {
                    formData.append('file', selectedFile);
                }
            }

            const response = await api.post('messages/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            setMessages([...messages, response.data]);
            setNewMessage('');
            setSelectedFile(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            fetchConversations();
            
            // Cuộn xuống cuối ngay khi vừa gửi tin nhắn
            setTimeout(() => {
                if (scrollRef.current) {
                    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
                }
            }, 50);
        } catch (error) {
            console.error("Error sending message:", error);
        } finally {
            setIsUploading(false);
        }
    };

    const formatTime = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="bg-[#f8fafc] min-h-screen font-['Inter'] antialiased flex">
            {userRole === 'client' ? (
                <ClientSidebar companyName={company?.company_name} handleLogout={handleLogout} />
            ) : (
                <FreelancerSidebar profile={profile} username={sessionStorage.getItem('username')} handleLogout={handleLogout} />
            )}
            
            <div className="flex-1 flex flex-col min-h-screen md:pl-64">
                {userRole === 'client' ? (
                    <ClientTopNav company={company} username={sessionStorage.getItem('username')} notifications={[]} />
                ) : (
                    <FreelancerTopNav profile={profile} username={sessionStorage.getItem('username')} notifications={[]} />
                )}

                <div className="flex-1 p-4 md:p-8 flex flex-col items-center justify-center overflow-hidden">
                    <div className="w-full max-w-[1400px] flex h-[calc(100vh-180px)] bg-white rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-slate-200 overflow-hidden">
                        
                        <aside className="w-80 border-r border-slate-100 flex flex-col">
                            <div className="p-4 border-b border-slate-50">
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-400 text-sm">search</span>
                                    <input 
                                        type="text" 
                                        placeholder={t('chat.searchPlaceholder') || "Tìm kiếm hội thoại..."}
                                        className="w-full bg-slate-50 border-none rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 transition-all"
                                    />
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto custom-scrollbar">
                                {loadingConversations ? (
                                    <div className="p-10 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto"></div></div>
                                ) : conversations.length === 0 ? (
                                    <div className="p-10 text-center text-slate-400 text-sm">{t('chat.noConversations') || 'Chưa có hội thoại nào.'}</div>
                                ) : (
                                    conversations.map(convo => (
                                        <div 
                                            key={convo.other_user_id}
                                            onClick={() => setSelectedUser({ 
                                                id: convo.other_user_id, 
                                                name: convo.other_user_name,
                                                avatar: convo.other_user_avatar 
                                            })}
                                            className={`p-4 flex items-center gap-4 cursor-pointer hover:bg-slate-50 transition-all border-l-4 ${selectedUser?.id === convo.other_user_id ? 'bg-emerald-50/50 border-emerald-500' : 'border-transparent'}`}
                                        >
                                            <div className="relative">
                                                <img 
                                                    src={convo.other_user_avatar || `https://ui-avatars.com/api/?name=${convo.other_user_name}&background=random`} 
                                                    alt="Avatar" 
                                                    className="w-12 h-12 rounded-full object-cover shadow-sm border border-slate-100" 
                                                />
                                                {convo.unread_count > 0 && (
                                                    <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-white">
                                                        {convo.unread_count}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-center mb-0.5">
                                                    <h3 className="font-bold text-sm text-slate-800 truncate">{convo.other_user_name}</h3>
                                                    <span className="text-[10px] text-slate-400">{formatTime(convo.timestamp)}</span>
                                                </div>
                                                <p className={`text-xs truncate ${convo.unread_count > 0 ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
                                                    {convo.last_message}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </aside>

                        <main className="flex-1 flex flex-col bg-[#fcfdfe]">
                            {selectedUser ? (
                                <>
                                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
                                        <div className="flex items-center gap-3">
                                            <img 
                                                src={selectedUser.avatar || `https://ui-avatars.com/api/?name=${selectedUser.name}&background=random`} 
                                                alt="Avatar" 
                                                className="w-10 h-10 rounded-full object-cover border border-slate-100" 
                                            />
                                            <div>
                                                <h2 className="font-bold text-slate-800 leading-tight">{selectedUser.name}</h2>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                                                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{t('chat.online') || 'Đang trực tuyến'}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all">
                                                <span className="material-symbols-outlined">call</span>
                                            </button>
                                            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all">
                                                <span className="material-symbols-outlined">videocam</span>
                                            </button>
                                            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all">
                                                <span className="material-symbols-outlined">more_vert</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Safety Advisory Banner */}
                                    <div className="bg-amber-50/80 border-b border-amber-200/60 px-6 py-3 flex items-start gap-3 shrink-0">
                                        <span className="material-symbols-outlined text-amber-500 text-xl mt-0.5">security</span>
                                        <p className="text-xs text-amber-900 leading-relaxed">
                                            <strong className="font-bold uppercase tracking-wide mr-1">
                                                {t('chat.safetyNotice', 'Lưu ý an toàn:')}
                                            </strong> 
                                            {t('chat.safetyDesc', 'Vui lòng trao đổi rõ ràng mọi thông tin quan trọng (Ngân sách, Deadline, Khối lượng công việc) tại đây. Nội dung chat sẽ được dùng làm bằng chứng để bảo vệ quyền lợi của bạn trong trường hợp có tranh chấp hoặc đánh giá sai lệch.')}
                                        </p>
                                    </div>

                                    <div 
                                        ref={scrollRef}
                                        className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar"
                                    >
                                        {messages.map((msg, idx) => {
                                            const isMe = String(msg.sender) === String(userId);
                                            return (
                                                <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                                    <div className={`max-w-[70%] group`}>
                                                        <div className={`px-4 py-3 rounded-2xl text-sm shadow-sm relative ${
                                                            isMe 
                                                            ? 'bg-emerald-600 text-white rounded-br-none' 
                                                            : 'bg-white text-slate-700 border border-slate-100 rounded-bl-none'
                                                        }`}>
                                                            {msg.content && <p>{msg.content}</p>}
                                                            
                                                            {msg.image && (
                                                                <div className="mt-2 rounded-lg overflow-hidden border border-white/20">
                                                                    <img 
                                                                        src={msg.image} 
                                                                        alt="Sent" 
                                                                        className="max-w-full h-auto cursor-pointer hover:opacity-90 transition-opacity"
                                                                        onClick={() => window.open(msg.image, '_blank')}
                                                                    />
                                                                </div>
                                                            )}

                                                            {msg.file && (
                                                                <a 
                                                                    href={msg.file} 
                                                                    target="_blank" 
                                                                    rel="noopener noreferrer"
                                                                    className={`mt-2 flex items-center gap-3 p-3 rounded-xl border transition-all ${
                                                                        isMe 
                                                                        ? 'bg-white/10 border-white/20 hover:bg-white/20' 
                                                                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                                                                    }`}
                                                                >
                                                                    <span className="material-symbols-outlined text-2xl">description</span>
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-[11px] font-bold truncate">
                                                                            {msg.file.split('/').pop()}
                                                                        </p>
                                                                        <p className="text-[9px] opacity-70 uppercase font-black tracking-widest">{t('chat.file') || 'Tệp tin'}</p>
                                                                    </div>
                                                                    <span className="material-symbols-outlined text-lg">download</span>
                                                                </a>
                                                            )}

                                                            <span className={`text-[9px] block mt-1.5 opacity-60 ${isMe ? 'text-right' : 'text-left'}`}>
                                                                {formatTime(msg.created_at)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="p-4 bg-white border-t border-slate-100">
                                        {selectedFile && (
                                            <div className="mb-3 p-3 bg-emerald-50 rounded-2xl flex items-center justify-between border border-emerald-100 animate-in fade-in slide-in-from-bottom-2">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                                                        <span className="material-symbols-outlined">
                                                            {selectedFile.type.startsWith('image/') ? 'image' : 'description'}
                                                        </span>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-bold text-emerald-900 truncate">{selectedFile.name}</p>
                                                        <p className="text-[10px] text-emerald-600">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                                                    </div>
                                                </div>
                                                <button 
                                                    onClick={() => setSelectedFile(null)}
                                                    className="p-1.5 hover:bg-emerald-200 rounded-full text-emerald-600 transition-colors"
                                                >
                                                    <span className="material-symbols-outlined text-sm">close</span>
                                                </button>
                                            </div>
                                        )}

                                        <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                                            <input 
                                                type="file" 
                                                ref={fileInputRef}
                                                onChange={handleFileChange}
                                                className="hidden"
                                            />
                                            <button 
                                                type="button" 
                                                onClick={() => fileInputRef.current?.click()}
                                                className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"
                                                title={t('chat.attach') || "Đính kèm"}
                                            >
                                                <span className="material-symbols-outlined">add_circle</span>
                                            </button>
                                            <div className="flex-1 relative">
                                                <input 
                                                    type="text" 
                                                    value={newMessage}
                                                    onChange={(e) => setNewMessage(e.target.value)}
                                                    placeholder={t('chat.typeMessage') || "Viết tin nhắn của bạn..."}
                                                    disabled={isUploading}
                                                    className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 transition-all pr-12 disabled:opacity-50"
                                                />
                                                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors">
                                                    <span className="material-symbols-outlined text-lg">mood</span>
                                                </button>
                                            </div>
                                            <button 
                                                type="submit"
                                                disabled={(!newMessage.trim() && !selectedFile) || isUploading}
                                                className="bg-emerald-600 text-white p-3 rounded-2xl shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
                                            >
                                                {isUploading ? (
                                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                                ) : (
                                                    <span className="material-symbols-outlined">send</span>
                                                )}
                                            </button>
                                        </form>
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center text-center p-10 bg-slate-50/30">
                                    <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-xl mb-6 border border-slate-100">
                                        <span className="material-symbols-outlined text-4xl text-emerald-500">chat_bubble</span>
                                    </div>
                                    <h2 className="text-xl font-bold text-slate-800 mb-2">{t('chat.selectToStart') || 'Chọn một hội thoại để bắt đầu'}</h2>
                                    <p className="text-sm text-slate-400 max-w-xs">{t('chat.selectDesc') || 'Chọn người dùng từ danh sách bên trái để xem lịch sử tin nhắn và trao đổi về công việc.'}</p>
                                </div>
                            )}
                        </main>
                    </div>
                </div>
            </div>
            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
            `}</style>
        </div>
    );
};

export default ChatPage;
