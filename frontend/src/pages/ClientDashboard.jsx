import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ClientSidebar from '../components/ClientSidebar';
import ClientTopNav from '../components/ClientTopNav';
import ReviewModal from '../components/ReviewModal';
import api from '../api';

function ClientDashboard() {
    const { t, i18n } = useTranslation();
    const [company, setCompany] = useState(null);
    const [jobs, setJobs] = useState([]);
    const [freelancers, setFreelancers] = useState([]);
    const [applications, setApplications] = useState([]); // THÊM STATE
    const [loading, setLoading] = useState(true);

    const [reviewModal, setReviewModal] = useState({
        isOpen: false,
        job: null,
        revieweeId: null,
        revieweeName: ''
    });

    const navigate = useNavigate();
    const userId = sessionStorage.getItem('user_id');

    // --- LOGIC ĐĂNG XUẤT CÓ XÁC NHẬN ---
    const handleLogout = (e) => {
        if (e) e.preventDefault();
        const isConfirm = window.confirm(t('common.logoutConfirm') || "Bạn có chắc chắn muốn đăng xuất không?");
        if (isConfirm) {
            sessionStorage.clear();
            navigate('/');
        }
    };

    // --- LOGIC LẤY DỮ LIỆU THẬT TỪ BACKEND ---
    useEffect(() => {
        const fetchClientData = async () => {
            try {
                const [companyRes, jobsRes, freelancersRes, appsRes] = await Promise.all([
                    api.get('companies/'),
                    api.get('jobs/'),
                    api.get('freelancers/'),
                    api.get('applications/')
                ]);

                // Tìm Profile công ty
                const allCompanies = companyRes.data.results || companyRes.data;
                const myCompany = allCompanies.find(c => String(c.user) === String(userId));

                if (myCompany) {
                    setCompany(myCompany);

                    // --- BỘ LỌC Ở ĐÂY ---
                    const allJobs = jobsRes.data.results || jobsRes.data;
                    const clientJobs = allJobs.filter(job => {
                        const jobClientId = typeof job.client === 'object' ? job.client?.id : job.client;
                        return String(jobClientId) === String(myCompany.id);
                    });

                    const sortedJobs = clientJobs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                    setJobs(sortedJobs); // Đã lọc và sắp xếp mới nhất lên đầu
                } else {
                    // Nếu chưa có Profile công ty -> Chắc chắn chưa có Job nào
                    setJobs([]);
                }

                // Lấy danh sách Freelancer và Applications
                setFreelancers(freelancersRes.data.results || freelancersRes.data);
                setApplications(appsRes.data.results || appsRes.data);
            } catch (error) {
                console.error("Lỗi tải dữ liệu Client:", error);
            } finally {
                setLoading(false);
            }
        };

        if (userId) fetchClientData();
        else setLoading(false);
    }, [userId]);

    if (loading) return <div className="flex items-center justify-center min-h-screen font-bold text-teal-700">{t('clientDashboard.loadingDashboard') || "Đang tải trang quản trị..."}</div>;

    return (
        <div className="bg-surface font-body text-on-surface antialiased min-h-screen">
            <ClientTopNav company={company} username={sessionStorage.getItem('username')} notifications={[]} />


            {/* SideNavBar Shell */}
            <ClientSidebar companyName={company?.company_name} handleLogout={handleLogout} />

            {/* Main Content Canvas */}
            <main className="md:ml-64 pt-24 pb-20 px-10 min-h-screen">
                <div className="grid grid-cols-12 gap-10">

                    {/* Left Column: Welcome & Stats */}
                    <div className="col-span-12 lg:col-span-3 flex flex-col gap-8">
                        <header>
                            <h1 className="text-3xl font-extrabold tracking-tight text-on-surface mb-1">
                                {t('clientDashboard.welcome') || "Chào mừng,"} {company?.company_name || t('clientDashboard.valuedClient') || "Quý đối tác"}
                            </h1>
                            <p className="text-on-surface-variant body-lg">{t('clientDashboard.overview') || "Đây là tổng quan dự án của bạn."}</p>
                        </header>
                        <div className="grid grid-cols-1 gap-4">
                            <div className="bg-surface-container-lowest p-6 rounded-lg shadow-sm border-l-4 border-primary">
                                <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">{t('clientDashboard.activeJobs') || "Công việc đang tuyển"}</span>
                                <div className="flex items-baseline gap-2 mt-2">
                                    <span className="text-3xl font-black text-on-surface">{jobs.length}</span>
                                    <span className="text-primary text-xs font-medium">{t('clientDashboard.liveNow') || "đang bật"}</span>
                                </div>
                            </div>
                            <div className="bg-surface-container-lowest p-6 rounded-lg shadow-sm border-l-4 border-secondary">
                                <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">{t('clientDashboard.totalSpent') || "Tổng chi trả"}</span>
                                <div className="flex items-baseline gap-2 mt-2">
                                    <span className="text-3xl font-black text-on-surface">120M</span>
                                    <span className="text-secondary text-xs font-medium">{t('clientDashboard.vnd') || "VNĐ"}</span>
                                </div>
                            </div>
                            <div className="bg-surface-container-lowest p-6 rounded-lg shadow-sm border-l-4 border-tertiary-container">
                                <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">{t('clientDashboard.avgMatch') || "Độ phù hợp TB"}</span>
                                <div className="flex items-baseline gap-2 mt-2">
                                    <span className="text-3xl font-black text-on-surface">88%</span>
                                    <span className="text-tertiary text-xs font-medium">+5% pts</span>
                                </div>
                            </div>
                            <div className="bg-surface-container-lowest p-6 rounded-lg shadow-sm border-l-4 border-primary-container">
                                <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">{t('clientDashboard.newApps') || "Ứng tuyển mới"}</span>
                                <div className="flex items-baseline gap-2 mt-2">
                                    <span className="text-3xl font-black text-on-surface">12</span>
                                    <span className="text-primary-container text-xs font-medium">{t('clientDashboard.last24h') || "24h qua"}</span>
                                </div>
                            </div>
                        </div>

                        <section className="mt-4 bg-surface-container-low p-6 rounded-lg">
                            <h3 className="text-sm font-bold uppercase tracking-tighter mb-4 text-on-surface-variant">{t('clientDashboard.quickActions') || "Thao tác nhanh"}</h3>
                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={() => navigate('/post-job')}
                                    className="flex items-center gap-3 p-4 bg-gradient-to-r from-primary to-primary-container text-white rounded-full font-semibold shadow-md active:scale-95 transition-all"
                                >
                                    <span className="material-symbols-outlined">add</span> {t('clientDashboard.postNewJob') || "Đăng tin tuyển dụng"}
                                </button>
                                <button className="flex items-center gap-3 p-4 bg-secondary-container text-on-secondary-container rounded-full font-semibold active:scale-95 transition-all">
                                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>visibility</span> {t('clientDashboard.reviewApps') || "Duyệt hồ sơ"}
                                </button>
                                <button className="flex items-center gap-3 p-4 bg-surface-container-lowest text-primary rounded-full font-semibold border border-primary/10 active:scale-95 transition-all">
                                    <span className="material-symbols-outlined">search</span> {t('clientDashboard.viewTalent') || "Tìm nhân tài"}
                                </button>
                            </div>
                        </section>
                    </div>

                    {/* Center Column: Active Postings & Pending Reviews */}
                    <div className="col-span-12 lg:col-span-6 space-y-12">
                         <section>
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-2xl font-black text-on-surface">{t('clientDashboard.activePostings') || "Tin tuyển dụng đang hoạt động"}</h2>
                                <a className="text-primary font-bold text-sm flex items-center gap-1 hover:underline" href="#">
                                    {t('clientDashboard.viewAll') || "Xem tất cả"} <span className="material-symbols-outlined text-sm">arrow_forward</span>
                                </a>
                            </div>
                            <div className="grid grid-cols-1 gap-6">
                                {jobs.length > 0 ? jobs.slice(0, 3).map((job) => (
                                    <div key={job.id} className="bg-surface-container-lowest p-8 rounded-lg shadow-sm hover:shadow-md transition-shadow group">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <h3 className="text-xl font-bold group-hover:text-primary transition-colors">{job.title}</h3>
                                                <div className="flex gap-2 mt-2">
                                                    <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-tight">Active</span>
                                                    <span className="bg-surface-container-high text-on-surface-variant px-3 py-1 rounded-full text-xs font-medium">{job.category || 'IT'}</span>
                                                </div>
                                            </div>
                                             <div className="bg-primary/5 p-3 rounded-xl text-center min-w-[80px]">
                                                <p className="text-[10px] font-bold text-primary uppercase">{t('clientDashboard.avgMatch') || "Match TB"}</p>
                                                <p className="text-xl font-black text-primary">85%</p>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-3 gap-4 border-t border-surface-container-low pt-6">
                                            <div>
                                                <p className="text-xs text-on-surface-variant font-medium">{t('clientDashboard.budget') || "Ngân sách"}</p>
                                                <p className="text-base font-bold text-on-surface">{Number(job.budget).toLocaleString('vi-VN')} {t('clientDashboard.vnd') || "VNĐ"}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-on-surface-variant font-medium">{t('clientDashboard.applicants') || "Hồ sơ"}</p>
                                                <p className="text-base font-bold text-on-surface">{job.application_count || 0} {t('clientDashboard.applicantsCount') || "Ứng viên"}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-on-surface-variant font-medium">{t('clientDashboard.postDate') || "Ngày đăng"}</p>
                                                <p className="text-base font-bold text-on-surface">{new Date(job.created_at || Date.now()).toLocaleDateString(t('common.locale') || 'vi-VN')}</p>
                                            </div>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="bg-white p-10 rounded-lg border-2 border-dashed border-slate-200 text-center text-slate-400">
                                        {t('clientDashboard.noJobs') || "Chưa có tin tuyển dụng nào."}
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* PROJECTS TO REVIEW SECTION */}
                        <section>
                            <h2 className="text-2xl font-black text-on-surface mb-6 flex items-center gap-2">
                                <span className="material-symbols-outlined text-amber-500">star</span>
                                {t('clientDashboard.evaluateFreelancer') || "Đánh giá Freelancer"}
                            </h2>
                            <div className="space-y-4">
                                {applications.filter(app => app.status === 'Accepted' && jobs.some(j => j.id === app.job)).length > 0 ? (
                                    applications.filter(app => app.status === 'Accepted' && jobs.some(j => j.id === app.job)).map(app => {
                                        const jobObj = jobs.find(j => j.id === app.job);
                                        return (
                                            <div key={app.id} className="bg-white p-6 rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
                                                <div className="flex items-center gap-4">
                                                    <img src={app.freelancer_info?.avatar || "https://lh3.googleusercontent.com/a/default-user"} className="w-12 h-12 rounded-full object-cover" />
                                                    <div>
                                                        <h4 className="font-bold text-slate-800">{app.freelancer_info?.full_name}</h4>
                                                        <p className="text-xs text-slate-500">{t('common.projectLabel') || "Dự án"}: {jobObj?.title}</p>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => setReviewModal({
                                                        isOpen: true,
                                                        job: jobObj,
                                                        revieweeId: app.freelancer_info?.user,
                                                        revieweeName: app.freelancer_info?.full_name
                                                    })}
                                                    className="px-6 py-2 bg-amber-100 text-amber-700 font-bold rounded-full text-xs hover:bg-amber-200 transition-all"
                                                >
                                                    {t('clientDashboard.evaluateNow') || "Đánh giá ngay"}
                                                </button>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <p className="text-sm text-slate-400 italic">{t('clientDashboard.noReviews') || "Chưa có dự án nào cần đánh giá."}</p>
                                )}
                            </div>
                        </section>

                        {/* Recent Activity Feed */}
                         <section className="mt-12">
                            <h2 className="text-2xl font-black text-on-surface mb-6">{t('clientDashboard.recentActivity') || "Hoạt động gần đây"}</h2>
                            <div className="bg-surface-container-low rounded-lg p-6 flex flex-col gap-6">
                                <div className="flex gap-4">
                                    <div className="bg-primary/20 w-10 h-10 rounded-full flex items-center justify-center shrink-0">
                                        <span className="material-symbols-outlined text-primary text-xl">person_add</span>
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold">Minh Dang applied for <span className="text-primary font-bold">Python AI Integration Expert</span></p>
                                        <p className="text-xs text-on-surface-variant mt-1">2 hours ago</p>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>

                    {/* Right Column: AI Recommendations - ĐÃ GẮN DỮ LIỆU THẬT */}
                    <div className="col-span-12 lg:col-span-3">
                        <div className="bg-surface-container-low p-6 rounded-lg h-full">
                             <div className="flex items-center gap-2 mb-8">
                                <span className="material-symbols-outlined text-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                                <h2 className="text-lg font-black text-on-surface leading-tight uppercase tracking-tight">{t('clientDashboard.topAiRecommended') || "Nhân tài AI gợi ý"}</h2>
                            </div>

                            {/* KIỂM TRA LOGIC: CÓ JOB THÌ HIỆN AI MATCH, KHÔNG CÓ THÌ KÊU GỌI ĐĂNG TIN */}
                            {jobs && jobs.length > 0 ? (
                                <>
                                    <div className="flex flex-col gap-4">
                                        {freelancers.length > 0 ? (
                                            freelancers.slice(0, 3).map((fl, index) => {
                                                const mockMatchScore = 98 - (index * 4);
                                                return (
                                                    <div key={fl.id} className="bg-surface-container-lowest p-5 rounded-lg border border-outline-variant/10 hover:border-primary/30 transition-colors">
                                                        <div className="flex justify-between items-center mb-4">
                                                            <img
                                                                alt={fl.full_name || "Avatar"}
                                                                className="w-12 h-12 object-cover rounded-full ring-2 ring-primary-container ring-offset-2"
                                                                src={fl.avatar || `https://ui-avatars.com/api/?name=${fl.full_name || 'F'}&background=68fadd&color=00201a`}
                                                            />
                                                            <div className={`text-white text-[10px] font-black px-2 py-1 rounded shadow-sm transition-all ${mockMatchScore >= 61 ? 'bg-emerald-500 shadow-emerald-500/10' :
                                                                    mockMatchScore >= 31 ? 'bg-orange-500 shadow-orange-500/10' :
                                                                        'bg-rose-500 shadow-rose-500/10'
                                                                }`}>
                                                                {mockMatchScore}% {t('clientDashboard.match') || "MATCH"}
                                                            </div>
                                                        </div>
                                                         <h4 className="font-bold text-on-surface">{fl.full_name || t('clientDashboard.newFreelancer') || "Nhân tài mới"}</h4>
                                                         <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-3">
                                                            {fl.professional_title || t('clientDashboard.expertLabel') || "Chuyên gia AI"}
                                                         </p>

                                                        <div className="flex flex-wrap gap-1 mb-4">
                                                            {fl.skills && fl.skills.length > 0 ? (
                                                                fl.skills.slice(0, 3).map((skill, idx) => (
                                                                    <span key={idx} className="text-[10px] font-bold bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded">
                                                                        {skill.name || skill}
                                                                    </span>
                                                                ))
                                                             ) : (
                                                                <span className="text-[10px] font-medium bg-surface-container-high text-slate-400 px-2 py-0.5 rounded">
                                                                    {t('common.unupdatedLabel') || "Chưa cập nhật"}
                                                                </span>
                                                            )}
                                                        </div>

                                                         <div className="flex items-center justify-between border-t border-surface-container-low pt-4">
                                                            <span className="text-sm font-black text-on-surface">
                                                                {Number(fl.hourly_rate || 0).toLocaleString(t('common.locale') || 'vi-VN')} <span className="text-[10px] text-on-surface-variant font-normal">{t('clientDashboard.vnd') || "VNĐ"}/{t('clientDashboard.hour') || "giờ"}</span>
                                                            </span>
                                                             <button className="text-primary text-xs font-extrabold uppercase tracking-widest hover:bg-primary hover:text-white px-3 py-2 rounded-full transition-all">
                                                                {t('clientDashboard.invite') || "Mời việc"}
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                         ) : (
                                             <div className="text-center py-10 bg-surface-container-lowest rounded-lg border border-dashed border-outline-variant/50">
                                             <p className="text-sm text-slate-400 font-medium">{t('clientDashboard.noCandidates') || "Chưa tìm thấy ứng viên phù hợp."}</p>
                                             </div>
                                         )}
                                    </div>

                                     <button className="w-full mt-6 py-4 border-2 border-dashed border-primary/20 text-primary font-bold rounded-lg hover:bg-primary/5 transition-colors">
                                        {t('clientDashboard.discoverTalent') || "Khám phá tất cả nhân tài"}
                                    </button>
                                </>
                            ) : (
                                /* TRẠNG THÁI TRỐNG: DÀNH CHO CLIENT C */
                                <div className="text-center p-6">
                                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <span className="material-symbols-outlined text-primary text-3xl">post_add</span>
                                    </div>
                                    <h4 className="font-bold text-slate-800 mb-2">{t('clientDashboard.aiWaitingData') || "AI đang đợi dữ liệu"}</h4>
                                    <p className="text-sm text-slate-500 mb-6 px-4 leading-relaxed">
                                        {t('clientDashboard.postFirstJob') || "Hãy đăng tin tuyển dụng đầu tiên để AI có thể gợi ý nhân tài phù hợp cho bạn."}
                                    </p>
                                    <button
                                        onClick={() => navigate('/post-job')}
                                        className="bg-primary text-white font-bold text-sm px-6 py-3 rounded-full hover:bg-teal-800 active:scale-95 transition-all shadow-md"
                                    >
                                        {t('clientDashboard.postNow') || "Đăng ngay"}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>

            {/* Floating Action Button for Mobile */}
            <button className="md:hidden fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-primary to-primary-container text-white rounded-full shadow-lg flex items-center justify-center active:scale-90 transition-transform z-50">
                <span className="material-symbols-outlined">add</span>
            </button>
            {/* Review Modal */}
            <ReviewModal
                isOpen={reviewModal.isOpen}
                onClose={() => setReviewModal({ ...reviewModal, isOpen: false })}
                job={reviewModal.job}
                revieweeId={reviewModal.revieweeId}
                revieweeName={reviewModal.revieweeName}
                onSuccess={() => alert(t('clientDashboard.reviewSuccess') || "Gửi đánh giá thành công!")}
            />
        </div>
    );
}

export default ClientDashboard;