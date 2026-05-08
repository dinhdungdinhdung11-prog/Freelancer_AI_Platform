import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import FreelancerSidebar from '../components/FreelancerSidebar';
import { useTranslation } from 'react-i18next';

function Profile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [profileId, setProfileId] = useState(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [bio, setBio] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [avatarPreview, setAvatarPreview] = useState('https://lh3.googleusercontent.com/aida-public/AB6AXuC-MhNNQulRCx2S2CK32812Y5J00-GpZ-_yFYLI8wcSFTylibabGaxA0nyg6C9pHHyWMdx2xJN_WOklnvipGC9dIJm6CB6Fq4vU_5NoTqP5xxU3eeFBUmApcd2Ghrb6zd-esszLe7_KSIzu2DfwK3G-qfSg8frPktaYEPRv2Ck6bJiExHutJnr9nx3mWRpYauqezlKBuhdthZihFhtYmi6KiVDwya8qP_JcLPlYUuR7X_tjmLVD3m4-oFH_Qsra9xYY1gH2ujld65W_');
  const [avatarFile, setAvatarFile] = useState(null);
  const [cvName, setCvName] = useState('Chưa có CV đính kèm');
  const [cvFile, setCvFile] = useState(null);
  const [aiSummary, setAiSummary] = useState('');
  const [isExtractingCV, setIsExtractingCV] = useState(false);
  const [isGeneratingBio, setIsGeneratingBio] = useState(false);
  const [aiSkills, setAiSkills] = useState([]);
  const [isGeneratingSkills, setIsGeneratingSkills] = useState(false);
  const [experienceList, setExperienceList] = useState([]);
  const [educationList, setEducationList] = useState([]);
  const [professionalTitle, setProfessionalTitle] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [location, setLocation] = useState('');
  const [skills, setSkills] = useState([]);
  const [experienceLevel, setExperienceLevel] = useState('Junior');
  const [newSkill, setNewSkill] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const userId = sessionStorage.getItem('user_id');

  const handleLogout = (e) => {
    if (e) e.preventDefault();
    if (window.confirm(t('common.logoutConfirm'))) {
      sessionStorage.clear();
      navigate('/');
    }
  };

  const [profileData, setProfileData] = useState(null); // To pass to sidebar

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const [profileRes, notifRes] = await Promise.all([
          api.get('freelancers/'),
          api.get('notifications/').catch(() => ({ data: { results: [] } }))
        ]);
        
        setNotifications(notifRes.data.results || notifRes.data || []);

        const allProfiles = profileRes.data.results || profileRes.data;
        const myLocProfile = allProfiles.find(p => String(p.user) === String(userId));
        if (myLocProfile) {
          setProfileId(myLocProfile.id);
          setFirstName(myLocProfile.first_name || myLocProfile.user_info?.first_name || '');
          setLastName(myLocProfile.last_name || myLocProfile.user_info?.last_name || '');
          setBio(myLocProfile.bio || '');
          setPortfolioUrl(myLocProfile.portfolio_url || '');
          setAiSummary(myLocProfile.ai_summary_report || '');
          if (myLocProfile.cv_url) {
            setCvName(myLocProfile.cv_url.split('/').pop() || t('profile.noCV'));
          }
          if (myLocProfile.avatar) {
            setAvatarPreview(myLocProfile.avatar);
          }
          setExperienceList((myLocProfile.work_experiences || []).map(exp => ({
            ...exp,
            title: exp.position, // Map position to title for FE state
            isEditing: false
          })));
          setEducationList((myLocProfile.educations || []).map(edu => ({
            ...edu,
            isEditing: false
          })));
          setProfessionalTitle(myLocProfile.professional_title || '');
          setHourlyRate(myLocProfile.hourly_rate || '');
          setLocation(myLocProfile.location || '');
          setSkills(myLocProfile.skill_list || []);
          setExperienceLevel(myLocProfile.experience_level || 'Junior');
          setProfileData(myLocProfile);
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
      }
    };
    if (userId) fetchProfile();
  }, [userId]);

  const handleSave = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      await api.patch(`freelancers/${profileId}/`, { 
        first_name: firstName,
        last_name: lastName,
        bio: bio,
        portfolio_url: portfolioUrl,
        work_experiences: experienceList.map(exp => ({
            company: exp.company,
            position: exp.title,
            duration: exp.duration,
            description: exp.description
        })),
        educations: educationList.map(edu => ({
            school: edu.school,
            degree: edu.title,
            duration: edu.duration,
            description: edu.description
        })),
        professional_title: professionalTitle,
        hourly_rate: hourlyRate,
        location: location,
        skills: skills,
        experience_level: experienceLevel
      });

      if (avatarFile || cvFile) {
        const formData = new FormData();
        if (avatarFile) formData.append('avatar', avatarFile);
        if (cvFile) formData.append('cv_url', cvFile);

        await api.patch(`freelancers/${profileId}/`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      }

      alert("Đã cập nhật thành công!");
    } catch (error) {
      console.error("Error saving profile:", error);
      alert("Có lỗi khi lưu!");
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleCvChange = async (e) => {
    const file = e.target.files[0];
    if (file && profileId) {
      setCvFile(file);
      setCvName(file.name);
      
      // AUTO-FILL FLOW: Upload immediately then Extract
      setLoading(true);
      setIsExtractingCV(true);
      try {
        const formData = new FormData();
        formData.append('cv_url', file);
        await api.patch(`freelancers/${profileId}/`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        const res = await api.post(`freelancers/${profileId}/extract_cv/`);
        if (res.data.status === 'success') {
          setAiSummary(res.data.ai_summary);
          alert("AI đã trích xuất thông tin từ CV thành công! Hãy kiểm tra lại Bio và Kỹ năng của bạn.");
          // Refresh profile data to get AI suggested bio/skills if any
          window.location.reload(); 
        }
      } catch (error) {
        console.error("AI Auto-fill failed:", error);
      } finally {
        setLoading(false);
        setIsExtractingCV(false);
      }
    }
  };

  const handleExtractCV = async () => {
    if (!profileId) return;
    setIsExtractingCV(true);
    try {
      const res = await api.post(`freelancers/${profileId}/extract_cv/`);
      if (res.data.status === 'success') {
        const newSummary = res.data.ai_summary;
        setAiSummary(newSummary);
        alert("Phân tích AI từ file PDF thành công!");
      } else {
        alert(res.data.error || "Gặp lỗi khi phân tích.");
      }
    } catch (error) {
      console.error(error);
      alert("Đã có lỗi khi phân tích. (Xin lưu ý file PDF cần phải bấm Lưu trước khi gọi phân tích AI)");
    } finally {
      setIsExtractingCV(false);
    }
  };

  const handleAddSkill = (e) => {
    if (e.key === 'Enter' && newSkill.trim()) {
       const skillToAdd = newSkill.trim();
       // Kiểm tra trùng lặp (không phân biệt hoa thường)
       if (!skills.some(s => s.toLowerCase() === skillToAdd.toLowerCase())) {
         setSkills([...skills, skillToAdd]);
       } else {
        alert(t('profile.skillExists'));
       }
       setNewSkill('');
    }
  };
  
  const handleRemoveSkill = (skillToRemove) => {
     setSkills(skills.filter(s => s !== skillToRemove));
  };

  const handleGenerateBio = async () => {
    if (!profileId) return;
    setIsGeneratingBio(true);
    try {
      const res = await api.post(`freelancers/${profileId}/generate_bio/`);
      if (res.data.status === 'success') {
        setBio(res.data.bio);
      } else {
        alert(res.data.error || "Gặp lỗi khi tạo Bio.");
      }
    } catch (error) {
      console.error(error);
      alert("Lỗi khi kết nối với AI (Bio). Bạn hãy chắc chắn đã lưu thông tin chuyên môn ít nhất 1 lần.");
    } finally {
      setIsGeneratingBio(false);
    }
  };

  const handleSuggestSkills = async () => {
    if (!profileId) return;
    setIsGeneratingSkills(true);
    try {
      const res = await api.post(`freelancers/${profileId}/suggest_skills/`);
      if (res.data.status === 'success') {
        setAiSkills(res.data.skills);
      } else {
        alert(res.data.error || "Gặp lỗi khi lấy gợi ý.");
      }
    } catch (error) {
      console.error(error);
      alert("Lỗi khi kết nối với AI (Skills).");
    } finally {
      setIsGeneratingSkills(false);
    }
  };

  const addExperience = () => {
    setExperienceList([{ id: Date.now().toString(), title: '', company: '', duration: '', description: '', isEditing: true }, ...experienceList]);
  };
  const updateExperience = (id, field, value) => {
    setExperienceList(experienceList.map(exp => exp.id === id ? { ...exp, [field]: value } : exp));
  };
  const removeExperience = (id) => {
    setExperienceList(experienceList.filter(exp => exp.id !== id));
  };

  const addEducation = () => {
    setEducationList([{ id: Date.now().toString(), title: '', school: '', duration: '', description: '', isEditing: true }, ...educationList]);
  };
  const updateEducation = (id, field, value) => {
    setEducationList(educationList.map(edu => edu.id === id ? { ...edu, [field]: value } : edu));
  };
  const removeEducation = (id) => {
    setEducationList(educationList.filter(edu => edu.id !== id));
  };

  return (
    <div className="bg-surface text-on-background antialiased selection:bg-primary-container selection:text-on-primary-container min-h-screen">
      {/* SideNavBar */}
      <FreelancerSidebar 
        profile={profileData} 
        username={sessionStorage.getItem('username') || 'Freelancer'} 
        handleLogout={handleLogout} 
      />

      {/* TopNavBar */}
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
            {notifications.filter(n => !n.is_read).length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border border-white"></span>
            )}
          </button>
          <button className="p-2 text-slate-500 hover:bg-teal-50/50 rounded-full transition-colors active:scale-95 duration-200">
            <span className="material-symbols-outlined">dark_mode</span>
          </button>
          <div className="h-8 w-[1px] bg-outline-variant/30 mx-2"></div>
          <span className="text-sm font-medium tracking-tight text-teal-600">
            {profileData?.full_name || t('sidebar.profile')}
          </span>
          <img
            alt="User avatar"
            className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/10"
            src={avatarPreview}
          />
        </div>
      </nav>

      {/* Main Content */}
      <main className="md:ml-64 pt-24 pb-20 px-4 md:px-10 lg:px-20 max-w-7xl mx-auto">
        {/* Header Section */}
        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight text-on-surface mb-2">{t('sidebar.profile')}</h1>
            <p className="text-on-surface-variant text-lg">Update your information to increase AI matching with top employers.</p>
          </div>
          <div className="flex gap-4">
            <Link className="text-primary font-bold hover:underline flex items-center gap-2" to="#">
              <span className="material-symbols-outlined">visibility</span>
              View public profile
            </Link>
            <button 
              onClick={handleSave}
              disabled={loading}
              className="bg-primary text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-teal-800 transition-all active:scale-95 flex items-center gap-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
              ) : (
                <span className="material-symbols-outlined text-sm">save</span>
              )}
              {loading ? t('companyProfile.syncing') : t('profile.save')}
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Core Identity */}
          <div className="lg:col-span-8 space-y-8">
            {/* Hero Section Card */}
            <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm transition-all hover:bg-surface-bright border border-transparent hover:border-outline-variant/15">
              <div className="flex flex-col md:flex-row gap-8 items-start">
                <label className="relative group cursor-pointer block">
                  <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
                  <div className="w-32 h-32 rounded-full bg-surface-container-high overflow-hidden border-4 border-surface shadow-md">
                    <img alt="User avatar" className="w-full h-full object-cover" src={avatarPreview}/>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="material-symbols-outlined text-white text-3xl">photo_camera</span>
                  </div>
                </label>
                <div className="flex-1 w-full space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-on-surface-variant px-1">Full Name</label>
                      <div className="flex gap-2">
                        <input 
                          className="w-1/3 bg-surface-container-low border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-medium" 
                          placeholder={t('profile.lastName')} 
                          type="text" 
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                        />
                        <input 
                          className="w-2/3 bg-surface-container-low border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-medium" 
                          placeholder={t('profile.firstName')} 
                          type="text" 
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-on-surface-variant px-1">{t('profile.professionalTitle')}</label>
                      <input 
                        className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-medium" 
                        placeholder="VD: UI/UX Designer" 
                        type="text" 
                        value={professionalTitle}
                        onChange={e => setProfessionalTitle(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-on-surface-variant px-1">{t('profile.hourlyRate')} ($/hr)</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">$</span>
                        <input 
                          className="w-full bg-surface-container-low border-none rounded-xl pl-8 pr-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-medium" 
                          type="number" 
                          value={hourlyRate}
                          onChange={e => setHourlyRate(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-on-surface-variant px-1">{t('profile.location')}</label>
                      <input 
                        list="location-options"
                        className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-medium" 
                        placeholder="Select or enter location" 
                        value={location}
                        onChange={e => setLocation(e.target.value)}
                      />
                      <datalist id="location-options">
                        <option value="TP. Hồ Chí Minh, Việt Nam" />
                        <option value="Hà Nội, Việt Nam" />
                        <option value="Đà Nẵng, Việt Nam" />
                        <option value="Làm việc từ xa" />
                      </datalist>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-on-surface-variant px-1">Experience Level (Seniority)</label>
                      <select 
                        className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-bold text-primary" 
                        value={experienceLevel}
                        onChange={e => setExperienceLevel(e.target.value)}
                      >
                        <option value="Intern">Intern</option>
                        <option value="Fresher">Fresher</option>
                        <option value="Junior">Junior</option>
                        <option value="Senior">Senior</option>
                        <option value="Leader">Leader</option>
                        <option value="Manager">Manager</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Bio Section */}
            <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-on-surface tracking-tight">{t('profile.bio')}</h2>
                <button 
                  onClick={handleGenerateBio}
                  disabled={isGeneratingBio}
                  className="bg-primary-container text-on-primary-container hover:bg-primary hover:text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 transition-all disabled:opacity-50"
                >
                  <span className={`material-symbols-outlined text-[14px] ${isGeneratingBio ? 'animate-spin' : ''}`}>{isGeneratingBio ? 'sync' : 'auto_awesome'}</span> 
                  {isGeneratingBio ? t('profile.aiWriting') : t('profile.aiWrite')}
                </button>
              </div>
              <div className="w-full bg-surface-container-low rounded-xl p-4 min-h-[200px] border border-transparent focus-within:border-primary-container transition-all">
                <div className="flex gap-4 border-b border-outline-variant/20 pb-2 mb-4">
                  <span className="material-symbols-outlined cursor-pointer hover:text-primary">format_bold</span>
                  <span className="material-symbols-outlined cursor-pointer hover:text-primary">format_italic</span>
                  <span className="material-symbols-outlined cursor-pointer hover:text-primary">format_list_bulleted</span>
                  <span className="material-symbols-outlined cursor-pointer hover:text-primary">link</span>
                </div>
                <textarea 
                  className="w-full bg-transparent border-none focus:ring-0 resize-none h-40 font-body leading-relaxed text-on-surface-variant outline-none" 
                  placeholder={t('profile.bioPlaceholder')} 
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                ></textarea>
              </div>
            </section>

            {/* Experience & Education */}
            <section className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <h2 className="text-xl font-extrabold text-on-surface tracking-tight">{t('profile.experienceEducation')}</h2>
                <div className="flex gap-3">
                  <button onClick={addEducation} className="flex items-center gap-2 bg-surface-container-high text-on-surface px-4 py-2 rounded-full text-sm font-bold hover:bg-surface-container-highest transition-all">
                    <span className="material-symbols-outlined text-sm">add</span> {t('profile.addEducation')}
                  </button>
                  <button onClick={addExperience} className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-full text-sm font-bold hover:shadow-md transition-all">
                    <span className="material-symbols-outlined text-sm">add</span> {t('profile.addExperience')}
                  </button>
                </div>
              </div>
              <div className="space-y-4">
                {/* Experience Items */}
                {experienceList.map((exp) => (
                  <div key={exp.id} className="bg-surface-container-lowest rounded-lg p-6 relative group border-l-4 border-primary shadow-sm">
                    {exp.isEditing ? (
                      <div className="space-y-3">
                        <input className="w-full bg-surface-container font-bold text-lg rounded px-3 py-2 outline-none focus:ring-1 focus:ring-primary" value={exp.title} onChange={e => updateExperience(exp.id, 'title', e.target.value)} placeholder="Vị trí (VD: Senior Web Developer)" />
                        <input className="w-full bg-surface-container text-primary font-medium rounded px-3 py-2 outline-none focus:ring-1 focus:ring-primary" value={exp.company} onChange={e => updateExperience(exp.id, 'company', e.target.value)} placeholder="Công ty (VD: TechFlow Solutions • Toàn thời gian)" />
                        <input className="w-full bg-surface-container text-on-surface-variant text-sm font-medium rounded px-3 py-2 outline-none focus:ring-1 focus:ring-primary" value={exp.duration} onChange={e => updateExperience(exp.id, 'duration', e.target.value)} placeholder="Thời gian (VD: Tháng 6 2021 - Hiện tại)" />
                        <textarea className="w-full bg-surface-container text-on-surface-variant leading-relaxed rounded px-3 py-2 outline-none focus:ring-1 focus:ring-primary resize-none h-24" value={exp.description} onChange={e => updateExperience(exp.id, 'description', e.target.value)} placeholder="Mô tả công việc..."></textarea>
                        <button onClick={() => updateExperience(exp.id, 'isEditing', false)} className="bg-primary text-white px-4 py-2 rounded font-bold text-sm">Xong</button>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between mb-4">
                          <div>
                            <h3 className="font-bold text-lg text-on-surface">{exp.title || 'Vị trí chưa có tên'}</h3>
                            <p className="text-primary font-medium">{exp.company || 'Công ty chưa cung cấp'}</p>
                          </div>
                          <p className="text-on-surface-variant text-sm font-medium">{exp.duration}</p>
                        </div>
                        <p className="text-on-surface-variant leading-relaxed whitespace-pre-wrap">{exp.description}</p>
                      </>
                    )}
                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                      <span onClick={() => updateExperience(exp.id, 'isEditing', !exp.isEditing)} className="material-symbols-outlined p-2 hover:bg-surface-container text-on-surface-variant cursor-pointer rounded-full">edit</span>
                      <span onClick={() => removeExperience(exp.id)} className="material-symbols-outlined p-2 hover:bg-error-container/20 text-error cursor-pointer rounded-full">delete</span>
                    </div>
                  </div>
                ))}
                
                {/* Education Items */}
                {educationList.map((edu) => (
                  <div key={edu.id} className="bg-surface-container-lowest rounded-lg p-6 relative group border-l-4 border-secondary shadow-sm">
                    {edu.isEditing ? (
                      <div className="space-y-3">
                        <input className="w-full bg-surface-container font-bold text-lg rounded px-3 py-2 outline-none focus:ring-1 focus:ring-secondary" value={edu.title} onChange={e => updateEducation(edu.id, 'title', e.target.value)} placeholder="Bằng cấp (VD: Thạc sĩ Khoa học Máy tính)" />
                        <input className="w-full bg-surface-container text-secondary font-medium rounded px-3 py-2 outline-none focus:ring-1 focus:ring-secondary" value={edu.school} onChange={e => updateEducation(edu.id, 'school', e.target.value)} placeholder="Trường học (VD: Đại học Bách Khoa TP.HCM)" />
                        <input className="w-full bg-surface-container text-on-surface-variant text-sm font-medium rounded px-3 py-2 outline-none focus:ring-1 focus:ring-secondary" value={edu.duration} onChange={e => updateEducation(edu.id, 'duration', e.target.value)} placeholder="Thời gian (VD: 2018 - 2020)" />
                        <textarea className="w-full bg-surface-container text-on-surface-variant leading-relaxed rounded px-3 py-2 outline-none focus:ring-1 focus:ring-secondary resize-none h-24" value={edu.description} onChange={e => updateEducation(edu.id, 'description', e.target.value)} placeholder="Mô tả học vấn..."></textarea>
                        <button onClick={() => updateEducation(edu.id, 'isEditing', false)} className="bg-secondary text-white px-4 py-2 rounded font-bold text-sm">Xong</button>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between mb-4">
                          <div>
                            <h3 className="font-bold text-lg text-on-surface">{edu.title || 'Bằng cấp chưa có tên'}</h3>
                            <p className="text-secondary font-medium">{edu.school || 'Trường chưa cung cấp'}</p>
                          </div>
                          <p className="text-on-surface-variant text-sm font-medium">{edu.duration}</p>
                        </div>
                        <p className="text-on-surface-variant leading-relaxed whitespace-pre-wrap">{edu.description}</p>
                      </>
                    )}
                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                      <span onClick={() => updateEducation(edu.id, 'isEditing', !edu.isEditing)} className="material-symbols-outlined p-2 hover:bg-surface-container text-on-surface-variant cursor-pointer rounded-full">edit</span>
                      <span onClick={() => removeEducation(edu.id)} className="material-symbols-outlined p-2 hover:bg-error-container/20 text-error cursor-pointer rounded-full">delete</span>
                    </div>
                  </div>
                ))}
                
                {experienceList.length === 0 && educationList.length === 0 && (
                  <p className="text-center text-sm font-medium text-slate-500 py-6">{t('profile.emptyExp')}</p>
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Skills, Portfolio, CV */}
          <div className="lg:col-span-4 space-y-8">
            {/* Skills Section */}
            <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
              <h2 className="text-lg font-extrabold text-on-surface tracking-tight mb-6">{t('profile.skills')}</h2>
              <div className="flex flex-wrap gap-2 mb-6">
                {skills.map((skill, index) => (
                  <div key={`${skill}-${index}`} className="flex items-center gap-1 bg-primary-container/10 text-primary-fixed-variant px-3 py-1.5 rounded-full text-xs font-bold border border-primary-container/20">
                    {skill} <span className="material-symbols-outlined text-sm cursor-pointer" onClick={() => handleRemoveSkill(skill)}>close</span>
                  </div>
                ))}
              </div>
              <div className="space-y-4">
                <div className="relative">
                  <input 
                    className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary-container transition-all outline-none" 
                    placeholder={t('profile.skillPlaceholder')} 
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={handleAddSkill}
                  />
                  <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant">add_circle</span>
                </div>
                <div className="bg-surface-container rounded-xl p-4 border border-primary-container/30">
                  <div className="flex justify-between items-center mb-3">
                    <p className="text-[0.625rem] font-black uppercase text-primary flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">auto_awesome</span> {t('profile.aiSuggest')}
                    </p>
                    <button 
                      onClick={handleSuggestSkills}
                      disabled={isGeneratingSkills}
                      className="text-[0.625rem] font-bold bg-primary text-white px-2 py-1 rounded-md hover:bg-primary-container transition-all flex items-center gap-1 disabled:opacity-50"
                    >
                       <span className={`material-symbols-outlined text-[12px] ${isGeneratingSkills ? "animate-spin" : ""}`}>{isGeneratingSkills ? "sync" : "refresh"}</span> 
                       {isGeneratingSkills ? t('profile.extracting') : t('profile.aiSuggest')}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {aiSkills.map(skill => (
                      <span 
                        key={skill}
                        onClick={() => !skills.includes(skill) && setSkills([...skills, skill])} 
                        className="bg-white px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold cursor-pointer hover:bg-primary-container hover:text-white transition-colors border shadow-sm flex items-center gap-1"
                      >
                         {skill} <span className="material-symbols-outlined text-[10px]">add</span>
                      </span>
                    ))}
                    {aiSkills.length === 0 && !isGeneratingSkills && (
                      <span className="text-[10px] text-on-surface-variant italic">Hãy điền Bio, Vị trí chuyên môn và Bấm "Gợi ý AI"</span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Portfolio Grid */}
            <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
              <h2 className="text-lg font-extrabold text-on-surface tracking-tight mb-6">{t('profile.portfolio')}</h2>
              
              <div className="mb-6 space-y-2">
                 <label className="text-xs font-bold tracking-widest uppercase text-on-surface-variant px-1">{t('profile.portfolio')}</label>
                 <input 
                   className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-medium" 
                   placeholder="e.g. https://behance.net/you" 
                   type="text"
                   value={portfolioUrl}
                   onChange={e => setPortfolioUrl(e.target.value)}
                 />
              </div>

              <div className="grid grid-cols-2 gap-4 opacity-50 relative pointer-events-none">
                <div className="absolute inset-0 flex items-center justify-center z-10">
                   <span className="bg-surface px-4 py-2 text-xs font-bold rounded-lg shadow-sm">Bản mẫu giao diện (Bản nháp)</span>
                </div>
                <div className="aspect-square bg-surface-container-low rounded-xl overflow-hidden group relative cursor-pointer border border-transparent hover:border-primary/20 transition-all">
                  <img alt="Portfolio 1" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDBzvhGhpsXQ_T_PIyHGCyZ-z9TzwLLNOprBrhQItSaiXdxlAEIV0YY9ZzVsP-xPN2gnBFa4X_yTKL_gtruJdpFOYNoLWmCQh0x91Y1acA-xGrF-aUuwUpnLPw7LaxIroKBu3eopGcfZjwSu-j1K87ZHbxsRo5kzb_ymXOdaSra0U4NWmkOU53ZbSqPN5vTTqEZZYxnx3y6A60XlFE07QYZsOQMY3abBH88Zx_7bKXWFsdMuSMJGTOmJZWyoU3pHHSOMnBuXsYts80d"/>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                    <p className="text-white text-[10px] font-bold">E-commerce App</p>
                  </div>
                </div>
                <div className="aspect-square bg-surface-container-low rounded-xl overflow-hidden group relative cursor-pointer border border-transparent hover:border-primary/20 transition-all">
                  <img alt="Portfolio 2" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBwOXqawkvJftIWJ9KFOqfxUiIDZadyweP1ePcNuba68I6kYmAgYfB_RQNNRXU1KEEcgJroMv7SGly2S7byyTJqk9ah11dYG7wkgze4vyhJv0sZuxr6UOuaORMQssdoPlcezYBDOo8grjEqZwOVEM7d5u67cRw91rTltRC6coCuVoP9LoIkFfcNRhO3Dt23SPq4QBblSlkdrq3kb91mtcOUvRqigSRgRF3mSU4gC1Ty6Q512iTizYeSlQZTFs6m5jbmDLEyaPBtOdS5"/>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                    <p className="text-white text-[10px] font-bold">Fintech Dash</p>
                  </div>
                </div>
                <div className="aspect-square rounded-xl border-2 border-dashed border-outline-variant flex flex-col items-center justify-center gap-2 text-on-surface-variant hover:bg-surface-container-high hover:border-primary transition-all cursor-pointer">
                  <span className="material-symbols-outlined text-3xl">add_circle</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest">{t('nav.signUp')}</span>
                </div>
              </div>
            </section>

            {/* CV Section */}
            <section className="bg-gradient-to-br from-secondary/5 to-primary/5 rounded-lg p-8 border border-white/50 shadow-sm relative overflow-hidden">
              <div className="relative z-10">
                <h2 className="text-lg font-extrabold text-on-surface tracking-tight mb-4">{t('profile.cvTitle')}</h2>
                <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 flex items-center gap-4 mb-4 border border-outline-variant/10">
                  <span className="material-symbols-outlined text-4xl text-error">picture_as_pdf</span>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-bold truncate">{cvName}</p>
                    <p className="text-[10px] text-on-surface-variant">Last updated in system</p>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant cursor-pointer hover:text-error hover:bg-error/10 p-1 rounded-full">delete</span>
                </div>

                {aiSummary && (
                  <div className="bg-surface-container-low p-4 rounded-xl mb-4 text-xs text-on-surface-variant max-h-32 overflow-y-auto w-full leading-relaxed border border-primary/20">
                    <p className="font-bold text-primary mb-1">AI Report:</p>
                    <p className="whitespace-pre-wrap">{aiSummary}</p>
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  <label className="w-full bg-white border border-outline-variant px-4 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-surface-container transition-all cursor-pointer">
                    <input type="file" className="hidden" accept=".pdf,.doc,.docx" onChange={handleCvChange} />
                    <span className="material-symbols-outlined">upload_file</span> {t('profile.uploadCV')}
                  </label>

                  <button 
                    onClick={handleExtractCV} 
                    disabled={isExtractingCV}
                    className="w-full bg-secondary-container text-on-secondary-container px-4 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:shadow-lg transition-all disabled:opacity-50">
                    <span className="material-symbols-outlined">psychology</span> {isExtractingCV ? t('profile.extracting') : t('profile.extractCV')}
                  </button>
                </div>
              </div>
              {/* Decorative element */}
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-primary/10 blur-3xl rounded-full"></div>
            </section>
          </div>
        </div>

        {/* Sticky Footer Action */}
        <div className="fixed bottom-0 left-0 w-full bg-white/90 backdrop-blur-md border-t border-outline-variant/10 px-8 py-4 flex items-center justify-center md:justify-end gap-6 z-40">
          <Link className="text-on-surface-variant font-medium hover:text-primary transition-colors text-sm" to="#">{t('companyProfile.cancel')}</Link>
          <button 
            onClick={handleSave}
            disabled={loading}
            className="bg-gradient-to-r from-primary to-primary-container text-on-primary px-12 py-4 rounded-full font-black text-lg shadow-[0_10px_30px_rgba(0,107,92,0.3)] hover:shadow-[0_15px_40px_rgba(0,107,92,0.4)] hover:-translate-y-1 transition-all active:translate-y-0 active:scale-95">
            {loading ? t('companyProfile.syncing') : t('profile.save')}
          </button>
        </div>
      </main>
    </div>
  );
}

export default Profile;