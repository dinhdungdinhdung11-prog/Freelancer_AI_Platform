import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import FreelancerSidebar from '../components/FreelancerSidebar';
import FreelancerTopNav from '../components/FreelancerTopNav';

const FindJobs = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [freelancerProfile, setFreelancerProfile] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [applyingId, setApplyingId] = useState(null);
  const [filters, setFilters] = useState({
    categories: [],
    jobType: {
      fixed: false,
      hourly: false
    },
    experience_levels: [],
    minBudget: '',
    maxBudget: '',
    location: ''
  });
  const [appliedJobIds, setAppliedJobIds] = useState([]);
  const [savedJobIds, setSavedJobIds] = useState([]);
  const [sortBy, setSortBy] = useState('Mới nhất');
  const [visibleCount, setVisibleCount] = useState(5);
  const [applications, setApplications] = useState([]);

  const categoriesList = [
    "Frontend Development", "Backend Development", "Fullstack",
    "Mobile (iOS/Android)", "DevOps / Cloud",
    "Data / AI / Machine Learning", "UI/UX Design"
  ];

  const expLevelsList = ['Intern', 'Fresher', 'Junior', 'Senior', 'Leader', 'Manager'];

  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const past = new Date(dateString);
    const diffInMs = now - past;
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes} mins ago`;
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    return `${diffInDays} days ago`;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const getLevelValue = (levelStr) => {
    const levels = {
      'intern': 1,
      'fresher': 2,
      'junior': 3,
      'senior': 4,
      'leader': 5,
      'manager': 6
    };
    return levels[levelStr?.toLowerCase()] || 2;
  };

  const calculateMatchingScore = (job) => {
    // Nếu chưa đăng nhập hoặc không có profile, trả về 0 để gợi ý hoàn thiện hồ sơ
    if (!freelancerProfile) return 0;

    // --- 1. KỸ NĂNG (Chiếm 70%) ---
    const jobReqs = job.requirements || []; // Giả định backend trả về field 'requirements' là mảng jobrequirements
    let skillScore = 70;

    if (jobReqs.length > 0) {
      const mySkills = (freelancerProfile.skill_list || []).map(s => s.toLowerCase());
      let totalWeight = 0;
      let matchedWeight = 0;

      jobReqs.forEach(req => {
        const weight = req.weight || 2;
        totalWeight += weight;
        const skillName = (typeof req.skill === 'object' ? req.skill.name : req.skill).toLowerCase();
        if (mySkills.some(ms => ms.includes(skillName) || skillName.includes(ms))) {
          matchedWeight += weight;
        }
      });
      skillScore = (matchedWeight / totalWeight) * 70;
    }

    // --- 2. KINH NGHIỆM (Chiếm 30%) ---
    const jdLevels = (job.experience_level || 'Junior').split(',').map(l => l.trim()).filter(l => l !== "");
    const jdMinVal = jdLevels.length > 0 ? Math.min(...jdLevels.map(l => getLevelValue(l))) : 3;
    const flVal = getLevelValue(freelancerProfile.experience_level || 'Intern');

    let expScore = 0;
    const diff = jdMinVal - flVal;

    if (diff <= 0) {
      expScore = 30;
    } else if (diff === 1) {
      expScore = 15;
    } else {
      expScore = 0;
    }

    return Math.round(skillScore + expScore);
  };

  useEffect(() => {
    fetchJobs();
    fetchProfile();
  }, []);

  useEffect(() => {
    if (freelancerProfile) {
      fetchApplications();
      fetchSavedJobs();
    }
  }, [freelancerProfile]);

  const fetchApplications = async () => {
    try {
      const response = await api.get(`applications/?freelancer_id=${freelancerProfile.id}`);
      const apps = response.data.results || response.data;
      setAppliedJobIds(apps.map(app => app.job));
    } catch (error) {
      console.error('Error fetching applications:', error);
    }
  };

  const fetchSavedJobs = async () => {
    try {
      const response = await api.get(`saved-jobs/?freelancer_id=${freelancerProfile.id}`);
      const saved = response.data.results || response.data;
      setSavedJobIds(saved.map(s => s.job));
    } catch (error) {
      console.error('Error fetching saved jobs:', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);


    const handleLogout = (e) => {
      if (e) e.preventDefault();
      if (window.confirm("Bạn có chắc chắn muốn đăng xuất không?")) {
        sessionStorage.clear();
        localStorage.clear();
        navigate('/login');
      }
    };

    const toggleSaveJob = async (jobId) => {
      if (!freelancerProfile) return alert("Vui lòng đăng nhập!");

      const isSaved = savedJobIds.includes(jobId);
      try {
        if (isSaved) {
          // Tìm ID của bản ghi SavedJob để xóa
          const response = await api.get(`saved-jobs/?freelancer_id=${freelancerProfile.id}`);
          const saved = response.data.results || response.data;
          const savedItem = saved.find(s => s.job === jobId);
          if (savedItem) {
            await api.delete(`saved-jobs/${savedItem.id}/`);
            setSavedJobIds(prev => prev.filter(id => id !== jobId));
          }
        } else {
          await api.post('saved-jobs/', {
            freelancer: freelancerProfile.id,
            job: jobId
          });
          setSavedJobIds(prev => [...prev, jobId]);
        }
      } catch (error) {
        console.error('Error toggling save job:', error);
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

    const handleApply = async (jobId) => {
      if (!freelancerProfile) {
        alert("Vui lòng hoàn thiện hồ sơ freelancer trước khi ứng tuyển!");
        return;
      }

      if (appliedJobIds.includes(jobId)) {
        alert("Bạn đã ứng tuyển công việc này rồi.");
        return;
      }

      setApplyingId(jobId);
      try {
        const response = await api.post(`jobs/${jobId}/calculate_match/`, {
          freelancer_id: freelancerProfile.id
        });

        // Thêm jobId vào danh sách đã ứng tuyển để cập nhật UI ngay lập tức
        setAppliedJobIds(prev => [...prev, jobId]);

        alert(`Chúc mừng! Bạn đã ứng tuyển thành công. \nĐiểm tương thích AI của bạn là: ${response.data.matching_score}%`);
      } catch (error) {
        console.error('Error applying:', error);
        if (error.response?.status === 400 || error.response?.status === 409) {
          setAppliedJobIds(prev => [...prev, jobId]);
          alert("Bạn đã ứng tuyển công việc này từ trước.");
        } else {
          alert("Có lỗi xảy ra khi ứng tuyển. Vui lòng thử lại sau.");
        }
      } finally {
        setApplyingId(null);
      }
    };

    const handleCancelApply = async (jobId) => {
      if (!window.confirm("Bạn có chắc chắn muốn hủy ứng tuyển công việc này không?")) return;

      try {
        // Tìm Application ID
        const response = await api.get(`applications/?freelancer_id=${freelancerProfile.id}`);
        const apps = response.data.results || response.data;
        const appToCancel = apps.find(a => a.job === jobId);

        if (appToCancel) {
          await api.delete(`applications/${appToCancel.id}/`);
          setAppliedJobIds(prev => prev.filter(id => id !== jobId));
          alert("Đã hủy ứng tuyển thành công.");
        }
      } catch (error) {
        console.error('Error cancelling application:', error);
        alert("Không thể hủy ứng tuyển. Vui lòng thử lại sau.");
      }
    };

    const fetchJobs = async () => {
      try {
        const response = await api.get('jobs/');
        // Đảm bảo jobs luôn là array để tránh lỗi .filter()
        const jobData = response.data.results || response.data;
        setJobs(Array.isArray(jobData) ? jobData : []);
      } catch (error) {
        console.error('Error fetching jobs:', error);
      } finally {
        setLoading(false);
      }
    };

    const filteredJobs = (Array.isArray(jobs) ? jobs : []).filter(job => {
      // Search logic: Title, Description, hoặc Skills
      const sQuery = searchQuery.toLowerCase();
      const skillMatch = job.requirements?.some(req => {
        const sName = (typeof req.skill === 'object' ? req.skill.name : req.skill) || "";
        return sName.toLowerCase().includes(sQuery);
      });

      const matchesSearch = (job.title || "").toLowerCase().includes(sQuery) ||
        (job.description || "").toLowerCase().includes(sQuery) ||
        skillMatch;

      // Category filter (Multi-select)
      const matchesCategory = filters.categories.length === 0 ||
        filters.categories.some(cat => (job.category || "").includes(cat));

      // Experience Level filter (Multi-select)
      const matchesExperience = filters.experience_levels.length === 0 ||
        filters.experience_levels.some(level => (job.experience_level || "").includes(level));

      // Job Type filter
      const isFixed = (job.project_type || "").includes('Trọn gói') || (job.project_type || "").includes('Fixed');
      const isHourly = (job.project_type || "").includes('Theo giờ') || (job.project_type || "").includes('Hourly');
      const matchesType = (filters.jobType.fixed && isFixed) || (filters.jobType.hourly && isHourly) || (!filters.jobType.fixed && !filters.jobType.hourly);

      // Budget filter
      const budget = parseFloat(job.budget);
      const matchesBudget = (!filters.minBudget || budget >= parseFloat(filters.minBudget)) &&
        (!filters.maxBudget || budget <= parseFloat(filters.maxBudget));

      // Location filter
      const matchesLocation = !filters.location ||
        (job.location || "").toLowerCase().includes(filters.location.toLowerCase());

      return matchesSearch && matchesCategory && matchesExperience && matchesType && matchesBudget && matchesLocation;
    }).sort((a, b) => {
      if (sortBy === 'Mới nhất') {
        return new Date(b.created_at) - new Date(a.created_at);
      } else if (sortBy === 'Lương cao nhất') {
        return b.budget - a.budget;
      }
      return 0;
    });

    const displayedJobs = filteredJobs.slice(0, visibleCount);

    return (
      <div className="bg-[#f8fafc] min-h-screen font-body text-slate-900 selection:bg-emerald-100 selection:text-emerald-900 antialiased flex">
        <FreelancerSidebar handleLogout={handleLogout} />
        <div className="flex-1 flex flex-col min-h-screen md:pl-64">
          <FreelancerTopNav profile={freelancerProfile} username="Freelancer" notifications={[]} />

          <main className="pt-24 pb-20 px-6 md:px-12 max-w-[1600px] mx-auto flex flex-col lg:flex-row gap-10">
            {/* Left Sidebar: Filters */}
            <aside className="lg:w-64 space-y-8 sticky top-24 h-fit">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-outline-variant/10">
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00bfa5]">filter_alt</span>
                  Filters
                </h2>

                <div className="space-y-6">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest text-[#6c7a76] mb-3 block">Chuyên ngành (Category)</label>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                      {categoriesList.map(cat => (
                        <label key={cat} className="flex items-center gap-2 text-sm cursor-pointer hover:text-[#00bfa5] transition-colors">
                          <input
                            type="checkbox"
                            className="rounded text-[#006b5c] focus:ring-[#00bfa5]"
                            checked={filters.categories.includes(cat)}
                            onChange={(e) => {
                              const newCats = e.target.checked
                                ? [...filters.categories, cat]
                                : filters.categories.filter(c => c !== cat);
                              setFilters({ ...filters, categories: newCats });
                            }}
                          />
                          <span>{cat}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest text-[#6c7a76] mb-3 block">Job Type</label>
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          className="rounded-md text-[#006b5c] focus:ring-[#00bfa5]"
                          checked={filters.jobType.fixed}
                          onChange={(e) => setFilters({ ...filters, jobType: { ...filters.jobType, fixed: e.target.checked } })}
                        />
                        <span>Fixed Price</span>
                      </label>
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          className="rounded-md text-[#006b5c] focus:ring-[#00bfa5]"
                          checked={filters.jobType.hourly}
                          onChange={(e) => setFilters({ ...filters, jobType: { ...filters.jobType, hourly: e.target.checked } })}
                        />
                        <span>Hourly</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest text-[#6c7a76] mb-3 block">Ngân sách (Budget)</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        placeholder="Min"
                        className="w-full bg-slate-50 border-none rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#00bfa5]"
                        value={filters.minBudget}
                        onChange={(e) => setFilters({ ...filters, minBudget: e.target.value })}
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        className="w-full bg-slate-50 border-none rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#00bfa5]"
                        value={filters.maxBudget}
                        onChange={(e) => setFilters({ ...filters, maxBudget: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest text-[#6c7a76] mb-3 block">Địa điểm (Location)</label>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 material-symbols-outlined text-xs text-slate-400">location_on</span>
                      <input
                        type="text"
                        placeholder="Tìm địa điểm..."
                        className="w-full bg-slate-50 border-none rounded-lg pl-8 p-2 text-xs focus:ring-1 focus:ring-[#00bfa5]"
                        value={filters.location}
                        onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest text-[#6c7a76] mb-3 block">Experience Level</label>
                    <div className="space-y-2">
                      {expLevelsList.map(level => (
                        <label key={level} className="flex items-center gap-2 text-sm cursor-pointer hover:text-[#00bfa5] transition-colors">
                          <input
                            type="checkbox"
                            className="rounded text-[#006b5c] focus:ring-[#00bfa5]"
                            checked={filters.experience_levels.includes(level)}
                            onChange={(e) => {
                              const newLevels = e.target.checked
                                ? [...filters.experience_levels, level]
                                : filters.experience_levels.filter(l => l !== level);
                              setFilters({ ...filters, experience_levels: newLevels });
                            }}
                          />
                          <span>{level}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#006b5c] p-6 rounded-2xl text-white shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-20 transform translate-x-4 -translate-y-4">
                  <span className="material-symbols-outlined text-6xl">auto_awesome</span>
                </div>
                <h3 className="font-bold flex items-center gap-2 mb-2">
                  <span className="material-symbols-outlined text-sm">bolt</span>
                  AI Matcher
                </h3>
                <p className="text-xs text-white/80 leading-relaxed mb-4">
                  We've found {filteredJobs.length} jobs that match your current search and filters.
                </p>
                <button
                  onClick={() => setFilters({
                    categories: [],
                    jobType: { fixed: false, hourly: false },
                    experience_levels: [],
                    minBudget: '',
                    maxBudget: '',
                    location: ''
                  })}
                  className="w-full py-2 bg-white/20 hover:bg-white/30 rounded-xl text-xs font-bold transition-all"
                >
                  Reset Filters
                </button>
              </div>
            </aside>

            {/* Main Content: Job List */}
            <div className="flex-1 space-y-8">
              {/* Header & Search */}
              <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-8">
                <div className="flex-1 w-full">
                  <h1 className="text-4xl font-black tracking-tight mb-2">Find your next dream job</h1>
                  <p className="text-[#6c7a76] mb-6">Explore high-quality projects and professional opportunities matched for you by AI.</p>

                  <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                    <div className="relative w-full md:max-w-2xl">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#6c7a76]">search</span>
                      <input
                        type="text"
                        placeholder="Search by skill, title, or keyword..."
                        className="w-full bg-white border-none rounded-2xl pl-12 pr-4 py-4 shadow-sm focus:ring-2 focus:ring-[#00bfa5] transition-all text-lg"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-sm font-bold text-slate-500">{filteredJobs.length} công việc phù hợp</span>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option>Mới nhất</option>
                        <option>Lương cao nhất</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Job List */}
              <div className="space-y-6">
                {loading ? (
                  <div className="flex items-center justify-center p-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#006b5c]"></div>
                  </div>
                ) : displayedJobs.length === 0 ? (
                  <div className="bg-white p-20 rounded-3xl text-center border-2 border-dashed border-outline-variant/30">
                    <span className="material-symbols-outlined text-6xl text-[#6c7a76] mb-4">search_off</span>
                    <h3 className="text-xl font-bold mb-2">No jobs found</h3>
                    <p className="text-[#6c7a76]">Try adjusting your search or filters to find more opportunities.</p>
                  </div>
                ) : (
                  displayedJobs.map((job) => {
                    const matchScore = calculateMatchingScore(job);
                    return (
                      <div key={job.id} className="group bg-white p-8 rounded-3xl border border-outline-variant/10 hover:border-[#00bfa5]/30 transition-all hover:shadow-xl hover:translate-y-[-4px] relative overflow-hidden">
                        {/* AI Match Badge */}
                        <div className={`absolute top-0 right-0 px-6 py-2 rounded-bl-3xl font-bold flex items-center gap-2 transition-all shadow-md ${matchScore >= 61 ? 'bg-emerald-500 text-white shadow-emerald-500/20' :
                          matchScore >= 31 ? 'bg-orange-500 text-white shadow-orange-500/20' :
                            'bg-rose-500 text-white shadow-rose-500/20'
                          }`}>
                          <span className="material-symbols-outlined text-sm animate-pulse">auto_awesome</span>
                          {matchScore}% Match
                        </div>

                        <div className="flex flex-col md:flex-row gap-6">
                          {/* Company Logo Side */}
                          <div className="shrink-0">
                            <div className="w-16 h-16 bg-white rounded-xl shadow-sm border border-slate-100 p-2 group-hover:border-emerald-200 transition-colors">
                              <img
                                src={job.company?.logo || "https://lh3.googleusercontent.com/a/default-user"}
                                alt="Logo"
                                className="w-full h-full object-contain"
                              />
                            </div>
                          </div>

                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="text-xs font-bold uppercase tracking-widest text-[#00bfa5]">{job.project_type || 'Dự án'}</span>
                              <span className="text-[#6c7a76]">•</span>
                              <span className="text-xs text-[#6c7a76]">Đăng {formatTimeAgo(job.created_at)}</span>
                            </div>
                            <h2 className="text-2xl font-bold mb-1 group-hover:text-[#006b5c] transition-colors">{job.title}</h2>
                            <h3 className="text-sm font-semibold text-slate-500 mb-3">{job.company?.company_name || 'Nhà tuyển dụng'}</h3>

                            <p className="text-[#3c4a46] line-clamp-2 mb-6 leading-relaxed">
                              {job.description}
                            </p>

                            <div className="flex flex-wrap gap-2 mb-6">
                              {job.requirements && job.requirements.length > 0 ? (
                                job.requirements.map((req, idx) => {
                                  const skillLabel = typeof req.skill === 'object' ? req.skill.name : req.skill;
                                  return (
                                    <span key={idx} className="px-4 py-1.5 bg-[#f4fbf7] text-[#006b5c] rounded-lg text-xs font-bold border border-emerald-100/50">
                                      {skillLabel}
                                    </span>
                                  );
                                })
                              ) : (
                                <span className="text-xs text-slate-400 italic">Không yêu cầu kỹ năng cụ thể</span>
                              )}
                            </div>

                            <div className="flex items-center gap-6">
                              <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                                <span className="material-symbols-outlined text-sm">payments</span>
                                {formatCurrency(job.budget)}
                              </div>
                              <div className="flex items-center gap-2 text-sm text-[#6c7a76]">
                                <span className="material-symbols-outlined text-sm">work</span>
                                {job.duration || 'Liên hệ'}
                              </div>
                              <div className="flex items-center gap-2 text-sm text-[#6c7a76]">
                                <span className="material-symbols-outlined text-sm">location_on</span>
                                {job.location || 'Remote'}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col justify-end gap-3 min-w-[160px]">
                            <Link to={`/jobs/${job.id}`} className="w-full bg-emerald-50 text-emerald-700 py-3 rounded-xl font-bold text-center hover:bg-emerald-100 transition-colors border border-emerald-100">
                              Xem chi tiết
                            </Link>
                            {(() => {
                              // Tìm đơn ứng tuyển mới nhất mà KHÔNG phải bị từ chối
                              const application = applications.find(app => String(app.job) === String(job.id) && String(app.status).toLowerCase() !== 'rejected');
                              const isApplied = !!application;
                              const isAccepted = String(application?.status || '').toLowerCase() === 'accepted';
                              const isPending = application?.status === 'pending' || (isApplied && !isAccepted);

                              if (isAccepted) {
                                return (
                                  <button
                                    disabled
                                    className="w-full bg-slate-400 text-white py-3 rounded-xl font-bold transition-all opacity-80 cursor-not-allowed"
                                  >
                                    Đã được nhận
                                  </button>
                                );
                              }

                              if (isApplied) {
                                return (
                                  <button
                                    disabled
                                    className="w-full bg-amber-400 text-white py-3 rounded-xl font-bold transition-all opacity-80 cursor-not-allowed"
                                  >
                                    Đã ứng tuyển
                                  </button>
                                );
                              }

                              return (
                                <button
                                  onClick={() => handleApply(job.id)}
                                  disabled={applyingId === job.id}
                                  className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold shadow-lg shadow-emerald-600/10 hover:bg-emerald-700 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                                >
                                  {applyingId === job.id ? 'Đang gửi...' : 'Ứng tuyển nhanh'}
                                </button>
                              );
                            })()}
                          </div>

                          {/* Nút Save Job (Floating Heart) */}
                          <button
                            onClick={() => toggleSaveJob(job.id)}
                            className={`absolute top-14 right-5 p-2 rounded-full border transition-all hover:scale-110 active:scale-90 shadow-sm ${savedJobIds.includes(job.id)
                              ? 'bg-rose-50 border-rose-200 text-rose-500'
                              : 'bg-white border-slate-100 text-slate-400 hover:text-rose-400'
                              }`}
                            title={savedJobIds.includes(job.id) ? "Bỏ lưu" : "Lưu công việc"}
                          >
                            <span className={`material-symbols-outlined text-xl ${savedJobIds.includes(job.id) ? 'fill-current' : ''}`} style={{ fontVariationSettings: savedJobIds.includes(job.id) ? "'FILL' 1" : "none" }}>
                              favorite
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {visibleCount < filteredJobs.length && (
                <div className="flex justify-center pt-8">
                  <button
                    onClick={() => setVisibleCount(visibleCount + 5)}
                    className="px-8 py-3 border-2 border-outline-variant/20 rounded-full font-bold text-[#6c7a76] hover:bg-[#eef5f1] transition-all active:scale-95"
                  >
                    Load More Projects
                  </button>
                </div>
              )}
            </div>

            {/* Right Sidebar: AI Analytics */}
            <aside className="hidden xl:block w-80 space-y-6">
              <div className="bg-white/50 backdrop-blur-md p-6 rounded-2xl sticky top-24 border border-outline-variant/10">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00bfa5]" style={{ fontVariationSettings: "'FILL' 1" }}>bolt</span>
                  Phân tích từ AI
                </h3>

                {freelancerProfile ? (
                  <>
                    <p className="text-sm text-[#3c4a46] mb-6 leading-relaxed">
                      Dựa trên <strong>{freelancerProfile.skill_list?.length || 0} kỹ năng</strong> của bạn, chúng tôi tìm thấy <strong>{filteredJobs.filter(j => calculateMatchingScore(j) >= 80).length} công việc</strong> có độ tương thích cực cao (&gt;80%).
                    </p>
                    <ul className="space-y-4">
                      <li className="flex items-start gap-4">
                        <span className="material-symbols-outlined text-[#006b5c] bg-[#eef5f1] rounded-full p-1.5 text-lg">verified</span>
                        <div>
                          <span className="text-sm font-bold block">Độ tin cậy</span>
                          <span className="text-[10px] text-[#6c7a76]">Hồ sơ của bạn đã đầy đủ để AI phân tích chính xác.</span>
                        </div>
                      </li>
                      <li className="flex items-start gap-4">
                        <span className="material-symbols-outlined text-amber-500 bg-amber-50 rounded-full p-1.5 text-lg">trending_up</span>
                        <div>
                          <span className="text-sm font-bold block">Xu hướng thị trường</span>
                          <span className="text-[10px] text-[#6c7a76]">Các kỹ năng {freelancerProfile.skill_list?.slice(0, 2).join(', ')} đang có nhu cầu cao.</span>
                        </div>
                      </li>
                    </ul>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-slate-500 mb-4">Hãy hoàn thiện hồ sơ để AI có thể phân tích độ tương thích cho bạn!</p>
                    <Link to="/profile" className="text-xs font-bold text-primary hover:underline">Cập nhật ngay →</Link>
                  </div>
                )}
              </div>
            </aside>
          </main>
        </div>
      </div>
    );
  };

  export default FindJobs;
