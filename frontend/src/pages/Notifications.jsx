import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import ClientSidebar from '../components/ClientSidebar';
import FreelancerSidebar from '../components/FreelancerSidebar';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';

function Notifications() {
    const navigate = useNavigate();
    const userId = sessionStorage.getItem('user_id');

    const { t } = useTranslation();
    const [company, setCompany] = useState(null);
    const [freelancer, setFreelancer] = useState(null);
    const [notifications, setNotifications] = useState([]); 
    const [loading, setLoading] = useState(true);
    const role = sessionStorage.getItem('user_role');

    const handleLogout = (e) => {
        if (e) e.preventDefault();
        if (window.confirm(t('aiChat.logoutConfirm'))) {
            sessionStorage.clear();
            navigate('/');
        }
    };

    const timeAgo = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now - date) / 1000);

        if (diffInSeconds < 60) return t('notifications.time.justNow');
        if (diffInSeconds < 3600) return t('notifications.time.minutesAgo', { count: Math.floor(diffInSeconds / 60) });
        if (diffInSeconds < 86400) return t('notifications.time.hoursAgo', { count: Math.floor(diffInSeconds / 3600) });
        if (diffInSeconds < 172800) return t('notifications.time.yesterday');
        return t('notifications.time.daysAgo', { count: Math.floor(diffInSeconds / 86400) });
    };

    const getNotificationStyle = (type) => {
        switch (type) {
            case 'match':
                return { icon: 'star', colorClass: 'bg-primary/10 text-primary' };
            case 'application':
                return { icon: 'person_add', colorClass: 'bg-secondary-container text-on-secondary-container' };
            case 'job':
                return { icon: 'work', colorClass: 'bg-teal-100 text-teal-800' };
            case 'system':
            default:
                return { icon: 'verified_user', colorClass: 'bg-surface-container-highest text-on-surface-variant' };
        }
    };

    // LẤY DỮ LIỆU TỪ BACKEND
    useEffect(() => {
        const fetchData = async () => {
            try {
                const [companyRes, freelancerRes, notifRes] = await Promise.all([
                    api.get('companies/'),
                    api.get('freelancers/'),
                    api.get('notifications/')
                ]);

                if (role === 'client') {
                    const allCompanies = companyRes.data.results || companyRes.data;
                    const currentCompany = allCompanies.find(c => String(c.user) === String(userId));
                    if (currentCompany) setCompany(currentCompany);
                } else {
                    const allFreelancers = freelancerRes.data.results || freelancerRes.data;
                    const currentFreelancer = allFreelancers.find(f => String(f.user) === String(userId));
                    if (currentFreelancer) setFreelancer(currentFreelancer);
                }

                const allNotifs = notifRes.data.results || notifRes.data;
                setNotifications(allNotifs);

            } catch (error) {
                console.error("Lỗi khi tải dữ liệu:", error);
            } finally {
                setLoading(false);
            }
        };

        if (userId) fetchData();
        else setLoading(false);
    }, [userId, role]);

    // HÀM ĐÁNH DẤU ĐÃ ĐỌC (Mark as read)
    const markAsRead = async (id) => {
        try {
            await api.patch(`notifications/${id}/`, { is_read: true });
            setNotifications(prev =>
                prev.map(notif => notif.id === id ? { ...notif, is_read: true } : notif)
            );
        } catch (error) {
            console.error("Lỗi cập nhật trạng thái:", error);
        }
    };

    const markAllAsRead = async () => {
        // Có thể gọi API đánh dấu tất cả ở backend, ở đây cập nhật UI tạm thời
        setNotifications(prev => prev.map(notif => ({ ...notif, is_read: true })));
    };

    if (loading) return <div className="flex justify-center items-center min-h-screen text-primary font-bold">{t('notifications.loading')}</div>;

    // Đếm số lượng chưa đọc
    const unreadCount = notifications.filter(n => !n.is_read).length;

    return (
        <div className="bg-surface font-body text-on-surface min-h-screen">
            {/* TopNavBar Đồng bộ */}
            <nav className="fixed top-0 w-full z-50 flex justify-between items-center px-8 h-16 bg-white/80 backdrop-blur-xl shadow-sm border-b border-outline-variant/20">
                <div className="flex items-center gap-8">
                    <span 
                        onClick={() => navigate(role === 'client' ? '/client' : '/freelancer')}
                        className="text-xl font-black tracking-tight text-teal-700 cursor-pointer"
                    >
                        FreelanceAI
                    </span>
                    <div className="hidden md:flex items-center bg-surface-container-low px-4 py-2 rounded-full w-96">
                        <span className="material-symbols-outlined text-outline mr-2">search</span>
                        <input className="bg-transparent border-none focus:ring-0 text-sm w-full" placeholder={t('notifications.searchPlaceholder')} type="text" />
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button className="p-2 text-primary bg-teal-50 rounded-full transition-all relative">
                        <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>notifications</span>
                        {unreadCount > 0 && (
                            <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-error rounded-full border-2 border-white"></span>
                        )}
                    </button>
                    <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-primary-container/20 bg-slate-100">
                        <img 
                            alt="Profile" 
                            className="w-full h-full object-cover" 
                            src={(role === 'client' ? company?.logo : freelancer?.avatar) || "https://lh3.googleusercontent.com/a/default-user"} 
                        />
                    </div>
                </div>
            </nav>

            {role === 'client' && <ClientSidebar companyName={company?.company_name} handleLogout={handleLogout} />}
            {role === 'freelancer' && <FreelancerSidebar profile={freelancer} username={sessionStorage.getItem('username')} handleLogout={handleLogout} />}
            
            <main className="md:ml-64 pt-24 pb-20 px-6 md:px-10 max-w-7xl mx-auto flex flex-col lg:flex-row gap-10">
                {/* Left Column: Notifications */}
                <div className="flex-1">
                    <div className="mb-10">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                                {role !== 'client' && (
                                    <button 
                                        onClick={() => navigate('/freelancer')}
                                        className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                                    >
                                        <span className="material-symbols-outlined">arrow_back</span>
                                    </button>
                                )}
                                <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">{t('notifications.title')}</h1>
                            </div>
                            <button onClick={markAllAsRead} className="text-primary font-semibold text-sm hover:underline flex items-center gap-1">
                                <span className="material-symbols-outlined text-sm">done_all</span> {t('notifications.markAllRead')}
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button className="px-6 py-2 bg-primary text-white rounded-full text-sm font-medium">{t('notifications.all')}</button>
                            <button className="px-6 py-2 bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high rounded-full text-sm font-medium transition-colors">{t('notifications.unread')} ({unreadCount})</button>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {notifications.length > 0 ? (
                            notifications.map(notif => {
                                const style = getNotificationStyle(notif.notification_type);

                                return (
                                    <div
                                        key={notif.id}
                                        onClick={() => markAsRead(notif.id)}
                                        className={`group relative p-6 rounded-xl border border-outline-variant/20 hover:border-primary/30 transition-all flex gap-5 items-start cursor-pointer ${notif.is_read ? 'bg-surface opacity-70' : 'bg-surface-container-lowest shadow-sm'}`}
                                    >
                                        {/* Chấm tròn báo chưa đọc */}
                                        {!notif.is_read && (
                                            <div className="absolute top-6 right-6 w-2.5 h-2.5 bg-primary rounded-full animate-pulse"></div>
                                        )}

                                        {/* Icon động */}
                                        <div className={`w-12 h-12 flex-shrink-0 rounded-full flex items-center justify-center ${style.colorClass}`}>
                                            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>{style.icon}</span>
                                        </div>

                                        {/* Nội dung */}
                                        <div className="flex-1">
                                            <h3 className={`text-lg mb-1 ${notif.is_read ? 'font-semibold text-on-surface-variant' : 'font-bold text-on-surface'}`}>
                                                {notif.title || t('notifications.newNotification')}
                                            </h3>
                                            <p className="text-on-surface-variant text-sm leading-relaxed mb-3">
                                                {notif.message}
                                            </p>
                                            <span className="text-xs font-bold text-outline uppercase tracking-wider">
                                                {timeAgo(notif.created_at)}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="text-center py-20 bg-surface-container-lowest rounded-2xl border-2 border-dashed border-outline-variant">
                                <span className="material-symbols-outlined text-6xl text-outline-variant mb-4">notifications_off</span>
                                <h3 className="text-lg font-bold text-on-surface mb-2">{t('notifications.noNotifications')}</h3>
                                <p className="text-on-surface-variant">{t('notifications.noNotificationsSubtitle')}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column: Mini Widgets (Giữ nguyên) */}
                <aside className="w-full lg:w-80 flex flex-col gap-8">
                    <div className="bg-gradient-to-br from-primary to-primary-container p-8 rounded-2xl text-white shadow-lg">
                        <p className="text-[10px] uppercase font-bold tracking-widest opacity-80 mb-2">{t('notifications.profileHealth')}</p>
                        <div className="flex items-end gap-2 mb-4">
                            <span className="text-4xl font-black">82%</span>
                            <span className="text-xs font-medium mb-1 opacity-90">{t('notifications.visibilityScore')}</span>
                        </div>
                        <div className="w-full h-1.5 bg-white/20 rounded-full mb-6 overflow-hidden">
                            <div className="h-full bg-white w-[82%] rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]"></div>
                        </div>
                        <p className="text-xs leading-relaxed opacity-90">{t('notifications.profileImprovement')}</p>
                    </div>
                </aside>
            </main>
        </div>
    );
}

export default Notifications;