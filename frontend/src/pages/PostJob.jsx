import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import ClientSidebar from '../components/ClientSidebar';

function PostJob() {
    const navigate = useNavigate();
    const userId = localStorage.getItem('user_id');

    // --- 1. STATE DỮ LIỆU ---
    const [company, setCompany] = useState(null);
    const [showModal, setShowModal] = useState(false);

    // State lưu dữ liệu form (Khớp với Django Model)
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        budget: 15000000,
        is_active: true,
        // Các trường mở rộng (Hiện tại UI có, Django chưa có - có thể thêm vào Model sau)
        project_type: 'Trọn gói',
        deadline: '',
        duration: 'Dưới 1 tháng',
        headcount: 1,
        location: ''
    });

    // State quản lý mảng Kỹ năng (Tương ứng với Job Requirements)
    const [skills, setSkills] = useState(['React', 'Tailwind CSS']);
    const [skillInput, setSkillInput] = useState('');

    // --- 2. LẤY DỮ LIỆU COMPANY (Cho Sidebar & TopNav) ---
    useEffect(() => {
        const fetchCompany = async () => {
            try {
                const response = await api.get('companies/');
                const allCompanies = response.data.results || response.data;
                const myCompany = allCompanies.find(c => String(c.user) === String(userId));
                if (myCompany) setCompany(myCompany);
            } catch (error) {
                console.error("Lỗi lấy thông tin công ty:", error);
            }
        };
        if (userId) fetchCompany();
    }, [userId]);

    // --- 3. CÁC HÀM XỬ LÝ ---
    const handleLogout = (e) => {
        if (e) e.preventDefault();
        if (window.confirm("Bạn có chắc chắn muốn đăng xuất không?")) {
            localStorage.clear();
            navigate('/');
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Thêm kỹ năng khi gõ Enter
    const handleAddSkill = (e) => {
        if (e.key === 'Enter' && skillInput.trim() !== '') {
            e.preventDefault();
            if (!skills.includes(skillInput.trim())) {
                setSkills([...skills, skillInput.trim()]);
            }
            setSkillInput('');
        }
    };

    const addSuggestedSkill = (skill) => {
        if (!skills.includes(skill)) {
            setSkills([...skills, skill]);
        }
    };

    const removeSkill = (skillToRemove) => {
        setSkills(skills.filter(s => s !== skillToRemove));
    };

    // SUBMIT LÊN DJANGO
    const handleSubmit = async () => {
        // Ràng buộc dữ liệu cơ bản
        if (!formData.title || !formData.description) {
            alert("Vui lòng nhập đầy đủ Tiêu đề và Mô tả công việc!");
            return;
        }

        try {
            // Gói dữ liệu gửi lên Django
            const payload = {
                title: formData.title,
                description: formData.description,
                budget: formData.budget,
                is_active: true,
                // Ghi chú: Để lưu được mảng skills này, backend Serializer của Job 
                // cần được viết hàm create() tùy chỉnh để xử lý bảng JobRequirement.
                requirements: skills.map(s => ({ skill: s, weight: 1.0 }))
            };

            await api.post('jobs/', payload);

            // Hiển thị Modal thành công
            setShowModal(true);

            // Tự động chuyển về Dashboard sau 3 giây
            setTimeout(() => {
                setShowModal(false);
                navigate('/client');
            }, 3000);

        } catch (error) {
            console.error("Lỗi đăng tin:", error.response?.data || error.message);
            alert("Có lỗi xảy ra khi đăng tin. Vui lòng kiểm tra Console F12.");
        }
    };

    return (
        <div className="bg-surface text-on-surface antialiased min-h-screen font-body">
            {/* TopNavBar */}
            <header className="fixed top-0 w-full z-50 bg-emerald-50/70 dark:bg-slate-900/70 backdrop-blur-xl shadow-sm flex items-center justify-between px-8 py-3">
                <div className="flex items-center gap-4">
                    <span className="text-2xl font-black tracking-tighter text-emerald-700">FreelanceAI</span>
                </div>
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-4">
                        {/* Thêm onClick vào button chuông */}
                        <button onClick={() => navigate('/notifications')} className="p-2 rounded-full text-slate-600 hover:bg-emerald-100/50 transition-colors active:scale-95">
                            <span className="material-symbols-outlined">notifications</span>
                        </button>
                        {/* ĐÃ XÓA BUTTON SETTINGS Ở ĐÂY */}
                    </div>
                    <img alt="User profile" className="w-10 h-10 rounded-full object-cover ring-2 ring-primary-container" src={company?.logo || "https://lh3.googleusercontent.com/aida-public/AB6AXuDqP2VReRtLesqDPsKfb355Iz-q2O3Rg_JddVzb2FhF9UinMqe8QhGGj0WZ-V1_A2e0Bm2woQKglyvcO1DoQqaRCk63A2rLdU6RqgodvlKwByqMiuDE_T2r1ImsVy62LWWiWgaoy5N6vq1RJ-QOsWLj4Umsz_J69AfPCHaEbx4hqs_CNRS2cMw0_X89fNMGFuZ91b7tKhn5J8NUc5Gs6O_32mIedQtOdRnqL5DKCdWOm8XkuC6Q0njo1UOqrd062rxHJgLrI5m_v3Sb"} />
                </div>
            </header>

            {/* KẾ THỪA SidenNavBar */}
            <ClientSidebar companyName={company?.company_name} handleLogout={handleLogout} />

            {/* Main Content Area */}
            <main className="md:ml-64 pt-24 pb-20 px-10 min-h-screen">
                <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-10">

                    {/* Left Column: Form */}
                    <div className="flex-1">
                        <div className="flex items-center justify-between mb-10">
                            <h1 className="text-3xl font-black tracking-tight text-on-surface">Đăng tin tuyển dụng mới</h1>
                            <button className="px-6 py-2.5 rounded-full border border-outline-variant text-on-surface-variant font-semibold hover:bg-surface-container-high transition-colors">
                                Lưu bản nháp
                            </button>
                        </div>

                        <div className="space-y-12">
                            {/* Section 1: Job Title */}
                            <section className="bg-surface-container-lowest p-8 rounded-lg shadow-sm border border-slate-100">
                                <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-4">Tiêu đề công việc</label>
                                <input
                                    name="title"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    className="w-full text-2xl font-bold bg-transparent border-none focus:ring-0 placeholder:text-outline-variant p-0"
                                    placeholder="Ví dụ: Cần tuyển Senior React Developer phát triển Dashboards..."
                                    type="text"
                                />
                            </section>

                            {/* Section 2: Job Description */}
                            <section className="bg-surface-container-lowest p-8 rounded-lg shadow-sm border border-slate-100">
                                <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-4">Mô tả công việc</label>
                                <div className="min-h-[300px] border border-outline-variant/30 rounded-xl p-6 focus-within:ring-2 ring-primary/20 transition-shadow">
                                    <div className="flex gap-4 mb-4 border-b border-outline-variant/10 pb-4">
                                        <span className="material-symbols-outlined cursor-pointer text-outline hover:text-primary">format_bold</span>
                                        <span className="material-symbols-outlined cursor-pointer text-outline hover:text-primary">format_italic</span>
                                        <span className="material-symbols-outlined cursor-pointer text-outline hover:text-primary">format_list_bulleted</span>
                                    </div>
                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        className="w-full bg-transparent border-none focus:ring-0 resize-none min-h-[220px] text-on-surface leading-relaxed p-0"
                                        placeholder="Nhập mô tả chi tiết về dự án, yêu cầu kỹ thuật và quy trình làm việc..."
                                    ></textarea>
                                </div>
                            </section>

                            {/* Section 3: Required Skills */}
                            <section className="bg-surface-container-lowest p-8 rounded-lg shadow-sm border border-slate-100">
                                <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-4">Kỹ năng yêu cầu</label>
                                <div className="flex flex-wrap items-center gap-2 mb-6 p-2 border border-outline-variant/30 rounded-lg focus-within:ring-2 ring-primary/20">
                                    {skills.map(skill => (
                                        <span key={skill} className="inline-flex items-center gap-1 px-4 py-1.5 bg-primary-container text-on-primary-container rounded-full text-sm font-semibold">
                                            {skill}
                                            <button onClick={() => removeSkill(skill)} className="material-symbols-outlined text-xs hover:text-red-500">close</button>
                                        </span>
                                    ))}
                                    <input
                                        value={skillInput}
                                        onChange={(e) => setSkillInput(e.target.value)}
                                        onKeyDown={handleAddSkill}
                                        className="bg-transparent border-none focus:ring-0 text-sm flex-1 min-w-[150px]"
                                        placeholder="Gõ kỹ năng và nhấn Enter..."
                                        type="text"
                                    />
                                </div>
                                <div className="p-4 bg-surface-container-low rounded-xl border border-primary/10">
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                                        <span className="text-xs font-bold text-primary">GỢI Ý TỪ AI</span>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {['Node.js', 'TypeScript', 'Next.js', 'Django', 'UI Design'].map(s => (
                                            <button key={s} onClick={() => addSuggestedSkill(s)} type="button" className="px-3 py-1 bg-white border border-outline-variant/20 rounded-full text-xs font-medium hover:border-primary hover:text-primary transition-colors">
                                                + {s}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </section>

                            {/* Section 4: Budget */}
                            <section className="bg-surface-container-lowest p-8 rounded-lg shadow-sm border border-slate-100 space-y-10">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-6">Ngân sách dự kiến (VND)</label>
                                    <div className="flex items-center gap-4">
                                        <input
                                            name="budget"
                                            value={formData.budget}
                                            onChange={handleInputChange}
                                            className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg font-bold text-lg px-6 py-4"
                                            type="number"
                                        />
                                        <span className="text-lg font-bold text-outline uppercase">VNĐ</span>
                                    </div>
                                </div>
                            </section>
                        </div>

                        {/* Footer Action Bar */}
                        <div className="mt-16 flex items-center gap-4">
                            <button
                                onClick={handleSubmit}
                                className="flex-1 py-4 rounded-full bg-primary text-white font-black text-lg shadow-lg shadow-primary/30 hover:bg-teal-800 hover:scale-[1.02] active:scale-95 transition-all"
                            >
                                Đăng tin ngay
                            </button>
                            <button className="px-8 py-4 rounded-full bg-secondary-container text-on-secondary-container font-bold hover:bg-secondary-container/80 transition-all">
                                Xem trước mô phỏng
                            </button>
                        </div>
                    </div>

                    {/* Right Column: AI Helper Sidebar */}
                    <aside className="w-full lg:w-80 hidden lg:block">
                        <div className="sticky top-24 space-y-6">
                            {/* Match Simulation */}
                            <div className="bg-on-surface text-surface rounded-lg p-6 shadow-xl relative overflow-hidden">
                                <div className="relative z-10">
                                    <h3 className="text-sm font-bold opacity-80 mb-1">Match Simulation Preview</h3>
                                    <div className="flex items-end gap-2 mb-6">
                                        <span className="text-4xl font-black text-primary-fixed">15</span>
                                        <span className="text-xs font-bold mb-1 opacity-80 text-surface-variant">ứng viên tiềm năng</span>
                                    </div>
                                    <div className="space-y-3 mb-6">
                                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-80">
                                            <span>Độ khớp hệ thống</span>
                                            <span className="text-primary-fixed">85%</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
                                            <div className="h-full bg-primary-fixed" style={{ width: '85%' }}></div>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex -space-x-2">
                                            <img className="w-8 h-8 rounded-full border-2 border-on-surface object-cover" alt="FL 1" src="https://ui-avatars.com/api/?name=A&background=random" />
                                            <img className="w-8 h-8 rounded-full border-2 border-on-surface object-cover" alt="FL 2" src="https://ui-avatars.com/api/?name=B&background=random" />
                                            <img className="w-8 h-8 rounded-full border-2 border-on-surface object-cover" alt="FL 3" src="https://ui-avatars.com/api/?name=C&background=random" />
                                            <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-[10px] font-black border-2 border-on-surface">+12</div>
                                        </div>
                                        <span className="material-symbols-outlined text-primary-fixed">trending_up</span>
                                    </div>
                                </div>
                            </div>

                            {/* Quick Tips */}
                            <div className="p-6 bg-surface-container-lowest rounded-lg shadow-sm border border-slate-100">
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-outline mb-4">Tips từ hệ thống</h4>
                                <ul className="space-y-4">
                                    <li className="flex gap-3">
                                        <span className="material-symbols-outlined text-primary text-lg">verified</span>
                                        <p className="text-xs text-on-surface-variant leading-relaxed">Tiêu đề rõ ràng giúp tăng <span className="font-bold">40%</span> tỷ lệ click.</p>
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="material-symbols-outlined text-primary text-lg">bolt</span>
                                        <p className="text-xs text-on-surface-variant leading-relaxed">Đưa ra ngân sách cụ thể giúp thu hút đúng nhân tài.</p>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </aside>
                </div>
            </main>

            {/* SUCCESS MODAL */}
            {showModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-on-surface/40 backdrop-blur-sm">
                    <div className="bg-white rounded-lg p-10 max-w-sm text-center shadow-2xl animate-fade-in-up">
                        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                            <span className="material-symbols-outlined text-4xl text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                        </div>
                        <h2 className="text-2xl font-black text-on-surface mb-2">Đăng tin thành công!</h2>
                        <p className="text-on-surface-variant text-sm mb-8 leading-relaxed">Hệ thống đang quét các hồ sơ phù hợp. Bạn đang được chuyển về trang chủ...</p>
                        <button onClick={() => navigate('/client')} className="w-full py-3 bg-primary text-white font-bold rounded-full hover:bg-teal-800 transition-colors">
                            Về trang chủ ngay
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default PostJob;