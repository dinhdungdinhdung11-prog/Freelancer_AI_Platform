import React from 'react';
import { Link, useLocation } from 'react-router-dom';

function FreelancerSidebar({ profile, username, handleLogout }) {
    const location = useLocation();

    const menuItems = [
        { name: 'Dashboard', icon: 'dashboard', path: '/freelancer' },
        { name: 'My AI Skills', icon: 'psychology', path: '/my-ai-skills' },
        { name: 'Find Jobs', icon: 'search', path: '/find-jobs' },
        { name: 'Applications', icon: 'description', path: '/applications' },
        { name: 'Messages', icon: 'chat', path: '/chat' },
        { name: 'Learning', icon: 'school', path: '#' },
        { name: 'AI Chat', icon: 'smart_toy', path: '/ai-chat' },
        { name: 'Profile', icon: 'account_circle', path: '/profile' },
    ];

    return (
        <aside className="h-screen w-64 fixed left-0 top-0 overflow-y-auto bg-slate-50 flex flex-col pt-20 pb-6 z-40 hidden md:flex border-r border-slate-200/50 font-['Inter']">
            <div className="px-6 mb-8">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-container rounded-xl flex items-center justify-center">
                        <span className="material-symbols-outlined text-on-primary-container">psychology</span>
                    </div>
                    <div>
                        <h2 className="text-sm font-bold tracking-tight text-on-surface">FreelanceAI</h2>
                        <p className="text-[10px] text-on-surface-variant font-semibold uppercase tracking-wider">AI-Powered Workspace</p>
                    </div>
                </div>
            </div>
            
            <nav className="flex-1 space-y-1">
                {menuItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                        <Link
                            key={item.name}
                            to={item.path}
                            className={`flex items-center gap-3 px-6 py-3 transition-all duration-300 ease-in-out ${
                                isActive 
                                ? 'text-teal-700 bg-teal-50 border-r-4 border-teal-500' 
                                : 'text-slate-500 hover:bg-slate-200/50'
                            }`}
                        >
                            <span className="material-symbols-outlined">{item.icon}</span>
                            <span className="text-sm font-semibold">{item.name}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="px-6 mt-auto pt-6 border-t border-outline-variant/10 space-y-1">
                <Link to="/settings" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-slate-200/50 rounded-lg">
                    <span className="material-symbols-outlined">settings</span>
                    <span className="text-sm font-semibold">Settings</span>
                </Link>
                <a
                    href="#"
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                    <span className="material-symbols-outlined">logout</span>
                    <span className="text-sm font-semibold">Logout</span>
                </a>
            </div>
        </aside>
    );
}

export default FreelancerSidebar;
