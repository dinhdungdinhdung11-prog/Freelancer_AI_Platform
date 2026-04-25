import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api';
import ClientSidebar from '../components/ClientSidebar';

const JobApplicants = () => {
    const { id: jobId } = useParams();
    const navigate = useNavigate();
    const [job, setJob] = useState(null);
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [company, setCompany] = useState(null);

    useEffect(() => {
        fetchJobAndApplicants();
    }, [jobId]);

    const fetchJobAndApplicants = async () => {
        try {
            const userId = localStorage.getItem('user_id');
            const [jobRes, appsRes, companyRes] = await Promise.all([
                api.get(`jobs/${jobId}/`),
                api.get(`applications/`),
                api.get('companies/')
            ]);

            setJob(jobRes.data);
            
            // Filter applications for THIS job
            const allApps = appsRes.data.results || appsRes.data;
            const jobApps = allApps.filter(app => String(app.job) === String(jobId));
            setApplications(jobApps);

            // Fetch company for sidebar
            const allCompanies = companyRes.data.results || companyRes.data;
            const currentCompany = allCompanies.find(c => String(c.user) === String(userId));
            setCompany(currentCompany);

        } catch (error) {
            console.error("Lỗi khi tải ứng viên:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        if (window.confirm("Bạn có chắc muốn đăng xuất?")) {
            localStorage.clear();
            navigate('/');
        }
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-teal-600 font-bold">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mr-4"></div>
            Đang tải danh sách ứng viên...
        </div>
    );

    return (
        <div className="bg-[#f8fafc] min-h-screen font-body text-slate-900 antialiased">
             {/* TopNavBar */}
             <nav className="fixed top-0 w-full z-50 flex justify-between items-center px-8 h-16 bg-white/80 backdrop-blur-xl shadow-sm border-b border-slate-200">
                <span className="text-xl font-black tracking-tight text-teal-700">FreelanceAI</span>
                <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-teal-50 bg-slate-100">
                    <img alt="Company" className="w-full h-full object-cover" src={company?.logo || "https://lh3.googleusercontent.com/default-user"} />
                </div>
            </nav>

            <ClientSidebar companyName={company?.company_name} handleLogout={handleLogout} />

            <main className="md:ml-64 pt-24 pb-20 px-4 md:px-10 max-w-[1400px] mx-auto">
                <div className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-slate-200 pb-8">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-black text-teal-600 uppercase tracking-widest mb-2">
                             <Link to="/my-jobs" className="hover:underline">Quản lý tin đăng</Link> 
                             <span className="material-symbols-outlined text-sm">chevron_right</span> 
                             Ứng viên
                        </div>
                        <h1 className="text-3xl font-black text-slate-900 leading-tight">Ứng viên cho: {job?.title}</h1>
                        <p className="text-slate-500 mt-2 font-medium">Tìm thấy {applications.length} ứng viên đã ứng tuyển vào vị trí này.</p>
                    </div>
                </div>

                {applications.length === 0 ? (
                    <div className="bg-white p-20 rounded-3xl text-center border-2 border-dashed border-slate-200">
                        <span className="material-symbols-outlined text-6xl text-slate-300 mb-4">person_search</span>
                        <h3 className="text-xl font-bold text-slate-800">Chưa có ứng viên nào</h3>
                        <p className="text-slate-500 max-w-sm mx-auto mt-2">Dự án của bạn đang được giới thiệu tới các Freelancer. Hãy kiên nhẫn chờ đợi kết quả từ AI Matcher!</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {applications.map(app => (
                            <div key={app.id} className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group relative overflow-hidden">
                                {/* Match Score Badge */}
                                <div className="absolute top-0 right-0 px-6 py-2 bg-teal-600 text-white rounded-bl-3xl font-black text-sm shadow-md">
                                    {Math.round(app.matching_score)}% MATCH
                                </div>

                                <div className="flex flex-col items-center text-center space-y-4">
                                    <img 
                                        src={app.freelancer_info?.avatar || "https://lh3.googleusercontent.com/default-user"} 
                                        alt={app.freelancer_info?.full_name} 
                                        className="w-24 h-24 rounded-full object-cover ring-4 ring-teal-50 group-hover:ring-teal-100 transition-all"
                                    />
                                    <div>
                                        <h3 className="text-xl font-black text-slate-900 group-hover:text-teal-700 transition-colors">{app.freelancer_info?.full_name}</h3>
                                        <p className="text-sm font-bold text-teal-600 uppercase tracking-wide mt-1">{app.freelancer_info?.professional_title || 'Expert'}</p>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                                        <span className="material-symbols-outlined text-[14px]">location_on</span>
                                        {app.freelancer_info?.location || 'Remote'}
                                    </div>
                                    <p className="text-slate-500 text-sm line-clamp-2 leading-relaxed min-h-[40px]">
                                        {app.freelancer_info?.bio || 'Hồ sơ chưa có mô tả chi tiết.'}
                                    </p>
                                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                                        {app.freelancer_info?.skill_list?.slice(0, 3).map(skill => (
                                            <span key={skill} className="px-3 py-1 bg-slate-50 text-slate-600 rounded-full text-[10px] font-bold border border-slate-100">
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="w-full pt-6 flex gap-3">
                                        <button 
                                            onClick={() => navigate(`/applicant-profile/${app.freelancer_info?.id}`)}
                                            className="flex-1 py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors shadow-lg"
                                        >
                                            <span className="material-symbols-outlined text-sm">visibility</span> Hồ sơ
                                        </button>
                                        <button 
                                            className="flex items-center justify-center w-12 h-12 bg-teal-50 text-teal-700 rounded-xl hover:bg-teal-100 transition-colors"
                                            title="Gửi tin nhắn"
                                        >
                                            <span className="material-symbols-outlined">chat</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default JobApplicants;
