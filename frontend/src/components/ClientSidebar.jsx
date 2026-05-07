import React from 'react';
import { Link, useLocation } from 'react-router-dom';

function ClientSidebar({ companyName, handleLogout }) {
    const location = useLocation();

    // Danh sách menu
    const menuItems = [
        { name: 'Dashboard', icon: 'dashboard', path: '/client' },
        { name: 'Post a Job', icon: 'add_circle', path: '/post-job' },
        { name: 'My Jobs', icon: 'work', path: '/my-jobs' },
        { name: 'Messages', icon: 'chat', path: '/chat' },
        { name: 'Company Profile', icon: 'domain', path: '/company' },
        { name: 'Talent Pool', icon: 'group', path: '#' },
        { name: 'AI Chat', icon: 'smart_toy', path: '/ai-chat' },
        { name: 'Settings', icon: 'settings', path: '/settings' },
    ];

    return (
        <aside className="h-screen w-64 fixed left-0 top-0 pt-20 bg-slate-50 flex flex-col border-r border-slate-200/50 font-['Inter'] text-sm font-medium hidden md:flex z-40">
            <div className="px-6 py-4 flex flex-col gap-1">
                {menuItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                        <Link
                            key={item.name}
                            to={item.path}
                            className={`flex items-center gap-3 px-4 py-3 transition-all duration-300 ease-in-out ${isActive
                                ? 'text-teal-700 border-r-4 border-teal-500 bg-teal-50/50'
                                : 'text-slate-600 hover:text-teal-600 hover:bg-slate-100'
                                }`}
                        >
                            <span className="material-symbols-outlined">{item.icon}</span>
                            <span>{item.name}</span>
                        </Link>
                    );
                })}
            </div>

            <div className="mt-auto px-6 py-6">
                <a
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3 text-slate-600 hover:text-teal-600 hover:bg-slate-100 transition-all duration-300 ease-in-out cursor-pointer"
                    href="#"
                >
                    <span className="material-symbols-outlined">logout</span>
                    <span>Logout</span>
                </a>
            </div>
        </aside>
    );
}

export default ClientSidebar;