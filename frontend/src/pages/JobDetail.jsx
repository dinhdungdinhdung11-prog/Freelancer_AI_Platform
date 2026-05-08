import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api';
import FreelancerSidebar from '../components/FreelancerSidebar';
import FreelancerTopNav from '../components/FreelancerTopNav';

const JobDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [job, setJob] = useState(null);
    const [loading, setLoading] = useState(true);
    const [applying, setApplying] = useState(false);
    const [freelancerProfile, setFreelancerProfile] = useState(null);
    const [applications, setApplications] = useState([]);

    useEffect(() => {
        fetchJobDetail();
        fetchProfile();
        fetchApplications();
    }, [id]);

    const fetchApplications = async () => {
        try {
            const res = await api.get('applications/');
            setApplications(res.data.results || res.data);
        } catch (err) {
            console.error("Lỗi khi tải đơn ứng tuyển", err);
        }
    };

    const fetchProfile = async () => {
        try {
            const userId = sessionStorage.getItem('user_id');
            const response = await api.get('freelancers/');
            const allProfiles = response.data.results || response.data;
            const myProfile = allProfiles.find(p => String(p.user) === String(userId));
            setFreelancerProfile(myProfile);
        } catch (error) {
            console.error('Error fetching profile:', error);
        }
    };

    const fetchJobDetail = async () => {
        try {
            const response = await api.get(`jobs/${id}/`);
            setJob(response.data);
        } catch (error) {
            console.error('Error fetching job detail:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = (e) => {
        if (e) e.preventDefault();
        if (window.confirm("Bạn có chắc chắn muốn đăng xuất không?")) {
            sessionStorage.clear();
            localStorage.clear();
            navigate('/login');
        }
    };

    const handleApply = async () => {
        if (!freelancerProfile) {
            alert("Vui lòng hoàn thiện hồ sơ Freelancer của bạn trước khi ứng tuyển!");
            return;
        }

        if (!window.confirm("Bạn có chắc chắn muốn ứng tuyển vào công việc này?")) return;

        setApplying(true);
        try {
            const response = await api.post(`jobs/${id}/calculate_match/`, {
                freelancer_id: freelancerProfile.id
            });

            // Cập nhật state ngay lập tức
            const newApp = {
                job: id,
                status: 'pending',
                matching_score: response.data.matching_score
            };
            setApplications(prev => [newApp, ...prev]);

            alert(`Ứng tuyển thành công! Độ khớp AI (AI Match Score) của bạn là: ${response.data.matching_score}%`);
            // Có thể bỏ navigate để người dùng thấy trạng thái thay đổi ngay tại trang
            // navigate('/freelancer'); 
        } catch (error) {
            console.error('Error applying:', error);
            alert("Ứng tuyển thất bại. Có thể bạn đã ứng tuyển công việc này rồi.");
        } finally {
            setApplying(false);
        }
    };

    const matchScore = job?.matching_score || 0;

    const getMatchDetails = (score) => {
        if (score >= 61) return {
            color: 'from-emerald-50 to-white',
            textColor: 'text-emerald-800',
            accentColor: 'text-emerald-600',
            borderColor: 'border-emerald-500',
            label: 'Phù hợp cao',
            comment: 'Tuyệt vời! Kỹ năng và kinh nghiệm của bạn rất sát với yêu cầu dự án. Bạn là ứng viên tiềm năng hàng đầu!'
        };
        if (score >= 31) return {
            color: 'from-orange-50 to-white',
            textColor: 'text-orange-900',
            accentColor: 'text-orange-600',
            borderColor: 'border-orange-500',
            label: 'Khá phù hợp',
            comment: `Khá phù hợp! Bạn có nền tảng tốt. Hãy đảm bảo CV của bạn thể hiện rõ các kỹ năng yêu cầu.`
        };
        return {
            color: 'from-rose-50 to-white',
            textColor: 'text-rose-900',
            accentColor: 'text-rose-600',
            borderColor: 'border-rose-500',
            label: 'Phù hợp thấp',
            comment: `Mức độ phù hợp thấp. Hãy cân nhắc cập nhật thêm kỹ năng vào hồ sơ của bạn.`
        };
    };

    const analysis = getMatchDetails(matchScore);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
        </div>
    );

    if (!job) return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Không tìm thấy công việc này</h2>
            <Link to="/find-jobs" className="text-emerald-600 font-semibold hover:underline">Quay lại tìm việc</Link>
        </div>
    );

    return (
        <div className="bg-[#f8fafc] min-h-screen font-body text-slate-900 selection:bg-emerald-100 selection:text-emerald-900 antialiased flex">
            <FreelancerSidebar profile={freelancerProfile} handleLogout={handleLogout} />
            <div className="flex-1 flex flex-col min-h-screen md:pl-64">
                <FreelancerTopNav profile={freelancerProfile} username="Freelancer" notifications={[]} />

                {/* Breadcrumbs */}
                <div className="pt-24 px-8 max-w-[1400px] mx-auto">
                    <nav className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-6">
                        <Link to="/find-jobs" className="hover:text-emerald-600 transition-colors">Việc làm</Link>
                        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                        <span className="text-slate-400">{job.project_type || 'Chi tiết công việc'}</span>
                        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                        <span className="text-emerald-600 font-bold truncate max-w-[200px] md:max-w-none">{job.title}</span>
                    </nav>
                </div>

                <main className="pb-20 px-4 md:px-8 max-w-[1400px] mx-auto flex flex-col lg:flex-row gap-8 md:pl-64">
                    {/* Left Column: Job Details */}
                    <div className="flex-1 space-y-6">
                        {/* Header Card */}
                        <article className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 relative overflow-hidden">
                            {/* AI Match Badge */}
                            <div className={`absolute top-0 right-0 px-6 py-2 rounded-bl-3xl font-bold flex items-center gap-2 transition-all shadow-md text-white ${matchScore >= 61 ? 'bg-emerald-500 shadow-emerald-500/20' :
                                    matchScore >= 31 ? 'bg-orange-500 shadow-orange-500/20' :
                                        'bg-rose-500 shadow-rose-500/20'
                                }`}>
                                <span className="material-symbols-outlined text-sm animate-pulse">auto_awesome</span>
                                {matchScore}% Match
                            </div>

                            <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-4">
                                        <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold uppercase tracking-wider border border-emerald-100">
                                            {job.project_type || 'Project'}
                                        </span>
                                        <span className="flex items-center gap-1 text-slate-400 text-xs font-medium">
                                            <span className="material-symbols-outlined text-sm">schedule</span>
                                            Đăng {new Date(job.created_at).toLocaleDateString('vi-VN')}
                                        </span>
                                    </div>
                                    <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-4 leading-tight">
                                        {job.title}
                                    </h1>
                                    <div className="flex flex-wrap items-center gap-6 text-slate-600">
                                        <div className="flex items-center gap-2">
                                            <span className="material-symbols-outlined text-emerald-600">payments</span>
                                            <span className="font-bold text-slate-900 text-lg">{formatCurrency(job.budget)}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="material-symbols-outlined text-slate-400">location_on</span>
                                            <span className="text-sm font-medium">{job.location || 'Remote'}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="material-symbols-outlined text-slate-400">hourglass_empty</span>
                                            <span className="text-sm font-medium">{job.duration || 'Liên hệ'}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="w-full md:w-auto flex flex-col gap-3">
                                    {(() => {
                                        const application = applications.find(app => String(app.job) === String(id) && String(app.status).toLowerCase() !== 'rejected');
                                        const isApplied = !!application;
                                        const isAccepted = String(application?.status || '').toLowerCase() === 'accepted';

                                        if (isAccepted) {
                                            return (
                                                <button
                                                    disabled
                                                    className="px-8 py-4 bg-slate-400 text-white rounded-xl font-bold text-lg shadow-lg opacity-80 cursor-not-allowed flex items-center justify-center gap-2"
                                                >
                                                    <span className="material-symbols-outlined">verified</span>
                                                    Đã được nhận
                                                </button>
                                            );
                                        }

                                        if (isApplied) {
                                            return (
                                                <button
                                                    disabled
                                                    className="px-8 py-4 bg-amber-400 text-white rounded-xl font-bold text-lg shadow-lg opacity-80 cursor-not-allowed flex items-center justify-center gap-2"
                                                >
                                                    <span className="material-symbols-outlined">schedule</span>
                                                    Đã ứng tuyển
                                                </button>
                                            );
                                        }

                                        return (
                                            <button
                                                onClick={handleApply}
                                                disabled={applying}
                                                className="px-8 py-4 bg-emerald-600 text-white rounded-xl font-bold text-lg shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                                            >
                                                <span className="material-symbols-outlined">bolt</span>
                                                {applying ? 'Đang gửi...' : 'Ứng tuyển ngay'}
                                            </button>
                                        );
                                    })()}
                                    <button className="px-8 py-3 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2">
                                        <span className="material-symbols-outlined text-lg">favorite</span>
                                        Lưu tin này
                                    </button>
                                </div>
                            </div>

                            {/* Matching Analysis Alert */}
                            <div className={`mt-10 p-5 bg-gradient-to-br ${analysis.color} rounded-2xl ${analysis.textColor} relative overflow-hidden transition-all duration-500 border ${analysis.borderColor}/20`}>
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <span className="material-symbols-outlined text-8xl">auto_awesome</span>
                                </div>
                                <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
                                    <div className="text-center md:text-left">
                                        <h3 className={`text-xl font-black mb-1 flex items-center justify-center md:justify-start gap-2 ${analysis.accentColor}`}>
                                            <span className="material-symbols-outlined">verified</span>
                                            AI Matcher Analysis
                                        </h3>
                                        <p className={`text-base font-bold opacity-100 leading-relaxed max-w-xl ${analysis.textColor}`}>
                                            {analysis.comment}
                                        </p>
                                    </div>
                                    <div className="ml-auto flex items-center gap-4">
                                        <div className={`w-20 h-20 rounded-full border-4 ${analysis.borderColor}/30 flex items-center justify-center relative shadow-inner`}>
                                            <span className={`text-2xl font-black italic ${analysis.textColor}`}>{matchScore}%</span>
                                            <div className={`absolute inset-[-4px] border-4 ${analysis.borderColor} rounded-full border-t-transparent animate-spin-slow`}></div>
                                        </div>
                                        <div className={`text-sm font-black uppercase tracking-widest ${analysis.accentColor} drop-shadow-sm`}>{analysis.label}</div>
                                    </div>
                                </div>
                            </div>
                        </article>

                        {/* Job Content Card */}
                        <article className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-12">
                            {/* Summary Section */}
                            <section>
                                <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                                    <span className="w-2 h-8 bg-emerald-600 rounded-full"></span>
                                    Mô tả công việc
                                </h2>
                                <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed whitespace-pre-wrap">
                                    {job.description}
                                </div>
                            </section>

                            {/* Requirements Section */}
                            <section>
                                <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                                    <span className="w-2 h-8 bg-emerald-600 rounded-full"></span>
                                    Kỹ năng & Yêu cầu
                                </h2>
                                <div className="flex flex-wrap gap-3 mb-8">
                                    {job.requirements && job.requirements.map((req, idx) => (
                                        <div key={idx} className="flex items-center gap-2 px-5 py-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                                            <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                                            <span className="text-sm font-bold text-slate-700">{req.skill}</span>
                                            <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded font-black">X {req.weight}</span>
                                        </div>
                                    ))}
                                </div>
                                <div className="space-y-4">
                                    <div className="flex gap-4 p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                                        <span className="material-symbols-outlined text-amber-600">tips_and_updates</span>
                                        <p className="text-sm text-amber-900 leading-relaxed">
                                            <span className="font-bold">Hệ thống gợi ý:</span> Công việc này ưu tiên những ứng viên có ít nhất 2 năm kinh nghiệm với dự án thực tế. Hãy đảm bảo CV của bạn có đủ thông tin này.
                                        </p>
                                    </div>
                                </div>
                            </section>

                            {/* Why you'll love us */}
                            <section>
                                <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                                    <span className="w-2 h-8 bg-emerald-600 rounded-full"></span>
                                    Quyền lợi dành cho bạn
                                </h2>
                                <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {[
                                        'Mức lương cạnh tranh và thưởng theo dự án',
                                        'Làm việc cùng đội ngũ chuyên gia giàu kinh nghiệm',
                                        'Cơ hội tiếp cận các dự án AI quy mô lớn',
                                        'Thời gian làm việc linh hoạt, ưu tiên Remote',
                                        'Sử dụng các công cụ AI cao cấp trả phí từ nền tảng',
                                        'Tham gia các buổi workshop chuyên môn định kỳ'
                                    ].map((item, idx) => (
                                        <li key={idx} className="flex gap-3">
                                            <span className="material-symbols-outlined text-emerald-500">check_circle</span>
                                            <span className="text-sm text-slate-600 font-medium">{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </section>

                            <hr className="border-slate-100" />

                            {/* Similar Jobs Hint */}
                            <section>
                                <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                                    <span className="w-2 h-8 bg-emerald-600 rounded-full"></span>
                                    Việc làm tương tự cho bạn
                                </h2>
                                <div className="space-y-4">
                                    <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center py-10">
                                        <span className="material-symbols-outlined text-slate-300 text-4xl mb-2">find_in_page</span>
                                        <p className="text-sm text-slate-400">Đang tìm kiếm các công việc có kỹ năng tương tự...</p>
                                    </div>
                                </div>
                            </section>
                        </article>

                        {/* Footer Apply Hint */}
                        <div className="flex items-center justify-between p-8 bg-emerald-50 rounded-2xl border border-emerald-100">
                            <div>
                                <h4 className="font-bold text-emerald-900">Sẵn sàng để bắt đầu chưa?</h4>
                                <p className="text-xs text-emerald-700">Ứng tuyển ngay hôm nay để không bỏ lỡ cơ hội này.</p>
                            </div>
                            <button
                                onClick={handleApply}
                                disabled={applying}
                                className="px-8 py-3 bg-emerald-600 text-white rounded-full font-bold hover:bg-emerald-700 transition-colors shadow-md"
                            >
                                Ứng tuyển nhanh
                            </button>
                        </div>
                    </div>

                    {/* Right Column: Company & Sidebar */}
                    <aside className="w-full lg:w-96 space-y-6">
                        {/* Company Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden sticky top-24">
                            <div className="h-24 bg-gradient-to-r from-emerald-100 to-teal-100 p-6 flex justify-end">
                                <span className="material-symbols-outlined text-emerald-400 text-4xl opacity-30">business</span>
                            </div>
                            <div className="px-8 pb-8 -mt-10">
                                <div className="w-20 h-20 bg-white rounded-2xl shadow-md border border-slate-100 p-3 mb-4 relative overflow-hidden group">
                                    <img
                                        src={job.company?.logo || "https://lh3.googleusercontent.com/a/default-user"}
                                        alt="Company Logo"
                                        className="w-full h-full object-contain"
                                    />
                                </div>
                                <h3 className="text-xl font-black text-slate-900 mb-2 truncate group-hover:text-emerald-600 transition-colors">
                                    {job.company?.company_name || 'Nhà tuyển dụng ẩn danh'}
                                </h3>
                                <p className="text-xs text-slate-500 font-medium mb-6 line-clamp-3 leading-relaxed">
                                    {job.company?.description || 'Công ty chưa có mô tả chi tiết tại thời điểm hiện tại.'}
                                </p>

                                <div className="space-y-4 pt-6 border-t border-slate-100">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Quy mô</span>
                                        <span className="text-sm font-bold text-slate-700">{job.company?.size || '11-50'} nhân viên</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Website</span>
                                        <a href={job.company?.website} target="_blank" rel="noreferrer" className="text-sm font-bold text-emerald-600 hover:underline">Truy cập</a>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Thành lập</span>
                                        <span className="text-sm font-bold text-slate-700">{job.company?.founded_year || '2020'}</span>
                                    </div>
                                </div>

                                <button onClick={() => navigate(`/public-profile/${job.company?.id}`)} className="w-full mt-8 py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors">
                                    Xem hồ sơ công ty
                                    <span className="material-symbols-outlined text-sm">open_in_new</span>
                                </button>
                                <button onClick={() => navigate(`/chat?user_id=${job.company?.user}`)} className="w-full mt-3 py-3 border border-slate-200 text-slate-700 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors">
                                    Nhắn tin trực tiếp
                                    <span className="material-symbols-outlined text-sm">chat</span>
                                </button>
                            </div>
                        </div>

                        {/* Quick Jobs Stats/Related */}
                        <div className="p-8 bg-white rounded-2xl shadow-sm border border-slate-200">
                            <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 mb-6">Thông tin bổ sung</h4>
                            <div className="space-y-6">
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                                        <span className="material-symbols-outlined">event_available</span>
                                    </div>
                                    <div>
                                        <span className="text-xs font-bold block text-slate-400 uppercase tracking-wider">Hạn ứng tuyển</span>
                                        <span className="text-sm font-black text-slate-800">{job.deadline ? new Date(job.deadline).toLocaleDateString('vi-VN') : 'Liên hệ'}</span>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                                        <span className="material-symbols-outlined">verified</span>
                                    </div>
                                    <div>
                                        <span className="text-xs font-bold block text-slate-400 uppercase tracking-wider">Trạng thái</span>
                                        <span className="text-sm font-black text-emerald-600">Đang tuyển (Active)</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>
                </main>
            </div>
        </div>
    );
};

export default JobDetail;
