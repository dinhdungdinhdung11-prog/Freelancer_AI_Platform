import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import FreelancerSidebar from '../components/FreelancerSidebar';
import FreelancerTopNav from '../components/FreelancerTopNav';

function Applications() {
    const navigate = useNavigate();
    const [applications, setApplications] = useState([]);
    const [jobs, setJobs] = useState([]);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    const username = sessionStorage.getItem('username') || localStorage.getItem('username') || 'Freelancer';
    const userId = sessionStorage.getItem('user_id') || localStorage.getItem('user_id');

    // HÀM LẤY MÀU CHO AI MATCH (Đồng bộ với Find Jobs)
    const getMatchColor = (score) => {
        if (score >= 61) return 'bg-emerald-500 text-white shadow-emerald-500/20';
        if (score >= 31) return 'bg-orange-500 text-white shadow-orange-500/20';
        return 'bg-rose-500 text-white shadow-rose-500/20';
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                // 1. Lấy profile của Freelancer hiện tại
                const profileRes = await api.get('freelancers/');
                const allProfiles = profileRes.data.results || profileRes.data;
                const myProfile = allProfiles.find(p => String(p.user) === String(userId));
                
                if (myProfile) {
                    setProfile(myProfile);
                    
                    // 2. Lấy tất cả applications và jobs
                    const [appsRes, jobsRes] = await Promise.all([
                        api.get('applications/'),
                        api.get('jobs/')
                    ]);
                    
                    const allApps = appsRes.data.results || appsRes.data;
                    const allJobs = jobsRes.data.results || jobsRes.data;
                    
                    // 3. Lọc ra các applications thuộc về freelancer này
                    const myApps = allApps.filter(app => 
                        String(app.freelancer) === String(myProfile.id) || 
                        (app.freelancer_info && String(app.freelancer_info.id) === String(myProfile.id))
                    );
                    
                    setApplications(myApps);
                    setJobs(allJobs);
                }
            } catch (error) {
                console.error("Lỗi khi tải dữ liệu Applications:", error);
            } finally {
                setLoading(false);
            }
        };

        if (userId) fetchData();
        else setLoading(false);
    }, [userId]);

    const handleLogout = (e) => {
        if (e) e.preventDefault();
        if (window.confirm("Bạn có chắc chắn muốn đăng xuất không?")) {
            sessionStorage.clear();
            localStorage.clear();
            navigate('/');
        }
    };

    const getJobDetails = (jobId) => {
        return jobs.find(j => String(j.id) === String(jobId)) || null;
    };

    const getStatusConfig = (status) => {
        const s = String(status).toLowerCase();
        switch(s) {
            case 'accepted':
                return { color: 'text-slate-700 bg-slate-100 border-slate-200', icon: 'check_circle', label: 'Đã chấp nhận' };
            case 'rejected':
                return { color: 'text-rose-700 bg-rose-50 border-rose-200', icon: 'cancel', label: 'Đã từ chối' };
            default:
                return { color: 'text-amber-700 bg-amber-50 border-amber-200', icon: 'schedule', label: 'Đang chờ duyệt' };
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-teal-600 font-bold">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mr-4"></div>
            Đang tải dữ liệu ứng tuyển...
        </div>
    );

    return (
        <div className="bg-[#f8fafc] text-slate-900 overflow-x-hidden min-h-screen font-['Inter']">
            {/* Unified Top Navigation */}
            <FreelancerTopNav profile={profile} username={username} />

            {/* SideNavBar */}
            <FreelancerSidebar profile={profile} username={username} handleLogout={handleLogout} />

            {/* Main Content */}
            <main className="md:pl-64 pt-24 px-4 md:px-10 pb-12 min-h-screen">
                <div className="max-w-[1400px] mx-auto">
                    {/* Header */}
                    <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end border-b border-slate-200 pb-8">
                        <div>
                            <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-4">
                                <span className="material-symbols-outlined text-teal-600 text-5xl bg-teal-50 p-3 rounded-2xl">description</span>
                                My Applications
                            </h1>
                            <p className="text-slate-500 mt-3 font-medium text-lg">Theo dõi trạng thái và quản lý hành trình ứng tuyển của bạn.</p>
                        </div>
                        <div className="mt-6 md:mt-0">
                            <div className="bg-white px-8 py-4 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
                                <div className="text-right">
                                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Tổng đơn nộp</p>
                                    <p className="text-3xl font-black text-teal-700">{applications.length}</p>
                                </div>
                                <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center">
                                    <span className="material-symbols-outlined text-teal-600">analytics</span>
                                </div>
                            </div>
                        </div>
                    </header>

                    {applications.length === 0 ? (
                        <div className="bg-white p-20 rounded-3xl text-center border-2 border-dashed border-slate-200 shadow-sm">
                            <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                <span className="material-symbols-outlined text-5xl text-slate-300">work_history</span>
                            </div>
                            <h3 className="text-2xl font-black text-slate-800">Bạn chưa ứng tuyển công việc nào</h3>
                            <p className="text-slate-500 max-w-md mx-auto mt-3 text-lg">Hãy khám phá các dự án mới nhất và để AI giúp bạn tìm thấy công việc phù hợp nhất.</p>
                            <button 
                                onClick={() => navigate('/find-jobs')}
                                className="mt-8 bg-teal-600 text-white px-10 py-4 rounded-full font-bold hover:bg-teal-700 transition-all shadow-lg shadow-teal-600/20 active:scale-95"
                            >
                                Khám phá việc làm ngay
                            </button>
                        </div>
                    ) : (
                        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50/80 border-b border-slate-100">
                                            <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">Công việc & Công ty</th>
                                            <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">Ngày nộp</th>
                                            <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-center">AI Match</th>
                                            <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">Trạng thái</th>
                                            <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-right">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {applications.sort((a, b) => new Date(b.applied_at) - new Date(a.applied_at)).map(app => {
                                            const job = getJobDetails(app.job);
                                            const statusCfg = getStatusConfig(app.status);
                                            const matchScore = Math.round(app.matching_score);
                                            
                                            return (
                                                <tr key={app.id} className="hover:bg-slate-50/50 transition-all group">
                                                    <td className="px-8 py-6">
                                                        <div className="flex items-center gap-5">
                                                            <div className="w-14 h-14 rounded-2xl bg-white border border-slate-100 flex items-center justify-center shrink-0 shadow-sm p-2 group-hover:border-teal-200 transition-colors">
                                                                <img 
                                                                    src={job?.company?.logo || "https://lh3.googleusercontent.com/a/default-user"} 
                                                                    alt="Company" 
                                                                    className="w-full h-full object-contain"
                                                                />
                                                            </div>
                                                            <div>
                                                                <h4 className="font-black text-slate-900 text-lg line-clamp-1 group-hover:text-teal-700 transition-colors">
                                                                    {job?.title || 'Công việc đã ẩn'}
                                                                </h4>
                                                                <div className="flex items-center gap-2 mt-1">
                                                                    <span className="text-sm font-bold text-slate-400">
                                                                        {job?.company?.company_name || 'Nhà tuyển dụng'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-6 whitespace-nowrap">
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-bold text-slate-700">{formatDate(app.applied_at).split(' ')[0]}</span>
                                                            <span className="text-[10px] font-medium text-slate-400 uppercase tracking-tighter">{formatDate(app.applied_at).split(' ')[1]}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-6 whitespace-nowrap text-center">
                                                        <div className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-black shadow-sm ${getMatchColor(matchScore)}`}>
                                                            <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                                                            {matchScore}%
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-6 whitespace-nowrap">
                                                        <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black border uppercase tracking-wider ${statusCfg.color}`}>
                                                            <span className="material-symbols-outlined text-[16px]">{statusCfg.icon}</span>
                                                            {statusCfg.label}
                                                        </span>
                                                    </td>
                                                    <td className="px-8 py-6 whitespace-nowrap text-right">
                                                        <div className="flex justify-end gap-3">
                                                            <Link 
                                                                to={`/jobs/${app.job}`}
                                                                className="w-11 h-11 rounded-2xl bg-white border border-slate-200 text-slate-400 hover:text-teal-600 hover:border-teal-200 hover:bg-teal-50 transition-all shadow-sm flex items-center justify-center group/btn"
                                                            >
                                                                <span className="material-symbols-outlined text-[22px]">visibility</span>
                                                            </Link>
                                                            
                                                            {app.status === 'Pending' && (
                                                                <button 
                                                                    onClick={async () => {
                                                                        if (window.confirm("Bạn có chắc chắn muốn rút hồ sơ ứng tuyển này không?")) {
                                                                            try {
                                                                                await api.delete(`applications/${app.id}/`);
                                                                                alert("Đã rút hồ sơ thành công.");
                                                                                window.location.reload();
                                                                            } catch (err) {
                                                                                alert("Không thể hủy ứng tuyển.");
                                                                            }
                                                                        }
                                                                    }}
                                                                    className="w-11 h-11 rounded-2xl bg-white border border-slate-200 text-slate-300 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-all shadow-sm flex items-center justify-center"
                                                                >
                                                                    <span className="material-symbols-outlined text-[22px]">delete_forever</span>
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}

export default Applications;
