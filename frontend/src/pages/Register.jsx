import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import api from '../api';

function Register() {
    const [role, setRole] = useState('freelancer');
    const [fullname, setFullname] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [agreed, setAgreed] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const navigate = useNavigate();

    // Nếu đã có token thì đẩy vào hệ thống luôn (tránh bị load lại trang đăng ký/đăng nhập)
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
                    action: 'register'
                });
                
                const { access, role: userRole, username: responseUsername, user_id } = res.data.user ? {
                    access: res.data.access,
                    role: res.data.user.role,
                    username: res.data.user.username,
                    user_id: res.data.user.id
                } : res.data;

                const safeRole = userRole ? String(userRole).toLowerCase() : '';

                // Kiểm tra xem Role từ DB (nếu account đã tồn tại) có khớp với Role đang chọn không
                if (safeRole && safeRole !== role.toLowerCase()) {
                    setErrorMsg(`Email này đã được dùng cho tài khoản ${safeRole === 'freelancer' ? 'Freelancer' : 'Client'}. Không thể đăng ký thêm vai trò khác bằng cùng email!`);
                    setLoading(false);
                    return;
                }

                // Lưu lại và điều hướng chuẩn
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
            // Đổi endpoint sang auth/register/ theo backend đã thiết lập
            const response = await api.post('auth/register/', {
                username: email, 
                email: email,
                password: password,
                role: role.toUpperCase(),
                full_name: fullname
            });

            // Xử lý sau khi đăng ký thành công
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
                else if (typeof data === 'object') {
                    const firstVal = Object.values(data)[0];
                    if (Array.isArray(firstVal)) errMsg = firstVal[0];
                }
            }
            setErrorMsg(errMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col font-body text-on-background selection:bg-primary-container/30 antialiased" style={{ backgroundColor: '#f4fbf7', backgroundImage: 'radial-gradient(at 0% 0%, hsla(171, 100%, 95%, 1) 0, transparent 50%), radial-gradient(at 100% 100%, hsla(231, 100%, 95%, 1) 0, transparent 50%)' }}>
            {/* Top Navigation */}
            <header className="relative w-full z-50 px-8 h-20 flex justify-center items-center">
                <div className="text-2xl font-black text-primary tracking-tighter flex items-center gap-2">
                    <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                        deployed_code
                    </span>
                    FreelanceAI
                </div>
            </header>

            <main className="flex-grow flex items-center justify-center px-4 py-24">
                <div className="w-full max-w-[450px] space-y-8">
                    {/* Branding & Title */}
                    <div className="text-center space-y-3">
                        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">Đăng ký ngay</h1>
                        <p className="text-on-surface-variant leading-relaxed text-sm px-4">
                            Chọn vai trò của bạn để bắt đầu kết nối việc làm freelance với AI phân tích kỹ năng
                        </p>
                    </div>

                    {/* Registration Card */}
                    <div className="rounded-lg p-8 shadow-sm ring-1 ring-outline-variant/10" style={{ background: 'rgba(255, 255, 255, 0.8)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}>
                        {errorMsg && (
                            <div className="mb-4 p-3 bg-red-100 text-red-700 text-sm rounded-lg text-center font-semibold">
                                {errorMsg}
                            </div>
                        )}
                        <form className="space-y-6" onSubmit={handleRegister}>
                            {/* Role Selection */}
                            <div className="grid grid-cols-2 gap-3 p-1 bg-surface-container rounded-full mb-8">
                                <button
                                    onClick={() => setRole('freelancer')}
                                    className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-sm font-semibold transition-all duration-300 ${role === 'freelancer' ? 'bg-primary-container text-on-primary-container shadow-sm' : 'text-on-surface-variant hover:text-primary'}`}
                                    type="button"
                                >
                                    <span className="material-symbols-outlined text-lg">person</span>
                                    Freelancer
                                </button>
                                <button
                                    onClick={() => setRole('client')}
                                    className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-sm font-semibold transition-all duration-300 ${role === 'client' ? 'bg-primary-container text-on-primary-container shadow-sm' : 'text-on-surface-variant hover:text-primary'}`}
                                    type="button"
                                >
                                    <span className="material-symbols-outlined text-lg">business_center</span>
                                    Client
                                </button>
                            </div>

                            {/* Input Group: Full Name */}
                            <div className="space-y-2">
                                <label className="block text-xs font-bold tracking-widest text-on-surface-variant uppercase ml-1">Họ và tên</label>
                                <div className="relative group">
                                    <input
                                        value={fullname}
                                        onChange={(e) => setFullname(e.target.value)}
                                        className="w-full h-14 px-5 pt-1 rounded-2xl bg-surface-container-lowest border-none ring-1 ring-outline-variant focus:ring-2 focus:ring-primary outline-none transition-all placeholder:text-outline-variant"
                                        placeholder="Nguyễn Văn A"
                                        type="text"
                                        required
                                    />
                                    <span className="material-symbols-outlined absolute right-4 top-4 text-outline-variant group-focus-within:text-primary transition-colors">badge</span>
                                </div>
                            </div>

                            {/* Input Group: Email */}
                            <div className="space-y-2">
                                <label className="block text-xs font-bold tracking-widest text-on-surface-variant uppercase ml-1">Email</label>
                                <div className="relative group">
                                    <input
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full h-14 px-5 pt-1 rounded-2xl bg-surface-container-lowest border-none ring-1 ring-outline-variant focus:ring-2 focus:ring-primary outline-none transition-all placeholder:text-outline-variant"
                                        placeholder="example@email.com"
                                        type="email"
                                        required
                                    />
                                    <span className="material-symbols-outlined absolute right-4 top-4 text-outline-variant group-focus-within:text-primary transition-colors">mail</span>
                                </div>
                            </div>

                            {/* Input Group: Password */}
                            <div className="space-y-2">
                                <label className="block text-xs font-bold tracking-widest text-on-surface-variant uppercase ml-1">Mật khẩu</label>
                                <div className="relative group">
                                    <input
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full h-14 px-5 pt-1 rounded-2xl bg-surface-container-lowest border-none ring-1 ring-outline-variant focus:ring-2 focus:ring-primary outline-none transition-all placeholder:text-outline-variant"
                                        placeholder="••••••••"
                                        type="password"
                                        required
                                    />
                                    <button className="absolute right-4 top-4 text-outline-variant hover:text-primary transition-colors" type="button">
                                        <span className="material-symbols-outlined">visibility</span>
                                    </button>
                                </div>
                            </div>

                            {/* Input Group: Confirm Password */}
                            <div className="space-y-2">
                                <label className="block text-xs font-bold tracking-widest text-on-surface-variant uppercase ml-1">Xác nhận mật khẩu</label>
                                <div className="relative group">
                                    <input
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full h-14 px-5 pt-1 rounded-2xl bg-surface-container-lowest border-none ring-1 ring-outline-variant focus:ring-2 focus:ring-primary outline-none transition-all placeholder:text-outline-variant"
                                        placeholder="••••••••"
                                        type="password"
                                        required
                                    />
                                    <span className="material-symbols-outlined absolute right-4 top-4 text-outline-variant group-focus-within:text-primary transition-colors">lock_reset</span>
                                </div>
                            </div>

                            {/* Terms Checkbox */}
                            <label className="flex items-start gap-3 cursor-pointer group">
                                <div className="relative flex items-center mt-1">
                                    <input
                                        checked={agreed}
                                        onChange={(e) => setAgreed(e.target.checked)}
                                        className="peer h-5 w-5 rounded-md border-outline-variant bg-surface-container-lowest text-primary focus:ring-primary/20 transition-all cursor-pointer"
                                        type="checkbox"
                                        required
                                    />
                                </div>
                                <span className="text-sm text-on-surface-variant leading-tight select-none">
                                    Tôi đồng ý với <a className="text-primary font-medium hover:underline" href="#">Điều khoản dịch vụ</a> và <a className="text-primary font-medium hover:underline" href="#">Chính sách bảo mật</a>
                                </span>
                            </label>

                            {/* Submit Button */}
                            <button
                                disabled={loading}
                                className="w-full h-14 rounded-full bg-gradient-to-r from-primary to-primary-container text-teal-700 font-bold text-lg shadow-md hover:shadow-lg hover:scale-[1.01] active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70"
                                type="submit"
                            >
                                {loading ? 'Đang xử lý...' : 'Đăng ký'}
                                {!loading && <span className="material-symbols-outlined">arrow_forward</span>}
                            </button>

                            {/* Divider */}
                            <div className="relative py-4">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-outline-variant/30"></div>
                                </div>
                                <div className="relative flex justify-center text-xs uppercase tracking-widest">
                                    <span className="bg-white px-4 text-on-surface-variant/60 font-medium">hoặc</span>
                                </div>
                            </div>

                            {/* Social Login */}
                            <button 
                                onClick={() => googleLogin()}
                                disabled={loading}
                                className="w-full h-14 rounded-full border border-outline-variant bg-white text-on-surface font-semibold flex items-center justify-center gap-3 hover:bg-surface-container-low transition-colors duration-300 disabled:opacity-70" 
                                type="button"
                            >
                                <img alt="Google Logo" className="w-6 h-6" src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg" />
                                Tiếp tục với Google
                            </button>
                        </form>
                    </div>

                    {/* Bottom Actions */}
                    <div className="text-center space-y-8">
                        <p className="text-on-surface-variant font-medium">
                            Đã có tài khoản?
                            <Link to="/login" className="text-primary font-bold hover:underline ml-1">Đăng nhập</Link>
                        </p>
                        {/* AI Badge */}
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/5 border border-primary/10 text-primary-fixed-dim text-xs font-bold tracking-wide">
                            <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                            POWERED BY AI – MATCHING KỸ NĂNG CÁ NHÂN HÓA
                        </div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="w-full py-8 px-8 flex flex-col md:flex-row justify-center items-center gap-6 opacity-60">
                <p className="text-sm font-inter tracking-wide text-slate-500">© 2024 FreelanceAI. The Intelligent Atmosphere.</p>
                <div className="flex gap-6">
                    <a className="text-sm text-slate-500 hover:text-primary transition-colors" href="#">Privacy Policy</a>
                    <a className="text-sm text-slate-500 hover:text-primary transition-colors" href="#">Terms of Service</a>
                </div>
            </footer>

            {/* Visual Decorative Elements */}
            <div className="fixed top-1/4 -right-20 w-80 h-80 bg-primary/5 rounded-full blur-3xl -z-10"></div>
            <div className="fixed bottom-1/4 -left-20 w-96 h-96 bg-secondary/5 rounded-full blur-3xl -z-10"></div>
        </div>
    );
}

export default Register;
