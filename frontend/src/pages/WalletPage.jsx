import React, { useState, useEffect } from 'react';
import axios from '../api';
import MoMoPaymentModal from '../components/MoMoPaymentModal';
import FreelancerSidebar from '../components/FreelancerSidebar';
import FreelancerTopNav from '../components/FreelancerTopNav';
import { useNavigate } from 'react-router-dom';

const WalletPage = () => {
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedPackage, setSelectedPackage] = useState('pro');
    const [isMoMoModalOpen, setIsMoMoModalOpen] = useState(false);

    const packages = {
        free: { id: 'free', name: 'Miễn phí', price: 0, duration: 'vĩnh viễn', desc: 'Gói mặc định', features: ['6 Hồ sơ', '3 Đề xuất công việc', 'Bản mẫu CV tiêu chuẩn'] },
        pro: { id: 'pro', name: 'AI Pro', price: 50000, duration: 'tháng', desc: 'Nâng cấp AI Pro', features: ['Gửi tối đa 12 hồ sơ', 'Không giới hạn nộp đơn ứng tuyển', 'Bản mẫu CV/Cover Letter Cao cấp', 'Hỗ trợ 1-1 qua AI'] }
    };

    const fetchData = async () => {
        try {
            const { data } = await axios.get('/payments/wallet/');
            setData(data);
        } catch (err) {
            console.error('Failed to fetch wallet data', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const username = sessionStorage.getItem('username') || 'Đình Dũng';

    if (loading) return (
        <div className="min-h-screen bg-[#f8fafb] flex items-center justify-center">
            <div className="w-8 h-8 border-3 border-teal-500/20 border-t-teal-600 rounded-full animate-spin"></div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#f8fafc] font-sans antialiased text-[#1e293b] flex">
            <FreelancerSidebar profile={null} username={username} handleLogout={() => { sessionStorage.clear(); navigate('/login'); }} />
            <div className="flex-1 flex flex-col min-h-screen md:pl-64">
                <FreelancerTopNav profile={null} username={username} notifications={[]} />
                {/* Header Path */}
                <div className="bg-white py-4 px-6 md:px-12 border-b border-slate-100">
                    <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs font-medium text-slate-400">
                        <span className="material-symbols-outlined text-sm">home</span>
                        <span>Thanh toán</span>
                        <span className="material-symbols-outlined text-[10px]">chevron_right</span>
                        <span className="text-slate-900 font-bold">Nâng cấp tài khoản FreelanceAI Pro</span>
                    </div>
                </div>

                <div className="max-w-7xl mx-auto px-6 md:px-12 py-10">
                    <h1 className="text-2xl font-black text-slate-800 mb-10 tracking-tight">Thanh toán nâng cấp Tài khoản FreelanceAI Pro</h1>

                    <div className="grid lg:grid-cols-12 gap-10 items-start">

                        {/* LEFT: SELECTION STEPS */}
                        <div className="lg:col-span-8 space-y-12">

                            {/* STEP 1: Chọn gói */}
                            <section>
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-lg font-black text-slate-800">Bước 1: Chọn gói nâng cấp</h2>
                                    <button className="text-[10px] font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded uppercase tracking-tighter hover:bg-slate-200 transition-colors">Sử dụng Mã kích hoạt quà tặng</button>
                                </div>

                                <div className="grid md:grid-cols-2 gap-6">
                                    {/* Free Card */}
                                    <div
                                        onClick={() => setSelectedPackage('free')}
                                        className={`bg-white rounded-2xl p-8 border-2 cursor-pointer transition-all ${selectedPackage === 'free' ? 'border-teal-600 shadow-xl' : 'border-slate-100 hover:border-slate-200'}`}
                                    >
                                        <div className="flex justify-between items-center mb-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center font-bold text-slate-300">1</div>
                                                <h3 className="text-xl font-black text-slate-800">Miễn phí</h3>
                                            </div>
                                            <span className="text-slate-400 font-bold text-sm">Miễn phí</span>
                                        </div>
                                        <div className="h-[1px] bg-slate-50 mb-6"></div>
                                        <ul className="space-y-4 mb-8">
                                            {packages.free.features.map((f, i) => (
                                                <li key={i} className="flex items-center gap-3 text-sm font-medium text-slate-600">
                                                    <span className="material-symbols-outlined text-slate-300 text-lg">description</span>
                                                    {f}
                                                </li>
                                            ))}
                                        </ul>
                                        <button className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${selectedPackage === 'free' ? 'bg-teal-700 text-white shadow-lg' : 'bg-slate-50 text-slate-400'}`}>Sử dụng</button>
                                    </div>

                                    {/* Pro Card */}
                                    <div
                                        onClick={() => setSelectedPackage('pro')}
                                        className={`bg-[#1e293b] rounded-2xl p-8 border-2 cursor-pointer transition-all relative overflow-hidden ${selectedPackage === 'pro' ? 'border-teal-500 shadow-2xl scale-[1.02]' : 'border-transparent opacity-80'}`}
                                    >
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                                        <div className="flex justify-between items-center mb-6 relative z-10">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#1e293b]">
                                                    <span className="material-symbols-outlined text-lg">check</span>
                                                </div>
                                                <h3 className="text-xl font-black text-white">AI Pro</h3>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-white font-black text-lg">50,000 VNĐ</span>
                                                <span className="text-slate-400 text-[10px] block font-bold uppercase">/ tháng</span>
                                            </div>
                                        </div>
                                        <div className="h-[1px] bg-white/10 mb-6 relative z-10"></div>
                                        <ul className="space-y-4 mb-8 relative z-10">
                                            {packages.pro.features.map((f, i) => (
                                                <li key={i} className="flex items-center gap-3 text-sm font-medium text-slate-300">
                                                    <span className="material-symbols-outlined text-teal-400 text-lg">check_circle</span>
                                                    {f}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </section>

                            {/* STEP 2: Thanh toán */}
                            <section>
                                <h2 className="text-lg font-black text-slate-800 mb-6">Bước 2: Chọn hình thức thanh toán</h2>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {/* MoMo Card */}
                                    <div
                                        className={`bg-white rounded-2xl border-2 overflow-hidden transition-all p-8 flex flex-col items-center justify-center cursor-pointer ${selectedPackage === 'pro' ? 'border-teal-500 shadow-xl' : 'border-slate-100 opacity-50'}`}
                                        onClick={() => selectedPackage === 'pro' && setIsMoMoModalOpen(true)}
                                    >
                                        <div className="w-12 h-12 bg-pink-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-pink-500/20">
                                            <img src="https://upload.wikimedia.org/wikipedia/vi/f/fe/MoMo_Logo.png" alt="MoMo" className="w-8 h-8 brightness-0 invert" />
                                        </div>
                                        <span className="text-xs font-black text-pink-600 uppercase tracking-widest text-center">Thanh toán bằng ví MoMo</span>
                                    </div>

                                    {/* Card Payment (Disabled) */}
                                    <div className="bg-slate-50 rounded-2xl border-2 border-slate-100 p-8 flex flex-col items-center justify-center text-center opacity-50 grayscale cursor-not-allowed">
                                        <span className="material-symbols-outlined text-4xl text-slate-400 mb-4">credit_card</span>
                                        <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Thẻ Tín dụng / Ghi nợ</p>
                                    </div>

                                    {/* Bank Transfer (Disabled) */}
                                    <div className="bg-slate-50 rounded-2xl border-2 border-slate-100 p-8 flex flex-col items-center justify-center text-center opacity-50 grayscale cursor-not-allowed">
                                        <span className="material-symbols-outlined text-4xl text-slate-400 mb-4">account_balance</span>
                                        <p className="text-sm font-bold text-slate-500 uppercase tracking-widest leading-tight">Chuyển khoản<br />Ngân hàng</p>
                                    </div>
                                </div>
                            </section>

                            <div className="mt-20 flex gap-3 text-[10px] text-slate-400 leading-relaxed italic">
                                <span className="material-symbols-outlined text-xs text-red-500">call</span>
                                <p>
                                    Nếu có vấn đề về thanh toán và nâng cấp tài khoản vui lòng liên hệ:
                                    <span className="text-teal-600 font-bold mx-1">support@freelanceai.vn</span>
                                    hoặc hotline: <span className="text-slate-700 font-bold">(024) 6680 5588</span> (Giờ hành chính)
                                </p>
                            </div>
                        </div>

                        {/* RIGHT: INVOICE SIDEBAR */}
                        <div className="lg:col-span-4 space-y-6">
                            {/* User Card */}
                            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <img
                                        src={`https://ui-avatars.com/api/?name=${username}&background=006B5C&color=fff&size=64`}
                                        className="w-12 h-12 rounded-full border-2 border-slate-50 shadow-sm"
                                        alt="Avatar"
                                    />
                                    <div>
                                        <h4 className="text-sm font-black text-slate-800">{username}</h4>
                                        <div className="flex items-center gap-1">
                                            <span className="material-symbols-outlined text-[10px] text-blue-500">verified</span>
                                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter italic">Tài khoản xác thực</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Invoice Detail */}
                            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                                <h3 className="text-lg font-black text-slate-800 mb-8 tracking-tight">Hóa đơn của bạn</h3>
                                <div className="space-y-6">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-400 font-medium">Tên gói:</span>
                                        <span className="font-black text-slate-800 uppercase tracking-tight">{packages[selectedPackage].name}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-400 font-medium">Thời gian:</span>
                                        <span className="font-black text-slate-800">1 {packages[selectedPackage].duration}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-400 font-medium">Thành tiền:</span>
                                        <span className="font-black text-slate-800">{packages[selectedPackage].price.toLocaleString('vi-VN')} VNĐ</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-400 font-medium">Thuế/Phí:</span>
                                        <span className="font-black text-slate-800">0 VNĐ</span>
                                    </div>
                                </div>

                                <div className="h-[1px] bg-slate-100 my-8"></div>

                                <button
                                    onClick={() => setIsMoMoModalOpen(true)}
                                    disabled={selectedPackage === 'free'}
                                    className={`w-full py-4 rounded-full font-black text-sm shadow-xl transition-all active:scale-95 ${selectedPackage === 'free' ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : 'bg-[#004d3d] text-white hover:bg-[#003d30] shadow-teal-900/10'}`}
                                >
                                    Tiếp tục thanh toán qua MoMo
                                </button>
                            </div>
                        </div>

                    </div>
                </div>

                {isMoMoModalOpen && (
                    <MoMoPaymentModal
                        amount={packages[selectedPackage].price}
                        orderInfo={packages[selectedPackage].desc}
                        onClose={() => setIsMoMoModalOpen(false)}
                        onSuccess={() => {
                            alert('Nâng cấp tài khoản thành công! Quyền hạn PRO đã được kích hoạt.');
                            setIsMoMoModalOpen(false);
                            fetchData();
                        }}
                    />
                )}
            </div>
        </div>
    );
};

export default WalletPage;