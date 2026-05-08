import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../api';
import FreelancerSidebar from '../components/FreelancerSidebar';
import FreelancerTopNav from '../components/FreelancerTopNav';

const ChatPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const userId = sessionStorage.getItem('user_id');
    const scrollRef = useRef();

    const [conversations, setConversations] = useState([]);
    const [messages, setMessages] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [newMessage, setNewMessage] = useState('');
    const [loadingConversations, setLoadingConversations] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);

    // Lấy ID người nhận từ URL nếu có (ví dụ khi nhấn "Nhắn tin" từ Profile)
    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const targetUserId = queryParams.get('user_id');
        if (targetUserId && !selectedUser) {
            fetchOtherUser(targetUserId);
        }
    }, [location]);

    const fetchOtherUser = async (id) => {
        try {
            // Giả định có endpoint lấy info user hoặc tìm trong list convo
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
                // Nếu chưa có hội thoại, cần lấy tên user từ API freelancers hoặc companies
                // Đơn giản hóa: set ID trước
                setSelectedUser({ id: id, name: "Người dùng mới" });
            }
        } catch (error) {
            console.error("Error fetching user info:", error);
        }
    };

    useEffect(() => {
        fetchConversations();
        const interval = setInterval(fetchConversations, 10000); // Polling mỗi 10s
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (selectedUser) {
            fetchMessages(selectedUser.id);
            markAsRead(selectedUser.id);
            const interval = setInterval(() => fetchMessages(selectedUser.id), 3000); // Polling tin nhắn nhanh hơn khi đang chat
            return () => clearInterval(interval);
        }
    }, [selectedUser]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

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

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedUser) return;

        try {
            const response = await api.post('messages/', {
                receiver: selectedUser.id,
                content: newMessage
            });
            setMessages([...messages, response.data]);
            setNewMessage('');
            fetchConversations();
        } catch (error) {
            console.error("Error sending message:", error);
        }
    };

    const formatTime = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    const handleLogout = (e) => {
        if (e) e.preventDefault();
        if (window.confirm("Bạn có chắc chắn muốn đăng xuất không?")) {
            sessionStorage.clear();
            localStorage.clear();
            navigate('/login');
        }
    };

    return (
        <div className="bg-[#f8fafc] min-h-screen font-['Inter'] antialiased flex">
            <FreelancerSidebar handleLogout={handleLogout} />
            <div className="flex-1 flex flex-col min-h-screen md:pl-64">
                <FreelancerTopNav profile={null} username="Freelancer" notifications={[]} />

                <div className="flex-1 p-4 md:p-8 flex flex-col items-center justify-center overflow-hidden">
                    <div className="w-full max-w-[1400px] flex h-[calc(100vh-180px)] bg-white rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-slate-200 overflow-hidden">
                        {/* Sidebar: Conversations */}
                        <aside className="w-80 border-r border-slate-100 flex flex-col">
                            <div className="p-4 border-b border-slate-50">
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-400 text-sm">search</span>
                                    <input
                                        type="text"
                                        placeholder="Tìm kiếm hội thoại..."
                                        className="w-full bg-slate-50 border-none rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 transition-all"
                                    />
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto custom-scrollbar">
                                {loadingConversations ? (
                                    <div className="p-10 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto"></div></div>
                                ) : conversations.length === 0 ? (
                                    <div className="p-10 text-center text-slate-400 text-sm">Chưa có hội thoại nào.</div>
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

                        {/* Main Content: Chat Window */}
                        <main className="flex-1 flex flex-col bg-[#fcfdfe]">
                            {selectedUser ? (
                                <>
                                    {/* Chat Header */}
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
                                                    <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                                                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Đang trực tuyến</span>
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

                                    {/* Messages Area */}
                                    <div
                                        ref={scrollRef}
                                        className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar"
                                    >
                                        {messages.map((msg, idx) => {
                                            const isMe = String(msg.sender) === String(userId);
                                            return (
                                                <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                                    <div className={`max-w-[70%] group`}>
                                                        <div className={`px-4 py-3 rounded-2xl text-sm shadow-sm relative ${isMe
                                                                ? 'bg-emerald-600 text-white rounded-br-none'
                                                                : 'bg-white text-slate-700 border border-slate-100 rounded-bl-none'
                                                            }`}>
                                                            {msg.content}
                                                            <span className={`text-[9px] block mt-1.5 opacity-60 ${isMe ? 'text-right' : 'text-left'}`}>
                                                                {formatTime(msg.created_at)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Input Area */}
                                    <div className="p-4 bg-white border-t border-slate-100">
                                        <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                                            <button type="button" className="p-2 text-slate-400 hover:text-emerald-600 transition-colors">
                                                <span className="material-symbols-outlined">add_circle</span>
                                            </button>
                                            <div className="flex-1 relative">
                                                <input
                                                    type="text"
                                                    value={newMessage}
                                                    onChange={(e) => setNewMessage(e.target.value)}
                                                    placeholder="Viết tin nhắn của bạn..."
                                                    className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 transition-all pr-12"
                                                />
                                                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors">
                                                    <span className="material-symbols-outlined text-lg">mood</span>
                                                </button>
                                            </div>
                                            <button
                                                type="submit"
                                                disabled={!newMessage.trim()}
                                                className="bg-emerald-600 text-white p-3 rounded-2xl shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
                                            >
                                                <span className="material-symbols-outlined">send</span>
                                            </button>
                                        </form>
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center text-center p-10 bg-slate-50/30">
                                    <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-xl mb-6 border border-slate-100">
                                        <span className="material-symbols-outlined text-4xl text-emerald-500">chat_bubble</span>
                                    </div>
                                    <h2 className="text-xl font-bold text-slate-800 mb-2">Chọn một hội thoại để bắt đầu</h2>
                                    <p className="text-sm text-slate-400 max-w-xs">Chọn người dùng từ danh sách bên trái để xem lịch sử tin nhắn và trao đổi về công việc.</p>
                                </div>
                            )}
                        </main>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatPage;
