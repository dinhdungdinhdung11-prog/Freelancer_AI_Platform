import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';

function PublicCompanyProfile() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [company, setCompany] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPublicData = async () => {
            try {
                const response = await api.get(`companies/${id}/`);
                setCompany(response.data);
            } catch (error) {
                console.error("Lỗi khi tải hồ sơ công khai:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchPublicData();
    }, [id]);

    if (loading) return <div className="flex justify-center items-center min-h-screen font-bold text-teal-700">Đang tải hồ sơ doanh nghiệp...</div>;
    if (!company) return <div className="text-center mt-20">Không tìm thấy thông tin công ty.</div>;

    return (
        <div className="bg-slate-50 min-h-screen font-['Inter'] pb-20">
            {/* Top Bar */}
            <nav className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-50">
                <div className="max-w-5xl mx-auto flex justify-between items-center">
                    <span className="text-xl font-black text-teal-700 tracking-tight">FreelanceAI</span>
                    <button onClick={() => navigate(-1)} className="text-sm font-bold text-slate-500 hover:text-teal-600 flex items-center gap-1 transition-colors">
                        <span className="material-symbols-outlined text-base">arrow_back</span> Quay lại
                    </button>
                </div>
            </nav>

            {/* Hero Section */}
            <header className="bg-white border-b border-slate-200 pt-12 pb-8">
                <div className="max-w-5xl mx-auto px-8 flex flex-col md:flex-row items-center gap-8">
                    <div className="w-32 h-32 rounded-3xl border-4 border-slate-50 overflow-hidden shadow-xl shadow-teal-900/5 shrink-0">
                        <img
                            src={company.logo || "https://ui-avatars.com/api/?name=Company&background=006b5c&color=fff"}
                            className="w-full h-full object-cover"
                            alt="Logo"
                        />
                    </div>
                    <div className="text-center md:text-left w-full">
                        <h1 className="text-3xl font-black text-slate-900">{company.company_name}</h1>
                        <p className="text-teal-600 font-medium mt-1">{company.slogan || "Đối tác tin cậy của Freelancer"}</p>
                        <div className="flex flex-wrap justify-center md:justify-start gap-2 mt-4">
                            {company.industries?.map(ind => (
                                <span key={ind} className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                                    {ind}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-8 py-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
                {/* Cột trái (Chiếm 2/3 không gian): Giới thiệu & Công việc */}
                <div className="lg:col-span-2 space-y-12">

                    {/* Phần Giới thiệu */}
                    <section>
                        <h2 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Giới thiệu công ty</h2>
                        <p className="text-slate-700 leading-relaxed whitespace-pre-line text-lg">
                            {company.description || "Công ty chưa cập nhật mô tả chi tiết."}
                        </p>
                    </section>

                    {/* Phần: CÁC VỊ TRÍ ĐANG TUYỂN */}
                    <section>
                        <div className="flex justify-between items-center mb-6 border-b border-slate-200 pb-4">
                            <h2 className="text-xl font-black text-slate-900">Các vị trí đang tuyển</h2>
                            <span className="bg-teal-100 text-teal-800 px-3 py-1 rounded-full text-xs font-bold">
                                {/* Đếm số lượng Job, nếu không có thì để 0 */}
                                {company.jobs?.length || 0} công việc
                            </span>
                        </div>

                        <div className="space-y-4">
                            {company.jobs && company.jobs.length > 0 ? (
                                company.jobs.map(job => (
                                    <div key={job.id} className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-teal-400 hover:shadow-lg hover:shadow-teal-900/5 transition-all cursor-pointer group">
                                        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                                            <div>
                                                <h3 className="font-bold text-lg text-slate-900 group-hover:text-teal-700 transition-colors">{job.title}</h3>
                                                <div className="flex items-center gap-3 text-slate-500 text-sm mt-2">
                                                    <span className="flex items-center gap-1"><span className="material-symbols-outlined text-sm">work</span> {job.job_type || 'Dự án'}</span>
                                                    <span className="flex items-center gap-1"><span className="material-symbols-outlined text-sm">location_on</span> {job.location || 'Remote'}</span>
                                                </div>
                                            </div>
                                            <span className="font-black text-teal-700 bg-teal-50 border border-teal-100 px-4 py-2 rounded-xl whitespace-nowrap">
                                                {job.budget || 'Thỏa thuận'}
                                            </span>
                                        </div>
                                        {/* Hiển thị Skills nếu có */}
                                        {job.skills && (
                                            <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-50">
                                                {job.skills.map(skill => (
                                                    <span key={skill} className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-1 rounded-md">{skill}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300">
                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                                        <span className="material-symbols-outlined text-slate-400 text-2xl">work_off</span>
                                    </div>
                                    <p className="text-slate-500 font-medium">Hiện tại công ty chưa có tin tuyển dụng nào.</p>
                                </div>
                            )}
                        </div>
                    </section>

                </div>

                {/* Cột phải (Chiếm 1/3 không gian): Thông tin liên hệ & Mạng xã hội */}
                <div className="space-y-6">

                    {/* Card Liên hệ & Địa chỉ */}
                    <section className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                        <h2 className="text-teal-500 text-sm font-black uppercase tracking-widest mb-6">Liên hệ & Địa chỉ</h2>
                        <div className="space-y-5">
                            {/* ĐỊA CHỈ */}
                            <div className="flex items-start gap-3">
                                <span className="material-symbols-outlined text-teal-400">location_on</span>
                                <div>
                                    <p className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">Văn phòng</p>
                                    {/* Đã đổi text màu trắng thành text-slate-800 */}
                                    <p className="font-medium text-sm mt-0.5 leading-snug text-slate-800">{company.address || "Đang cập nhật"}</p>
                                </div>
                            </div>

                            {/* HOTLINE */}
                            <div className="flex items-start gap-3">
                                <span className="material-symbols-outlined text-teal-400">call</span>
                                <div>
                                    <p className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">Hotline</p>
                                    {/* Đã đổi text màu trắng thành text-slate-800 */}
                                    <p className="font-medium text-sm mt-0.5 text-slate-800">{company.phone || "Chưa có số điện thoại"}</p>
                                </div>
                            </div>

                            {/* WEBSITE */}
                            <div className="flex items-start gap-3">
                                <span className="material-symbols-outlined text-teal-400">language</span>
                                <div>
                                    <p className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">Website</p>
                                    {company.website ? (
                                        <a
                                            href={company.website}
                                            target="_blank"
                                            rel="noreferrer"
                                            /* Đã đổi text màu trắng thành text-slate-800 và thêm hover màu xanh */
                                            className="font-medium text-sm mt-0.5 text-slate-800 hover:text-teal-600 transition-colors break-all"
                                        >
                                            {company.website}
                                        </a>
                                    ) : (
                                        <p className="font-medium text-sm mt-0.5 text-slate-400">Chưa có website</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Thông tin nhanh</h3>
                        <div className="space-y-4">
                            <div className="flex justify-between border-b border-slate-50 pb-2">
                                <span className="text-slate-500 text-sm">Quy mô</span>
                                <span className="font-bold text-sm text-slate-900">{company.size}</span>
                            </div>
                            <div className="flex justify-between border-b border-slate-50 pb-2">
                                <span className="text-slate-500 text-sm">Thành lập</span>
                                <span className="font-bold text-sm text-slate-900">{company.founded_year || "---"}</span>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Mạng xã hội</h3>
                        <div className="flex gap-4">
                            {company.facebook && (
                                <a href={company.facebook} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-[#1877F2] hover:text-white transition-all shadow-sm">
                                    <span className="material-symbols-outlined">social_leaderboard</span>
                                </a>
                            )}
                            {company.linkedin && (
                                <a href={company.linkedin} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-[#0A66C2] hover:text-white transition-all shadow-sm">
                                    <span className="material-symbols-outlined">link</span>
                                </a>
                            )}
                            {company.twitter && (
                                <a href={company.twitter} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-900 hover:text-white transition-all shadow-sm">
                                    <span className="material-symbols-outlined">share</span>
                                </a>
                            )}
                            {!company.facebook && !company.linkedin && !company.twitter && (
                                <p className="text-sm text-slate-400 italic">Chưa liên kết mạng xã hội.</p>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default PublicCompanyProfile;