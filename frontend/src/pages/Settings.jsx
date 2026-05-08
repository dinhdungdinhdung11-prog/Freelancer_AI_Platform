import React, { useState } from 'react';
import api from '../api';
import FreelancerSidebar from '../components/FreelancerSidebar';
import ClientSidebar from '../components/ClientSidebar';
import FreelancerTopNav from '../components/FreelancerTopNav';
import { useNavigate } from 'react-router-dom';

const Settings = () => {
    const navigate = useNavigate();
    const role = sessionStorage.getItem('user_role');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setMessage({ type: 'error', text: 'Mật khẩu xác nhận không khớp!' });
            return;
        }

        setLoading(true);
        try {
            const response = await api.post('/auth/change-password/', {
                old_password: currentPassword,
                new_password: newPassword
            });
            setMessage({ type: 'success', text: 'Mật khẩu đã được thay đổi thành công!' });
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (error) {
            setMessage({ 
                type: 'error', 
                text: error.response?.data?.error || 'Có lỗi xảy ra, vui lòng thử lại.' 
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-surface flex">
            {role === 'client' ? (
                <ClientSidebar handleLogout={() => { sessionStorage.clear(); navigate('/login'); }} />
            ) : (
                <FreelancerSidebar profile={null} username="User" handleLogout={() => { sessionStorage.clear(); navigate('/login'); }} />
            )}
            
            <div className="flex-1 flex flex-col min-h-screen md:pl-64">
                <FreelancerTopNav profile={null} username="User" notifications={[]} />
                
                <main className="flex-grow flex items-center justify-center p-6">
            <div className="w-full max-w-[420px]">
                {/* Success/Error Toast */}
                {message.text && (
                    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4">
                        <div className={`${message.type === 'success' ? 'bg-primary-container text-on-primary-container' : 'bg-error-container text-on-error-container'} px-6 py-4 rounded-full flex items-center justify-between shadow-lg border border-primary/10 animate-bounce`}>
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-xl">
                                    {message.type === 'success' ? 'check_circle' : 'error'}
                                </span>
                                <span className="text-sm font-medium">{message.text}</span>
                            </div>
                            <button onClick={() => setMessage({ type: '', text: '' })} className="hover:bg-on-primary-container/10 p-1 rounded-full transition-colors">
                                <span className="material-symbols-outlined text-lg">close</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* Logo Section */}
                <div className="text-center mb-10">
                    <span className="text-2xl font-black tracking-tighter text-primary">FreelanceAI</span>
                    <h1 className="text-[1.75rem] font-bold tracking-tight text-on-surface mt-6 leading-tight">Cài đặt tài khoản</h1>
                    <p className="text-on-surface-variant text-sm mt-3 leading-relaxed px-4">
                        Quản lý bảo mật và thông tin đăng nhập của bạn
                    </p>
                </div>

                {/* Form Card */}
                <div className="bg-surface-container-lowest p-8 rounded-lg shadow-xl">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Current Password */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-1">Mật khẩu cũ</label>
                            <div className="relative group">
                                <input 
                                    className="w-full h-14 bg-surface-container-low border-none rounded-full px-6 text-on-surface focus:ring-2 focus:ring-primary-container transition-all placeholder:text-outline-variant" 
                                    placeholder="••••••••" 
                                    type={showCurrent ? "text" : "password"}
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    required
                                />
                                <button 
                                    type="button"
                                    onClick={() => setShowCurrent(!showCurrent)}
                                    className="absolute right-5 top-1/2 -translate-y-1/2 text-outline hover:text-primary transition-colors"
                                >
                                    <span className="material-symbols-outlined">{showCurrent ? 'visibility_off' : 'visibility'}</span>
                                </button>
                            </div>
                        </div>

                        {/* New Password */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-1">Mật khẩu mới</label>
                            <div className="relative group">
                                <input 
                                    className="w-full h-14 bg-surface-container-low border-none rounded-full px-6 text-on-surface focus:ring-2 focus:ring-primary-container transition-all placeholder:text-outline-variant" 
                                    placeholder="••••••••" 
                                    type={showNew ? "text" : "password"}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    required
                                />
                                <button 
                                    type="button"
                                    onClick={() => setShowNew(!showNew)}
                                    className="absolute right-5 top-1/2 -translate-y-1/2 text-outline hover:text-primary transition-colors"
                                >
                                    <span className="material-symbols-outlined">{showNew ? 'visibility_off' : 'visibility'}</span>
                                </button>
                            </div>
                        </div>

                        {/* Confirm New Password */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-1">Xác nhận mật khẩu mới</label>
                            <div className="relative group">
                                <input 
                                    className="w-full h-14 bg-surface-container-low border-none rounded-full px-6 text-on-surface focus:ring-2 focus:ring-primary-container transition-all placeholder:text-outline-variant" 
                                    placeholder="••••••••" 
                                    type={showConfirm ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                />
                                <button 
                                    type="button"
                                    onClick={() => setShowConfirm(!showConfirm)}
                                    className="absolute right-5 top-1/2 -translate-y-1/2 text-outline hover:text-primary transition-colors"
                                >
                                    <span className="material-symbols-outlined">{showConfirm ? 'visibility_off' : 'visibility'}</span>
                                </button>
                            </div>
                        </div>

                        {/* Action Button */}
                        <button 
                            disabled={loading}
                            className="w-full h-14 mt-4 bg-gradient-to-br from-primary to-primary-container text-white font-bold rounded-full shadow-lg shadow-primary/20 hover:shadow-primary/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50" 
                            type="submit"
                        >
                            {loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                        </button>
                    </form>

                    {/* Footer Links */}
                    <div className="mt-8 flex flex-col items-center gap-4">
                        <button 
                            onClick={() => window.history.back()}
                            className="text-sm font-semibold text-primary hover:text-primary-container transition-colors flex items-center gap-1.5"
                        >
                            <span className="material-symbols-outlined text-lg">arrow_back</span>
                            Quay lại trang trước
                        </button>
                    </div>
                </div>

                {/* Branding Subtle Footer */}
                <div className="mt-12 text-center">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-outline-variant font-bold">
                        FreelanceAI © 2024
                    </p>
                </div>
                </div>
                </main>
            </div>
        </div>
    );
};

export default Settings;
