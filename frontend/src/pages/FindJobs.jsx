import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api';
import FreelancerSidebar from '../components/FreelancerSidebar';

const FindJobs = () => {
  const { t, i18n } = useTranslation();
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
  const [sortBy, setSortBy] = useState(t('findJobs.newest'));
  const [visibleCount, setVisibleCount] = useState(5);

  const handleLogout = (e) => {
    e.preventDefault();
    if (window.confirm(t('common.logoutConfirm'))) {
      sessionStorage.clear();
      navigate('/');
    }
  };

  const categoriesList = [
    { value: "Frontend Development", label: t('findJobs.categories.frontend') },
    { value: "Backend Development", label: t('findJobs.categories.backend') },
    { value: "Fullstack", label: t('findJobs.categories.fullstack') },
    { value: "Mobile (iOS/Android)", label: t('findJobs.categories.mobile') },
    { value: "DevOps / Cloud", label: t('findJobs.categories.devops') },
    { value: "Data / AI / Machine Learning", label: t('findJobs.categories.data') },
    { value: "UI/UX Design", label: t('findJobs.categories.design') }
  ];

  const expLevelsList = [
    { value: 'Intern', label: t('findJobs.expLevels.intern') },
    { value: 'Fresher', label: t('findJobs.expLevels.fresher') },
    { value: 'Junior', label: t('findJobs.expLevels.junior') },
    { value: 'Senior', label: t('findJobs.expLevels.senior') },
    { value: 'Leader', label: t('findJobs.expLevels.leader') },
    { value: 'Manager', label: t('findJobs.expLevels.manager') }
  ];

  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const past = new Date(dateString);
    const diffInMs = now - past;
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInMinutes < 1) return t('notifications.time.justNow');
    if (diffInMinutes < 60) return t('notifications.time.minutesAgo', { count: diffInMinutes });
    if (diffInHours < 24) return t('notifications.time.hoursAgo', { count: diffInHours });
    return t('notifications.time.daysAgo', { count: diffInDays });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat(t('common.locale'), { style: 'currency', currency: t('common.currency') }).format(amount);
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

  const toggleSaveJob = async (jobId) => {
    if (!freelancerProfile) return alert(t('findJobs.pleaseSignIn'));
    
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
      alert(t('findJobs.completeProfile'));
      return;
    }
    
    if (appliedJobIds.includes(jobId)) {
      alert(t('findJobs.alreadyApplied'));
      return;
    }

    setApplyingId(jobId);
    try {
      const response = await api.post(`jobs/${jobId}/calculate_match/`, {
        freelancer_id: freelancerProfile.id
      });
      
      // Thêm jobId vào danh sách đã ứng tuyển để cập nhật UI ngay lập tức
      setAppliedJobIds(prev => [...prev, jobId]);
      
      alert(t('findJobs.successApply', { score: response.data.matching_score }));
    } catch (error) {
      console.error('Error applying:', error);
      if (error.response?.status === 400 || error.response?.status === 409) {
        setAppliedJobIds(prev => [...prev, jobId]);
        alert(t('findJobs.alreadyApplied'));
      } else {
        alert(t('findJobs.failedApply'));
      }
    } finally {
      setApplyingId(null);
    }
  };

  const handleCancelApply = async (jobId) => {
    if (!window.confirm(t('findJobs.cancelApplyConfirm'))) return;
    
    try {
      // Tìm Application ID
      const response = await api.get(`applications/?freelancer_id=${freelancerProfile.id}`);
      const apps = response.data.results || response.data;
      const appToCancel = apps.find(a => a.job === jobId);
      
      if (appToCancel) {
        await api.delete(`applications/${appToCancel.id}/`);
        setAppliedJobIds(prev => prev.filter(id => id !== jobId));
        alert(t('findJobs.cancelledSuccess'));
      }
    } catch (error) {
      console.error('Error cancelling application:', error);
      alert(t('findJobs.cancelledFailed'));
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
    if (sortBy === t('findJobs.newest')) {
      return new Date(b.created_at) - new Date(a.created_at);
    } else if (sortBy === t('findJobs.highestSalary')) {
      return b.budget - a.budget;
    }
    return 0;
  });

  const displayedJobs = filteredJobs.slice(0, visibleCount);

  return (
    <div className="bg-[#f4fbf7] font-['Inter'] text-[#161d1b] antialiased min-h-screen">
      {/* SideNavBar */}
      <FreelancerSidebar 
        profile={freelancerProfile} 
        username={sessionStorage.getItem('username') || 'Freelancer'} 
        handleLogout={handleLogout} 
      />

      {/* Top Navigation Bar */}
      <nav className="fixed top-0 w-full z-50 glass-nav flex justify-between items-center px-6 py-3 shadow-xl shadow-teal-950/5">
        <div className="flex items-center gap-4">
          <span className="text-xl font-bold tracking-tighter text-teal-700">FreelanceAI</span>
          <div className="hidden md:flex ml-8 gap-6"></div>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/notifications')}
            className="p-2 text-slate-500 hover:bg-teal-50/50 rounded-full transition-colors active:scale-95 duration-200 relative"
          >
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="p-2 text-slate-500 hover:bg-teal-50/50 rounded-full transition-colors active:scale-95 duration-200">
            <span className="material-symbols-outlined">dark_mode</span>
          </button>
          <div className="h-8 w-[1px] bg-outline-variant/30 mx-2"></div>
          <span className="text-sm font-medium tracking-tight text-teal-600">
            {freelancerProfile?.full_name || t('sidebar.profile')}
          </span>
          <img alt="User avatar" className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/10" src={freelancerProfile?.avatar || "https://lh3.googleusercontent.com/a/default-user"} />
        </div>
      </nav>

      <main className="md:ml-64 pt-24 pb-20 px-6 md:px-12 max-w-[1600px] mx-auto flex flex-col lg:flex-row gap-10">
        {/* Left Sidebar: Filters */}
        <aside className="lg:w-64 space-y-8 sticky top-24 h-fit">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-outline-variant/10">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00bfa5]">filter_alt</span>
              {t('findJobs.filterTitle')}
            </h2>

            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-[#6c7a76] mb-3 block">{t('postJob.aiSuggestCat').replace('AI Suggestion - Auto Mapping Category:', '')}</label>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                  {categoriesList.map(cat => (
                    <label key={cat.value} className="flex items-center gap-2 text-sm cursor-pointer hover:text-[#00bfa5] transition-colors">
                      <input
                        type="checkbox"
                        className="rounded text-[#006b5c] focus:ring-[#00bfa5]"
                        checked={filters.categories.includes(cat.value)}
                        onChange={(e) => {
                          const newCats = e.target.checked
                            ? [...filters.categories, cat.value]
                            : filters.categories.filter(c => c !== cat.value);
                          setFilters({ ...filters, categories: newCats });
                        }}
                      />
                      <span>{cat.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded-md text-[#006b5c] focus:ring-[#00bfa5]"
                      checked={filters.jobType.fixed}
                      onChange={(e) => setFilters({ ...filters, jobType: { ...filters.jobType, fixed: e.target.checked } })}
                    />
                    <span>{t('findJobs.jobTypes.fixed')}</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded-md text-[#006b5c] focus:ring-[#00bfa5]"
                      checked={filters.jobType.hourly}
                      onChange={(e) => setFilters({ ...filters, jobType: { ...filters.jobType, hourly: e.target.checked } })}
                    />
                    <span>{t('findJobs.jobTypes.hourly')}</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-[#6c7a76] mb-3 block">{t('findJobs.budgetRange')}</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder={t('findJobs.minBudget')}
                    className="w-full bg-slate-50 border-none rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#00bfa5]"
                    value={filters.minBudget}
                    onChange={(e) => setFilters({ ...filters, minBudget: e.target.value })}
                  />
                  <input
                    type="number"
                    placeholder={t('findJobs.maxBudget')}
                    className="w-full bg-slate-50 border-none rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#00bfa5]"
                    value={filters.maxBudget}
                    onChange={(e) => setFilters({ ...filters, maxBudget: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-[#6c7a76] mb-3 block">{t('profile.location')}</label>
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 material-symbols-outlined text-xs text-slate-400">location_on</span>
                  <input
                    type="text"
                    placeholder={`${t('findJobs.searchPlaceholder')}...`}
                    className="w-full bg-slate-50 border-none rounded-lg pl-8 p-2 text-xs focus:ring-1 focus:ring-[#00bfa5]"
                    value={filters.location}
                    onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-[#6c7a76] mb-3 block">{t('postJob.expLevel')}</label>
                <div className="space-y-2">
                  {expLevelsList.map(level => (
                    <label key={level.value} className="flex items-center gap-2 text-sm cursor-pointer hover:text-[#00bfa5] transition-colors">
                      <input
                        type="checkbox"
                        className="rounded text-[#006b5c] focus:ring-[#00bfa5]"
                        checked={filters.experience_levels.includes(level.value)}
                        onChange={(e) => {
                          const newLevels = e.target.checked
                            ? [...filters.experience_levels, level.value]
                            : filters.experience_levels.filter(l => l !== level.value);
                          setFilters({ ...filters, experience_levels: newLevels });
                        }}
                      />
                      <span>{level.label}</span>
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
                {t('findJobs.matchedDesc', { count: filteredJobs.length })}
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
              {t('findJobs.resetFilters')}
            </button>
          </div>
        </aside>

        {/* Main Content: Job List */}
        <div className="flex-1 space-y-8">
          {/* Header & Search */}
          <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-8">
            <div className="flex-1 w-full">
              <h1 className="text-4xl font-black tracking-tight mb-2">{t('findJobs.title')}</h1>
              <p className="text-[#6c7a76] mb-6">
                {t('findJobs.subtitle')}
              </p>

              <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <div className="relative w-full md:max-w-2xl">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#6c7a76]">search</span>
                  <input
                    type="text"
                    placeholder={t('findJobs.searchPlaceholder')}
                    className="w-full bg-white border-none rounded-2xl pl-12 pr-4 py-4 shadow-sm focus:ring-2 focus:ring-[#00bfa5] transition-all text-lg"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-sm font-bold text-slate-500">
                    {filteredJobs.length} {t('findJobs.jobsMatched')}
                  </span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value={t('findJobs.newest')}>{t('findJobs.newest')}</option>
                    <option value={t('findJobs.highestSalary')}>{t('findJobs.highestSalary')}</option>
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
                <h3 className="text-xl font-bold mb-2">{t('findJobs.noJobsTitle')}</h3>
                <p className="text-[#6c7a76]">{t('findJobs.noJobs')}</p>
              </div>
            ) : (
              displayedJobs.map((job) => {
                const matchScore = calculateMatchingScore(job);
                return (
                  <div key={job.id} className="group bg-white p-8 rounded-3xl border border-outline-variant/10 hover:border-[#00bfa5]/30 transition-all hover:shadow-xl hover:translate-y-[-4px] relative overflow-hidden">
                    {/* AI Match Badge */}
                    <div className={`absolute top-0 right-0 px-6 py-2 rounded-bl-3xl font-bold flex items-center gap-2 transition-all ${
                      matchScore >= 80 ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' :
                      matchScore >= 50 ? 'bg-amber-100 text-amber-700' :
                      'bg-rose-100 text-rose-700'
                    }`}>
                      <span className="material-symbols-outlined text-sm animate-pulse">auto_awesome</span>
                      {matchScore}% {t('findJobs.match')}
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
                        <span className="text-xs font-bold uppercase tracking-widest text-[#00bfa5]">{job.project_type || t('findJobs.project')}</span>
                        <span className="text-[#6c7a76]">•</span>
                        <span className="text-xs text-[#6c7a76]">{t('findJobs.posted')} {formatTimeAgo(job.created_at)}</span>
                      </div>
                      <h2 className="text-2xl font-bold mb-1 group-hover:text-[#006b5c] transition-colors">{job.title}</h2>
                      <h3 className="text-sm font-semibold text-slate-500 mb-3">{job.company?.company_name || t('findJobs.employer')}</h3>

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
                          <span className="text-xs text-slate-400 italic">{t('findJobs.noSkills')}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                          <span className="material-symbols-outlined text-sm">payments</span>
                          {formatCurrency(job.budget)}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-[#6c7a76]">
                          <span className="material-symbols-outlined text-sm">work</span>
                          {job.duration || t('findJobs.contact')}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-[#6c7a76]">
                          <span className="material-symbols-outlined text-sm">location_on</span>
                          {job.location || t('common.remote')}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col justify-end items-center gap-3 min-w-[180px]">
                      <Link 
                        to={`/jobs/${job.id}`} 
                        className="w-full bg-[#e0f7f1] text-[#006b5c] py-3 rounded-full font-bold text-center hover:bg-[#c9f0e6] transition-colors shadow-sm"
                      >
                        {t('findJobs.viewDetail')}
                      </Link>
                      
                      {appliedJobIds.includes(job.id) ? (
                        <div className="w-full flex flex-col items-center gap-2">
                            <button
                                                            disabled
                                                            className="w-full bg-[#f9a825] text-white py-3 rounded-full font-bold shadow-md flex items-center justify-center gap-2"
                                                          >
                                                            <span className="material-symbols-outlined text-sm">schedule</span>
                                                            {t('findJobs.applying')}
                                                          </button>
                                                          <button 
                                                            onClick={() => handleCancelApply(job.id)}
                                                            className="text-xs font-bold text-[#d81b60] hover:underline"
                                                          >
                                                            {t('findJobs.cancelApply')}
                                                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleApply(job.id)}
                          disabled={applyingId === job.id}
                          className="w-full bg-emerald-600 text-white py-3 rounded-full font-bold shadow-lg shadow-emerald-600/10 hover:bg-emerald-700 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                        >
                          {applyingId === job.id ? t('findJobs.sending') : t('findJobs.quickApply')}
                        </button>
                      )}
                    </div>

                    {/* Nút Save Job (Floating Heart) */}
                    <button 
                      onClick={() => toggleSaveJob(job.id)}
                      className={`absolute top-14 right-5 p-2 rounded-full border transition-all hover:scale-110 active:scale-90 shadow-sm ${
                        savedJobIds.includes(job.id)
                        ? 'bg-rose-50 border-rose-200 text-rose-500'
                        : 'bg-white border-slate-100 text-slate-400 hover:text-rose-400'
                      }`}
                      title={savedJobIds.includes(job.id) ? t('findJobs.unsave') : t('findJobs.saveJob')}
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
                {t('findJobs.loadMore')}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default FindJobs;
