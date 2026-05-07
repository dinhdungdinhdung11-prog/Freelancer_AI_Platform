import React from 'react';
import { useNavigate } from 'react-router-dom';

function FreelancerTopNav({ profile, username, notifications = [] }) {
    const navigate = useNavigate();
    const unreadCount = notifications.filter(n => !n.is_read).length;

    return (
        <nav className="fixed top-0 w-full z-50 glass-nav flex justify-between items-center px-6 py-3 shadow-xl shadow-teal-950/5 bg-white/80 backdrop-blur-md border-b border-slate-200/50 font-['Inter']">
            <div className="flex items-center gap-4">
                <span className="text-xl font-bold tracking-tighter text-teal-700 dark:text-teal-300 cursor-pointer" onClick={() => navigate('/freelancer')}>
                    FreelanceAI
                </span>
                <div className="hidden md:flex ml-8 gap-6"></div>
            </div>
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate('/notifications')}
                    className="p-2 text-slate-500 hover:bg-teal-50/50 rounded-full transition-colors active:scale-95 duration-200 relative"
                >
                    <span className="material-symbols-outlined">notifications</span>
                    {unreadCount > 0 && (
                        <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white"></span>
                    )}
                </button>
                <button className="p-2 text-slate-500 hover:bg-teal-50/50 rounded-full transition-colors active:scale-95 duration-200">
                    <span className="material-symbols-outlined">dark_mode</span>
                </button>
                <div className="h-8 w-[1px] bg-slate-200 mx-2"></div>
                <div className="flex flex-col items-end hidden sm:flex">
                    <span className="text-sm font-bold tracking-tight text-slate-900 leading-none">
                        {profile?.user_info?.last_name || profile?.user_info?.first_name
                            ? `${profile.user_info.last_name || ''} ${profile.user_info.first_name || ''}`.trim()
                            : profile?.full_name || username}
                    </span>
                    <span className="text-[10px] font-bold text-teal-600 uppercase tracking-widest mt-1">Freelancer</span>
                </div>
                <div 
                    className="h-10 w-10 rounded-full overflow-hidden border-2 border-teal-50 bg-slate-100 cursor-pointer hover:ring-2 hover:ring-teal-500/20 transition-all shadow-sm"
                    onClick={() => navigate('/profile')}
                >
                    <img
                        alt="User Avatar"
                        className="w-full h-full object-cover"
                        src={profile?.avatar || `https://ui-avatars.com/api/?name=${username}&background=006B5C&color=fff`}
                    />
                </div>
            </div>
        </nav>
    );
}

export default FreelancerTopNav;
