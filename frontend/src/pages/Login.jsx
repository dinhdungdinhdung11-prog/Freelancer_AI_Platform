import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import api from '../api'; // Import api đã cấu hình

function Login() {
    // KHAI BÁO ĐẦY ĐỦ CÁC STATE
    const [role, setRole] = useState('freelancer');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const navigate = useNavigate();

    // Nếu đã có token thì đẩy thẳng vào hệ thống (tránh ấn back bị kẹt ngoài login)
    useEffect(() => {
        const token = localStorage.getItem('access_token');
        const userRole = localStorage.getItem('user_role');
        if (token && userRole) {
            navigate(`/${userRole}`, { replace: true });
        }
    }, [navigate]);

    const googleLogin = useGoogleLogin({
        onSuccess: async (tokenResponse) => {
            setLoading(true);
            setErrorMsg('');
            try {
                const res = await api.post('auth/google/', {
                    token: tokenResponse.access_token,
                    role: role.toUpperCase(),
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

                if (safeRole && safeRole !== role.toLowerCase()) {
                    setErrorMsg(`Tài khoản này là ${safeRole === 'freelancer' ? 'Freelancer' : 'Client'}. Vui lòng chọn đúng vai trò để đăng nhập!`);
                    setLoading(false);
                    return;
                }

                // Lưu lại và điều hướng
                localStorage.setItem('access_token', access || res.data.access);
                localStorage.setItem('user_role', safeRole || role.toLowerCase());
                localStorage.setItem('username', responseUsername || '');
                if (user_id) localStorage.setItem('user_id', user_id);

                if (safeRole === 'freelancer' || (!safeRole && role.toLowerCase() === 'freelancer')) {
                    navigate('/freelancer', { replace: true });
                } else {
                    navigate('/client', { replace: true });
                }
            } catch (error) {
                console.error("Google Login Error:", error);
                setErrorMsg(error.response?.data?.error || "Có lỗi xảy ra khi xác thực với Google.");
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

            // 1. Lấy dữ liệu thực từ Database trả về
            const { access, role: userRole, username: responseUsername, user_id } = response.data;
            const safeRole = userRole ? String(userRole).toLowerCase() : '';

            // 2. BƯỚC KIỂM TRA QUAN TRỌNG:
            // So sánh cái Tab bạn đang chọn (biến role) với cái Role thật trong DB (safeRole)
            if (safeRole !== role) {
                setErrorMsg(`Tài khoản này không phải là ${role === 'freelancer' ? 'Freelancer' : 'Client'}. Vui lòng chọn đúng vai trò!`);
                setLoading(false);
                return; // Dừng lại luôn, không cho đăng nhập tiếp
            }

            // 3. Nếu khớp rồi thì mới lưu và cho vào Dashboard
            localStorage.setItem('access_token', access);
            localStorage.setItem('user_role', safeRole);
            localStorage.setItem('username', responseUsername);
            localStorage.setItem('user_id', user_id);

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
        <div className="min-h-screen flex flex-col items-center justify-center p-6 antialiased text-on-surface" style={{ backgroundColor: '#f4fbf7', backgroundImage: 'radial-gradient(at 0% 0%, rgba(0, 107, 92, 0.05) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(67, 85, 185, 0.05) 0px, transparent 50%)' }}>
            <main className="w-full max-w-[440px] flex flex-col items-center">
                <div className="mb-10 text-center">
                    <h1 className="text-3xl font-black tracking-tighter text-primary mb-3">FreelanceAI</h1>
                    <p className="text-on-surface-variant text-lg max-w-[320px] mx-auto leading-relaxed">
                        Kết nối việc làm Freelance với AI phân tích kỹ năng
                    </p>
                </div>

                <div className="w-full bg-surface-container-lowest rounded-lg p-8 border border-outline-variant/10" style={{ boxShadow: '0 32px 64px -12px rgba(22, 29, 27, 0.06)' }}>
                    {/* Tabs */}
                    <div className="flex p-1 bg-surface-container-low rounded-full mb-6 relative">
                        <button onClick={() => setRole('freelancer')} type="button" className={`flex-1 py-2.5 text-sm rounded-full transition-all duration-300 z-10 ${role === 'freelancer' ? 'font-bold bg-primary text-white shadow-sm' : 'font-medium text-on-surface-variant hover:text-primary'}`}>
                            Freelancer
                        </button>
                        <button onClick={() => setRole('client')} type="button" className={`flex-1 py-2.5 text-sm rounded-full transition-all duration-300 z-10 ${role === 'client' ? 'font-bold bg-primary text-white shadow-sm' : 'font-medium text-on-surface-variant hover:text-primary'}`}>
                            Client
                        </button>
                    </div>

                    {errorMsg && (
                        <div className="mb-4 p-3 bg-red-100 text-red-700 text-sm rounded-lg text-center font-semibold">
                            {errorMsg}
                        </div>
                    )}

                    <form className="space-y-6" onSubmit={handleLogin}>
                        <div className="space-y-2">
                            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant px-1">Tên đăng nhập</label>
                            <div className="relative group">
                                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors">person</span>
                                <input
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full pl-12 pr-4 py-4 bg-surface rounded-full border-none ring-1 ring-outline-variant/30 focus:ring-2 focus:ring-primary outline-none transition-all placeholder:text-outline"
                                    placeholder="Ví dụ: luan_freelancer" type="text" required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between items-center px-1">
                                <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">Mật khẩu</label>
                                <a className="text-xs font-bold text-primary hover:text-primary-container transition-colors" href="#">Quên mật khẩu?</a>
                            </div>
                            <div className="relative group">
                                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors">lock</span>
                                <input
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-12 pr-12 py-4 bg-surface rounded-full border-none ring-1 ring-outline-variant/30 focus:ring-2 focus:ring-primary outline-none transition-all placeholder:text-outline"
                                    placeholder="••••••••" type="password" required
                                />
                            </div>
                        </div>

                        <button disabled={loading} type="submit" className="w-full py-4 rounded-full bg-gradient-to-r from-primary to-primary-container text-teal-700 font-bold text-lg shadow-lg hover:scale-[1.02] active:scale-95 transition-all duration-300 disabled:opacity-70">
                            {loading ? 'Đang xác thực...' : `Đăng nhập ${role === 'freelancer' ? 'Freelancer' : 'Client'}`}
                        </button>
                    </form>

                    <div className="relative my-8">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-outline-variant/30"></div>
                        </div>
                        <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold">
                            <span className="px-4 bg-white text-outline">hoặc</span>
                        </div>
                    </div>

                    <button 
                        onClick={() => googleLogin()}
                        disabled={loading}
                        className="w-full flex items-center justify-center space-x-3 py-4 rounded-full border border-outline-variant bg-white hover:bg-surface transition-all duration-300 disabled:opacity-70"
                    >
                        <img alt="Google" className="w-5 h-5" src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg" />
                        <span className="font-bold text-on-surface">Tiếp tục với Google</span>
                    </button>

                    <p className="mt-8 text-center text-sm font-medium text-on-surface-variant">
                        Chưa có tài khoản? <Link to="/register" className="text-primary font-bold hover:underline ml-1">Đăng ký</Link>
                    </p>
                </div>
            </main>
            <div className="fixed bottom-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-primary-container to-secondary opacity-20"></div>
        </div>
    );
}

export default Login;