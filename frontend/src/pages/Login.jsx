import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import api from '../api';

function Login() {
    const [role, _setRole] = useState('freelancer');
    const roleRef = useRef('freelancer');
    
    const setRole = (newRole) => {
        roleRef.current = newRole;
        _setRole(newRole);
    };
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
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
                    action: 'login'
                });
                
                const { access, role: userRole, username: responseUsername, user_id } = res.data.user ? {
                    access: res.data.access,
                    role: res.data.user.role,
                    username: res.data.user.username,
                    user_id: res.data.user.id
                } : res.data;

                const safeRole = userRole ? String(userRole).toLowerCase() : '';

                if (safeRole && safeRole !== roleRef.current.toLowerCase()) {
                    setErrorMsg(`Tài khoản này là ${safeRole === 'freelancer' ? 'Freelancer' : 'Client'}. Vui lòng chọn đúng vai trò để đăng nhập!`);
                    setLoading(false);
                    return;
                }

                sessionStorage.setItem('access_token', access);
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

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrorMsg('');

        try {
            const response = await api.post('auth/login/', {
                username: username,
                password: password
            });

            const { access, role: userRole, username: responseUsername, user_id } = response.data;
            const safeRole = userRole ? String(userRole).toLowerCase() : '';

            if (safeRole !== role) {
                setErrorMsg(`Tài khoản này không phải là ${role === 'freelancer' ? 'Freelancer' : 'Client'}. Vui lòng chọn đúng vai trò!`);
                setLoading(false);
                return;
            }

            sessionStorage.setItem('access_token', access);
            sessionStorage.setItem('user_role', safeRole);
            sessionStorage.setItem('username', responseUsername);
            sessionStorage.setItem('user_id', user_id);

            if (safeRole === 'freelancer') {
                navigate('/freelancer', { replace: true });
            } else {
                navigate('/client', { replace: true });
            }

        } catch (error) {
            console.error("Lỗi đăng nhập:", error);
            setErrorMsg("Sai tên đăng nhập hoặc mật khẩu!");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 antialiased text-on-surface relative overflow-hidden bg-slate-950">
            {/* Animated Mesh Gradient Background */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/20 rounded-full blur-[120px] animate-pulse"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            {/* Floating Shapes */}
            <div className="absolute top-20 left-20 w-32 h-32 border border-emerald-500/10 rounded-3xl rotate-12 animate-bounce opacity-20 hidden md:block"></div>
            <div className="absolute bottom-20 right-20 w-40 h-40 border border-blue-500/10 rounded-full animate-bounce opacity-20 hidden md:block" style={{ animationDelay: '1s' }}></div>

            <main className="w-full max-w-[460px] flex flex-col items-center relative z-10">
                <div className="mb-10 text-center animate-fade-in-down">
                    <h1 className="text-5xl font-black tracking-tighter text-white mb-4 drop-shadow-xl">
                        Freelance<span className="text-emerald-400">AI</span>
                    </h1>
                    <p className="text-slate-400 text-lg max-w-[340px] mx-auto leading-relaxed font-medium">
                        Elevate your career with <span className="text-emerald-400 font-bold">AI-driven</span> matching
                    </p>
                </div>

                <div className="w-full bg-white/5 backdrop-blur-3xl rounded-[2.5rem] p-10 border border-white/10 shadow-2xl" 
                     style={{ boxShadow: '0 40px 100px -20px rgba(0, 0, 0, 0.5)' }}>
                    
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

                    <form className="space-y-6" onSubmit={handleLogin}>
                        <div className="space-y-3">
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 px-1">Tên đăng nhập</label>
                            <div className="relative group">
                                <span className="material-symbols-outlined absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-400 transition-colors">person</span>
                                <input
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full pl-14 pr-6 py-4 bg-white/5 rounded-2xl border border-white/5 focus:border-emerald-500/50 focus:bg-white/10 outline-none transition-all text-white placeholder:text-slate-600 font-medium"
                                    placeholder="Username" type="text" required
                                />
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between items-center px-1">
                                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Mật khẩu</label>
                                <a className="text-[10px] font-black uppercase tracking-widest text-emerald-400 hover:text-emerald-300 transition-colors" href="#">Quên?</a>
                            </div>
                            <div className="relative group">
                                <span className="material-symbols-outlined absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-400 transition-colors">lock</span>
                                <input
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-14 pr-14 py-4 bg-white/5 rounded-2xl border border-white/5 focus:border-emerald-500/50 focus:bg-white/10 outline-none transition-all text-white placeholder:text-slate-600 font-medium"
                                    placeholder="••••••••" type="password" required
                                />
                            </div>
                        </div>

                        <button disabled={loading} type="submit" className="w-full py-4 rounded-2xl bg-emerald-500 text-slate-950 font-black text-lg shadow-xl shadow-emerald-500/20 hover:bg-emerald-400 hover:-translate-y-1 active:translate-y-0 active:scale-95 transition-all duration-300 disabled:opacity-50">
                            {loading ? 'Processing...' : `Sign In`}
                        </button>
                    </form>

                    <div className="relative my-10">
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
                        <span className="font-bold text-white">Continue with Google</span>
                    </button>

                    <p className="mt-10 text-center text-sm font-medium text-slate-500">
                        Don't have an account? <Link to="/register" className="text-emerald-400 font-black hover:text-emerald-300 transition-colors ml-1">Create Account</Link>
                    </p>
                </div>
            </main>
            <div className="fixed bottom-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-blue-500 opacity-20"></div>
        </div>
    );
}

export default Login;