import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import api from '../api';

function Register() {
    const [role, _setRole] = useState('freelancer');
    const roleRef = useRef('freelancer');
    
    const setRole = (newRole) => {
        roleRef.current = newRole;
        _setRole(newRole);
    };
    const [fullname, setFullname] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [agreed, setAgreed] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const navigate = useNavigate();

    const googleLogin = useGoogleLogin({
        onSuccess: async (tokenResponse) => {
            setLoading(true);
            setErrorMsg('');
            try {
                const res = await api.post('auth/google/', {
                    token: tokenResponse.access_token,
                    role: roleRef.current.toUpperCase(),
                    client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
                    action: 'register'
                });
                
                const { access, role: userRole, username: responseUsername, user_id } = res.data.user ? {
                    access: res.data.access,
                    role: res.data.user.role,
                    username: res.data.user.username,
                    user_id: res.data.user.id
                } : res.data;

                const safeRole = userRole ? String(userRole).toLowerCase() : '';

                if (safeRole && safeRole !== roleRef.current.toLowerCase()) {
                    setErrorMsg(`Email này đã được dùng cho tài khoản ${safeRole === 'freelancer' ? 'Freelancer' : 'Client'}. Không thể đăng ký thêm vai trò khác bằng cùng email!`);
                    setLoading(false);
                    return;
                }

                sessionStorage.setItem('access_token', access || res.data.access);
                sessionStorage.setItem('user_role', safeRole || roleRef.current.toLowerCase());
                sessionStorage.setItem('username', responseUsername || '');
                if (user_id) sessionStorage.setItem('user_id', user_id);

                if (safeRole === 'freelancer' || (!safeRole && roleRef.current.toLowerCase() === 'freelancer')) {
                    navigate('/freelancer', { replace: true });
                } else {
                    navigate('/client', { replace: true });
                }
            } catch (error) {
                console.error("Google Login Error:", error);
                const errorMessage = error.response?.data?.error || error.response?.data?.detail || "Có lỗi xảy ra khi xác thực với Google.";
                setErrorMsg(typeof errorMessage === 'object' ? JSON.stringify(errorMessage) : errorMessage);
            } finally {
                setLoading(false);
            }
        },
        onError: () => {
            setErrorMsg('Xác thực Google thất bại.');
        }
    });

    const handleRegister = async (e) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            setErrorMsg('Mật khẩu xác nhận không khớp!');
            return;
        }

        if (!agreed) {
            setErrorMsg('Bạn phải đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.');
            return;
        }

        setLoading(true);
        setErrorMsg('');

        try {
            await api.post('auth/register/', {
                username: email, 
                email: email,
                password: password,
                role: role.toUpperCase(),
                full_name: fullname
            });
            navigate('/login');
        } catch (error) {
            console.error("Lỗi đăng ký:", error);
            let errMsg = "Có lỗi xảy ra trong quá trình đăng ký. Vui lòng thử lại!";
            if (error.response?.data) {
                const data = error.response.data;
                if (data.email) errMsg = data.email[0];
                else if (data.username) errMsg = data.username[0];
                else if (data.message) errMsg = data.message;
                else if (data.error) errMsg = data.error;
            }
            setErrorMsg(errMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 antialiased text-on-surface relative overflow-hidden bg-slate-950">
            {/* Animated Mesh Gradient Background */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 rounded-full blur-[120px] animate-pulse"></div>
                <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            <main className="w-full max-w-[500px] flex flex-col items-center relative z-10 py-12">
                <div className="mb-10 text-center animate-fade-in-down">
                    <h1 className="text-4xl font-black tracking-tighter text-white mb-2">
                        Join Freelance<span className="text-emerald-400">AI</span>
                    </h1>
                    <p className="text-slate-400 text-sm font-medium">Create your account to start your AI-powered journey</p>
                </div>

                <div className="w-full bg-white/5 backdrop-blur-3xl rounded-[2.5rem] p-10 border border-white/10 shadow-2xl">
                    
                    {/* Role Selection Tabs */}
                    <div className="flex p-1.5 bg-white/5 rounded-full mb-8 relative border border-white/5">
                        <button 
                            onClick={() => setRole('freelancer')} 
                            type="button" 
                            className={`flex-1 py-3 text-sm rounded-full transition-all duration-500 z-10 ${
                                role === 'freelancer' 
                                ? 'font-bold bg-white text-slate-900 shadow-xl' 
                                : 'font-medium text-slate-400 hover:text-white'
                            }`}
                        >
                            Freelancer
                        </button>
                        <button 
                            onClick={() => setRole('client')} 
                            type="button" 
                            className={`flex-1 py-3 text-sm rounded-full transition-all duration-500 z-10 ${
                                role === 'client' 
                                ? 'font-bold bg-white text-slate-900 shadow-xl' 
                                : 'font-medium text-slate-400 hover:text-white'
                            }`}
                        >
                            Client
                        </button>
                    </div>

                    {errorMsg && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-2xl text-center font-bold">
                            {errorMsg}
                        </div>
                    )}

                    <form className="space-y-5" onSubmit={handleRegister}>
                        <div className="space-y-2">
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 px-1">Full Name</label>
                            <input
                                value={fullname}
                                onChange={(e) => setFullname(e.target.value)}
                                className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/5 focus:border-emerald-500/50 focus:bg-white/10 outline-none transition-all text-white placeholder:text-slate-600 font-medium"
                                placeholder="Your Name" type="text" required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 px-1">Email Address</label>
                            <input
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/5 focus:border-emerald-500/50 focus:bg-white/10 outline-none transition-all text-white placeholder:text-slate-600 font-medium"
                                placeholder="email@example.com" type="email" required
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 px-1">Password</label>
                                <input
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/5 focus:border-emerald-500/50 focus:bg-white/10 outline-none transition-all text-white placeholder:text-slate-600 font-medium"
                                    placeholder="••••••••" type="password" required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 px-1">Confirm</label>
                                <input
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/5 focus:border-emerald-500/50 focus:bg-white/10 outline-none transition-all text-white placeholder:text-slate-600 font-medium"
                                    placeholder="••••••••" type="password" required
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-3 px-1 py-2">
                            <input 
                                type="checkbox" 
                                checked={agreed} 
                                onChange={e => setAgreed(e.target.checked)}
                                className="w-5 h-5 rounded-lg border-white/10 bg-white/5 text-emerald-500 focus:ring-emerald-500/20" 
                            />
                            <span className="text-xs text-slate-500 font-medium leading-tight">
                                I agree to the <a href="#" className="text-emerald-400 hover:underline">Terms</a> and <a href="#" className="text-emerald-400 hover:underline">Privacy Policy</a>
                            </span>
                        </div>

                        <button disabled={loading} type="submit" className="w-full py-4 rounded-2xl bg-emerald-500 text-slate-950 font-black text-lg shadow-xl shadow-emerald-500/20 hover:bg-emerald-400 hover:-translate-y-1 active:translate-y-0 active:scale-95 transition-all duration-300 disabled:opacity-50">
                            {loading ? 'Creating Account...' : 'Get Started'}
                        </button>
                    </form>

                    <div className="relative my-8">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-white/5"></div>
                        </div>
                        <div className="relative flex justify-center text-[10px] uppercase tracking-[0.3em] font-black">
                            <span className="px-4 bg-slate-950 text-slate-600">OR</span>
                        </div>
                    </div>

                    <button 
                        onClick={() => googleLogin()}
                        disabled={loading}
                        className="w-full flex items-center justify-center space-x-3 py-4 rounded-2xl border border-white/5 bg-white/5 hover:bg-white/10 transition-all duration-300 disabled:opacity-50 group"
                    >
                        <img alt="Google" className="w-5 h-5 group-hover:scale-110 transition-transform" src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg" />
                        <span className="font-bold text-white">Join with Google</span>
                    </button>

                    <p className="mt-10 text-center text-sm font-medium text-slate-500">
                        Already have an account? <Link to="/login" className="text-emerald-400 font-black hover:text-emerald-300 transition-colors ml-1">Log In</Link>
                    </p>
                </div>
            </main>
        </div>
    );
}

export default Register;
