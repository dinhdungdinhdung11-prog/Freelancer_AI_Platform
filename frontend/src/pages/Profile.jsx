import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

function Profile() {
  const [profileId, setProfileId] = useState(null);
  const [fullName, setFullName] = useState('');
  const [experienceList, setExperienceList] = useState([]);
  const [educationList, setEducationList] = useState([]);
  const [loading, setLoading] = useState(false);
  const userId = localStorage.getItem('user_id');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('freelancers/');
        const allProfiles = res.data.results || res.data;
        const myLocProfile = allProfiles.find(p => String(p.user) === String(userId));
        if (myLocProfile) {
          setProfileId(myLocProfile.id);
          setFullName(myLocProfile.full_name || '');
          setExperienceList(myLocProfile.experience || []);
          setEducationList(myLocProfile.education || []);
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
        full_name: fullName,
        experience: experienceList,
        education: educationList
      });
      alert("Đã cập nhật họ và tên thành công!");
    } catch (error) {
      console.error("Error saving profile:", error);
      alert("Có lỗi khi lưu!");
    } finally {
      setLoading(false);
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
      {/* TopNavBar */}
      <nav className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-xl shadow-sm flex items-center justify-between px-6 h-16">
        <div className="flex items-center gap-8">
          <span className="text-2xl font-black tracking-tighter text-teal-700">FreelanceAI</span>
          <div className="hidden md:flex gap-6">
            <Link className="text-slate-500 hover:text-teal-600 transition-all font-medium" to="/freelancer">Dashboard</Link>
            <Link className="text-teal-700 font-bold" to="/profile">Profile</Link>
            <Link className="text-slate-500 hover:text-teal-600 transition-all font-medium" to="#">Learning</Link>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-slate-500 p-2 hover:bg-teal-50/50 rounded-full cursor-pointer">notifications</span>
            <span className="material-symbols-outlined text-slate-500 p-2 hover:bg-teal-50/50 rounded-full cursor-pointer">settings</span>
          </div>
          <button 
            onClick={handleSave}
            disabled={loading}
            className="bg-white text-black px-6 py-2 rounded-full font-bold shadow-sm border border-slate-200 hover:shadow-md transition-all active:scale-95">
            {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pt-24 pb-20 px-4 md:px-10 lg:px-20 max-w-7xl mx-auto">
        {/* Header Section */}
        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight text-on-surface mb-2">Chỉnh sửa hồ sơ cá nhân</h1>
            <p className="text-on-surface-variant text-lg">Cập nhật thông tin của bạn để tăng khả năng kết nối với nhà tuyển dụng bằng AI.</p>
          </div>
          <div className="flex gap-4">
            <Link className="text-primary font-bold hover:underline flex items-center gap-2" to="#">
              <span className="material-symbols-outlined">visibility</span>
              Xem trước hồ sơ công khai
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Core Identity */}
          <div className="lg:col-span-8 space-y-8">
            {/* Hero Section Card */}
            <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm transition-all hover:bg-surface-bright border border-transparent hover:border-outline-variant/15">
              <div className="flex flex-col md:flex-row gap-8 items-start">
                <div className="relative group cursor-pointer">
                  <div className="w-32 h-32 rounded-full bg-surface-container-high overflow-hidden border-4 border-surface shadow-md">
                    <img alt="User avatar" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuC-MhNNQulRCx2S2CK32812Y5J00-GpZ-_yFYLI8wcSFTylibabGaxA0nyg6C9pHHyWMdx2xJN_WOklnvipGC9dIJm6CB6Fq4vU_5NoTqP5xxU3eeFBUmApcd2Ghrb6zd-esszLe7_KSIzu2DfwK3G-qfSg8frPktaYEPRv2Ck6bJiExHutJnr9nx3mWRpYauqezlKBuhdthZihFhtYmi6KiVDwya8qP_JcLPlYUuR7X_tjmLVD3m4-oFH_Qsra9xYY1gH2ujld65W_"/>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="material-symbols-outlined text-white text-3xl">photo_camera</span>
                  </div>
                </div>
                <div className="flex-1 w-full space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-on-surface-variant px-1">Họ và tên</label>
                      <input 
                        className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-medium" 
                        placeholder="Nhập tên của bạn" 
                        type="text" 
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-on-surface-variant px-1">Vị trí chuyên môn</label>
                      <input className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-medium" placeholder="VD: UI/UX Designer" type="text" defaultValue="Full-stack Developer | React & Node.js"/>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-on-surface-variant px-1">Mức lương theo giờ ($/hr)</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">$</span>
                        <input className="w-full bg-surface-container-low border-none rounded-xl pl-8 pr-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-medium" type="number" defaultValue="45"/>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-on-surface-variant px-1">Vị trí địa lý</label>
                      <select className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary-container outline-none transition-all font-medium appearance-none" defaultValue="TP. Hồ Chí Minh, Việt Nam">
                        <option value="TP. Hồ Chí Minh, Việt Nam">TP. Hồ Chí Minh, Việt Nam</option>
                        <option value="Hà Nội, Việt Nam">Hà Nội, Việt Nam</option>
                        <option value="Đà Nẵng, Việt Nam">Đà Nẵng, Việt Nam</option>
                        <option value="Làm việc từ xa">Làm việc từ xa</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Bio Section */}
            <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-on-surface tracking-tight">Giới thiệu bản thân</h2>
                <span className="text-primary text-sm font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">auto_awesome</span> AI Hỗ trợ viết
                </span>
              </div>
              <div className="w-full bg-surface-container-low rounded-xl p-4 min-h-[200px] border border-transparent focus-within:border-primary-container transition-all">
                <div className="flex gap-4 border-b border-outline-variant/20 pb-2 mb-4">
                  <span className="material-symbols-outlined cursor-pointer hover:text-primary">format_bold</span>
                  <span className="material-symbols-outlined cursor-pointer hover:text-primary">format_italic</span>
                  <span className="material-symbols-outlined cursor-pointer hover:text-primary">format_list_bulleted</span>
                  <span className="material-symbols-outlined cursor-pointer hover:text-primary">link</span>
                </div>
                <textarea className="w-full bg-transparent border-none focus:ring-0 resize-none h-40 font-body leading-relaxed text-on-surface-variant outline-none" placeholder="Hãy kể về kinh nghiệm và những giá trị bạn mang lại..." defaultValue="Tôi là một nhà phát triển Full-stack với hơn 5 năm kinh nghiệm trong việc xây dựng các ứng dụng web quy mô lớn. Tôi đam mê việc tạo ra các giao diện người dùng mượt mà và hệ thống backend tối ưu. Luôn sẵn sàng học hỏi các công nghệ AI mới nhất để áp dụng vào sản phẩm thực tế."></textarea>
              </div>
            </section>

            {/* Experience & Education */}
            <section className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <h2 className="text-xl font-extrabold text-on-surface tracking-tight">Kinh nghiệm & Học vấn</h2>
                <div className="flex gap-3">
                  <button onClick={addEducation} className="flex items-center gap-2 bg-surface-container-high text-on-surface px-4 py-2 rounded-full text-sm font-bold hover:bg-surface-container-highest transition-all">
                    <span className="material-symbols-outlined text-sm">add</span> Thêm học vấn
                  </button>
                  <button onClick={addExperience} className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-full text-sm font-bold hover:shadow-md transition-all">
                    <span className="material-symbols-outlined text-sm">add</span> Thêm kinh nghiệm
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
                  <p className="text-center text-sm font-medium text-slate-500 py-6">Bạn chưa có kinh nghiệm hay học vấn nào. Hãy nhấn thêm ở trên!</p>
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Skills, Portfolio, CV */}
          <div className="lg:col-span-4 space-y-8">
            {/* Skills Section */}
            <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
              <h2 className="text-lg font-extrabold text-on-surface tracking-tight mb-6">Kỹ năng chuyên môn</h2>
              <div className="flex flex-wrap gap-2 mb-6">
                {['React', 'Node.js', 'TypeScript', 'UI/UX'].map(skill => (
                  <div key={skill} className="flex items-center gap-1 bg-primary-container/10 text-primary-fixed-variant px-3 py-1.5 rounded-full text-xs font-bold border border-primary-container/20">
                    {skill} <span className="material-symbols-outlined text-sm cursor-pointer">close</span>
                  </div>
                ))}
              </div>
              <div className="space-y-4">
                <div className="relative">
                  <input className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary-container transition-all outline-none" placeholder="Tìm kiếm kỹ năng..." type="text"/>
                  <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
                </div>
                <div className="bg-surface-container rounded-xl p-4 border border-primary-container/30">
                  <p className="text-[0.625rem] font-black uppercase text-primary mb-3 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[12px]">auto_awesome</span> Gợi ý bởi AI
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="bg-white px-3 py-1 rounded-full text-xs font-medium cursor-pointer hover:bg-primary-container hover:text-white transition-colors">Python</span>
                    <span className="bg-white px-3 py-1 rounded-full text-xs font-medium cursor-pointer hover:bg-primary-container hover:text-white transition-colors">Docker</span>
                    <span className="bg-white px-3 py-1 rounded-full text-xs font-medium cursor-pointer hover:bg-primary-container hover:text-white transition-colors">AWS</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Portfolio Grid */}
            <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
              <h2 className="text-lg font-extrabold text-on-surface tracking-tight mb-6">Dự án Portfolio</h2>
              <div className="grid grid-cols-2 gap-4">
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
                  <span className="text-[10px] font-bold uppercase tracking-widest">Thêm mới</span>
                </div>
              </div>
            </section>

            {/* CV Section */}
            <section className="bg-gradient-to-br from-secondary/5 to-primary/5 rounded-lg p-8 border border-white/50 shadow-sm relative overflow-hidden">
              <div className="relative z-10">
                <h2 className="text-lg font-extrabold text-on-surface tracking-tight mb-4">CV & Hồ sơ đính kèm</h2>
                <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 flex items-center gap-4 mb-4 border border-outline-variant/10">
                  <span className="material-symbols-outlined text-4xl text-error">picture_as_pdf</span>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-bold truncate">Alex_Nguyen_CV_2024.pdf</p>
                    <p className="text-[10px] text-on-surface-variant">Đã tải lên 2 ngày trước • 1.2 MB</p>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant cursor-pointer hover:text-error">delete</span>
                </div>
                <div className="flex flex-col gap-3">
                  <button className="w-full bg-white border border-outline-variant px-4 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-surface-container transition-all">
                    <span className="material-symbols-outlined">upload_file</span> Tải CV mới
                  </button>
                  <button className="w-full bg-secondary-container text-on-secondary-container px-4 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:shadow-lg transition-all">
                    <span className="material-symbols-outlined">psychology</span> Phân tích lại bằng AI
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
          <Link className="text-on-surface-variant font-medium hover:text-primary transition-colors text-sm" to="#">Hủy bỏ thay đổi</Link>
          <button 
            onClick={handleSave}
            disabled={loading}
            className="bg-gradient-to-r from-primary to-primary-container text-on-primary px-12 py-4 rounded-full font-black text-lg shadow-[0_10px_30px_rgba(0,107,92,0.3)] hover:shadow-[0_15px_40px_rgba(0,107,92,0.4)] hover:-translate-y-1 transition-all active:translate-y-0 active:scale-95">
            {loading ? 'Đang lưu...' : 'Lưu hồ sơ ngay'}
          </button>
        </div>
      </main>
    </div>
  );
}

export default Profile;