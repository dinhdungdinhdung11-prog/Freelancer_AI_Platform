import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "../api";
import FreelancerSidebar from "../components/FreelancerSidebar";
import FreelancerTopNav from "../components/FreelancerTopNav";
import { toast } from "react-hot-toast";

function Profile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [profileId, setProfileId] = useState(null);
  const [firstName, setFirstName] = useState("");
  // thêm khai báo email
  const [email, setEmail] = useState("");
  const [lastName, setLastName] = useState("");
  const [bio, setBio] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [avatarPreview, setAvatarPreview] = useState(
    "https://lh3.googleusercontent.com/aida-public/AB6AXuC-MhNNQulRCx2S2CK32812Y5J00-GpZ-_yFYLI8wcSFTylibabGaxA0nyg6C9pHHyWMdx2xJN_WOklnvipGC9dIJm6CB6Fq4vU_5NoTqP5xxU3eeFBUmApcd2Ghrb6zd-esszLe7_KSIzu2DfwK3G-qfSg8frPktaYEPRv2Ck6bJiExHutJnr9nx3mWRpYauqezlKBuhdthZihFhtYmi6KiVDwya8qP_JcLPlYUuR7X_tjmLVD3m4-oFH_Qsra9xYY1gH2ujld65W_",
  );
  const [avatarFile, setAvatarFile] = useState(null);
  const [cvName, setCvName] = useState(
    t("profile.noCV") || "Chưa có CV đính kèm",
  );
  const [cvFile, setCvFile] = useState(null);
  const [aiSummary, setAiSummary] = useState("");
  const [isExtractingCV, setIsExtractingCV] = useState(false);
  const [isGeneratingBio, setIsGeneratingBio] = useState(false);
  const [aiSkills, setAiSkills] = useState([]);
  const [isGeneratingSkills, setIsGeneratingSkills] = useState(false);
  const [experienceList, setExperienceList] = useState([]);
  const [educationList, setEducationList] = useState([]);
  const [professionalTitle, setProfessionalTitle] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [location, setLocation] = useState("");
  const [skills, setSkills] = useState([]);
  const [experienceLevel, setExperienceLevel] = useState("Junior");
  const [newSkill, setNewSkill] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const userId = sessionStorage.getItem("user_id");

  const [profileData, setProfileData] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const [profileRes, notifRes] = await Promise.all([
          api.get("freelancers/"),
          api.get("notifications/").catch(() => ({ data: { results: [] } })),
        ]);

        setNotifications(notifRes.data.results || notifRes.data || []);

        const allProfiles = profileRes.data.results || profileRes.data;
        const myLocProfile = allProfiles.find(
          (p) => String(p.user) === String(userId),
        );
        if (myLocProfile) {
          setProfileId(myLocProfile.id);
          setFirstName(
            myLocProfile.first_name || myLocProfile.user_info?.first_name || "",
          );
          setLastName(
            myLocProfile.last_name || myLocProfile.user_info?.last_name || "",
          );
          // them email đổ vào trường email
          setEmail(myLocProfile.email || myLocProfile.user_info?.email || "");

          setBio(myLocProfile.bio || "");
          setPortfolioUrl(myLocProfile.portfolio_url || "");
          setAiSummary(myLocProfile.ai_summary_report || "");
          if (myLocProfile.cv_url) {
            setCvName(
              myLocProfile.cv_url.split("/").pop() || t("profile.noCV"),
            );
          }
          if (myLocProfile.avatar) {
            setAvatarPreview(myLocProfile.avatar);
          }
          setExperienceList(
            (myLocProfile.work_experiences || []).map((exp, index) => ({
              ...exp,
              id: exp.id || `exp-fetch-${Date.now()}-${index}`, // đảm bảo mỗi phần tử có id riêng
              title: exp.position,
              isEditing: false,
            })),
          );
          setEducationList(
            (myLocProfile.educations || []).map((edu, index) => ({
              ...edu,
              id: edu.id || `edu-fetch-${Date.now()}-${index}`, // đảm bảo mỗi phần tử có id riêng
              isEditing: false,
            })),
          );
          setProfessionalTitle(myLocProfile.professional_title || "");
          setHourlyRate(myLocProfile.hourly_rate || "");
          setLocation(myLocProfile.location || "");
          setSkills(myLocProfile.skill_list || []);
          setExperienceLevel(myLocProfile.experience_level || "Junior");
          setProfileData(myLocProfile);
          // Kiểm tra khổi phục lại bản nháp
          const draftData = sessionStorage.getItem("profile_draft_autofill");
          if (draftData) {
            try {
              const data = JSON.parse(draftData);
              if (data.first_name) setFirstName(data.first_name);
              if (data.last_name) setLastName(data.last_name);
              if (data.email) setEmail(data.email);
              if (data.professional_title)
                setProfessionalTitle(data.professional_title);
              if (data.bio) setBio(data.bio);
              if (data.skills && data.skills.length > 0) setSkills(data.skills);

              if (
                data.work_experiences &&
                Array.isArray(data.work_experiences)
              ) {
                setExperienceList(
                  data.work_experiences.map((exp, index) => ({
                    ...exp,
                    id: exp.id || `exp-draft-${Date.now()}-${index}`, // tạo id mới cho mỗi phần tử
                    title:
                      exp.position ||
                      "Vị trí công việc (AI chưa trích xuất được)",
                    company: exp.company || "Tên công ty / Tổ chức",
                    isEditing: false,
                  })),
                );
              }
              if (data.educations && Array.isArray(data.educations)) {
                setEducationList(
                  data.educations.map((edu, index) => ({
                    ...edu,
                    id: edu.id || `edu-draft-${Date.now()}-${index}`, // tạo id mới cho mỗi phần tử
                    school: edu.school || "Tên trường / Cơ sở đào tạo",
                    degree:
                      edu.title || edu.degree || "Bằng cấp / Chuyên ngành",
                    isEditing: false,
                  })),
                );
              }

              // Thông báo nhỏ cho user biết mình vừa khôi phục nháp
              toast("Đã khôi phục bản nháp AI chưa lưu của bạn.", {
                icon: "📝",
                duration: 3000,
              });
            } catch (e) {
              console.error("Lỗi khi đọc bản nháp:", e);
            }
          }
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
      }
    };
    if (userId) fetchProfile();
  }, [userId, t]);

  const handleSave = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      // chuẩn hoá dữ liệu ex trước khi gởi
      const formattedExperiences = experienceList.map((exp) => {
        let safeDescription = exp.description;

        // Nếu AI trả về mảng, nối nó lại thành 1 đoạn văn bản (xuống dòng)
        if (Array.isArray(safeDescription)) {
          safeDescription = safeDescription.join("\n");
        }

        return {
          company: exp.company,
          position: exp.title, // Chuyển title (UI) về lại position (Backend)
          duration: exp.duration,
          description: safeDescription || "", // Đảm bảo luôn là chuỗi
        };
      });

      await api.patch(`freelancers/${profileId}/`, {
        first_name: firstName,
        last_name: lastName,
        email: email, // them email gửi lên be
        bio: bio,
        portfolio_url: portfolioUrl,
        work_experiences: formattedExperiences,
        educations: educationList.map((edu) => ({
          school: edu.school,
          degree: edu.title,
          duration: edu.duration,
          description: edu.description,
        })),
        professional_title: professionalTitle,
        hourly_rate: hourlyRate,
        location: location,
        skills: skills,
        experience_level: experienceLevel,
      });

      if (avatarFile || cvFile) {
        const formData = new FormData();
        if (avatarFile) formData.append("avatar", avatarFile);
        if (cvFile) formData.append("cv_url", cvFile);

        await api.patch(`freelancers/${profileId}/`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      }

      toast.success(t("common.success") || "Đã cập nhật thành công!");
      sessionStorage.removeItem("profile_draft_autofill");
    } catch (error) {
      console.error("Error saving profile:", error);
      toast.error(t("common.error") || "Có lỗi khi lưu!");
    } finally {
      setLoading(false);
    }
  };

  {
    /* Hàm trích xuất CV để autofill */
  }
  const handleAiAutofill = async () => {
    console.log("Đã bấm vào AI Autofill, bắt đầu gọi API...");
    const toastId = toast.loading(
      t("profile.aiProcessing", "AI đang bóc tách dữ liệu CV..."),
    );
    setIsExtractingCV(true);

    try {
      // Gọi API
      const response = await api.post(`freelancers/${profileId}/autofill_cv/`);

      if (response.data.status === "success") {
        const data = response.data.extracted_data;

        // --- Đổ dữ liệu vào các State ---
        if (data.first_name) setFirstName(data.first_name);
        if (data.last_name) setLastName(data.last_name);
        if (data.email) setEmail(data.email);
        if (data.professional_title)
          setProfessionalTitle(data.professional_title);
        if (data.bio) setBio(data.bio);

        if (data.skills && data.skills.length > 0) {
          setSkills(data.skills);
        }

        // --- Lọc dữ liệu Kinh nghiệm ---
        if (data.work_experiences && Array.isArray(data.work_experiences)) {
          const normalizedExperiences = data.work_experiences.map(
            (exp, index) => ({
              ...exp,
              id: `ai-exp-${Date.now()}-${index}`, // tạo id mới cho mỗi phần tử
              title:
                exp.position || "Vị trí công việc (AI chưa trích xuất được)",
              company: exp.company || "Tên công ty / Tổ chức",
              isEditing: false,
            }),
          );
          setExperienceList(normalizedExperiences);
        }

        // --- Lọc dữ liệu Học vấn ---
        if (data.educations && Array.isArray(data.educations)) {
          const normalizedEducations = data.educations.map((edu, index) => ({
            ...edu,
            id: `ai-edu-${Date.now()}-${index}`, // tạo id mới cho mỗi phần tử
            school: edu.school || "Tên trường / Cơ sở đào tạo",
            degree: edu.title || edu.degree || "Bằng cấp / Chuyên ngành",
            isEditing: false,
          }));
          setEducationList(normalizedEducations);
        }

        // --- Lưu bản nháp vào SessionStorage ---
        sessionStorage.setItem("profile_draft_autofill", JSON.stringify(data));

        toast.success(
          t("profile.autofillSuccess", "Đã tự động điền thông tin từ CV!"),
          { id: toastId },
        );
      }
    } catch (error) {
      console.error("Autofill error:", error);

      toast.error(
        error.response?.data?.error || "Lỗi khi tự động điền dữ liệu",
        { id: toastId },
      );
    } finally {
      setIsExtractingCV(false);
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

      setLoading(true);
      setIsExtractingCV(true);
      try {
        const formData = new FormData();
        formData.append("cv_url", file);
        await api.patch(`freelancers/${profileId}/`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        const res = await api.post(`freelancers/${profileId}/extract_cv/`);
        if (res.data.status === "success") {
          setAiSummary(res.data.ai_summary);
          alert(
            t("profile.extractSuccess") ||
              "AI đã trích xuất thông tin từ CV thành công!",
          );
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

  const handleAddSkill = (e) => {
    if (e.key === "Enter" && newSkill.trim()) {
      const skillToAdd = newSkill.trim();
      if (!skills.some((s) => s.toLowerCase() === skillToAdd.toLowerCase())) {
        setSkills([...skills, skillToAdd]);
      } else {
        alert(t("profile.skillExists") || "Kỹ năng này đã tồn tại.");
      }
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleGenerateBio = async () => {
    if (!profileId) return;
    setIsGeneratingBio(true);
    try {
      const res = await api.post(`freelancers/${profileId}/generate_bio/`);
      if (res.data.status === "success") {
        setBio(res.data.bio);
      } else {
        alert(res.data.error || "Gặp lỗi khi tạo Bio.");
      }
    } catch (error) {
      console.error(error);
      alert(t("profile.bioGenError") || "Lỗi khi tạo Bio bằng AI.");
    } finally {
      setIsGeneratingBio(false);
    }
  };

  const handleSuggestSkills = async () => {
    if (!profileId) return;
    setIsGeneratingSkills(true);
    try {
      const res = await api.post(`freelancers/${profileId}/suggest_skills/`);
      if (res.data.status === "success") {
        setAiSkills(res.data.skills);
      } else {
        alert(res.data.error || "Gặp lỗi khi lấy gợi ý.");
      }
    } catch (error) {
      console.error(error);
      alert(t("profile.suggestSkillsError") || "Lỗi khi lấy gợi ý kỹ năng.");
    } finally {
      setIsGeneratingSkills(false);
    }
  };

  const addExperience = () => {
    setExperienceList([
      {
        id: `exp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // dùng chuỗi ngẫu nhiên để tránh tạo trùng id cho phần tử mới
        title: "",
        company: "",
        duration: "",
        description: "",
        isEditing: true,
      },
      ...experienceList,
    ]);
  };
  const updateExperience = (id, field, value) => {
    setExperienceList(
      experienceList.map((exp) =>
        exp.id === id ? { ...exp, [field]: value } : exp,
      ),
    );
  };
  const removeExperience = (id) => {
    setExperienceList(experienceList.filter((exp) => exp.id !== id));
  };

  const addEducation = () => {
    setEducationList([
      {
        id: `edu-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // dùng chuỗi ngẫu nhiên để tránh tạo trùng id cho phần tử mới
        title: "",
        school: "",
        duration: "",
        description: "",
        isEditing: true,
      },
      ...educationList,
    ]);
  };
  const updateEducation = (id, field, value) => {
    setEducationList(
      educationList.map((edu) =>
        edu.id === id ? { ...edu, [field]: value } : edu,
      ),
    );
  };
  const removeEducation = (id) => {
    setEducationList(educationList.filter((edu) => edu.id !== id));
  };

  const handleLogout = (e) => {
    if (e) e.preventDefault();
    if (
      window.confirm(
        t("common.logoutConfirm") || "Bạn có chắc chắn muốn đăng xuất không?",
      )
    ) {
      sessionStorage.clear();
      localStorage.clear();
      navigate("/");
    }
  };

  return (
    <div className="bg-[#f8fafc] min-h-screen font-body text-slate-900 antialiased flex">
      <FreelancerSidebar
        profile={profileData}
        username={sessionStorage.getItem("username")}
        handleLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col min-h-screen md:pl-64">
        <FreelancerTopNav
          profile={profileData}
          username={sessionStorage.getItem("username")}
          notifications={notifications}
        />

        <main className="pt-24 pb-20 px-4 md:px-10 lg:px-20 max-w-7xl mx-auto w-full">
          <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-800 mb-2">
                {t("sidebar.profile", "Hồ sơ cá nhân")}
              </h1>
              <p className="text-slate-500 text-lg">
                {t(
                  "profile.subtitle",
                  "Cập nhật thông tin của bạn để tăng khả năng kết nối với nhà tuyển dụng bằng AI.",
                )}
              </p>
            </div>
            <div className="flex gap-4">
              <Link
                className="text-emerald-600 font-bold hover:underline flex items-center gap-2"
                to={profileId ? `/freelancer-profile/${profileId}` : "#"}
                target="_blank"
              >
                <span className="material-symbols-outlined">visibility</span>
                {t("profile.viewPublic", "Xem hồ sơ công khai")}
              </Link>
              <button
                onClick={handleSave}
                disabled={loading}
                className="bg-emerald-600 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-emerald-700 transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <span className="material-symbols-outlined text-sm">
                    save
                  </span>
                )}
                {loading
                  ? t("companyProfile.syncing") || "Đang lưu..."
                  : t("profile.save") || "Lưu hồ sơ"}
              </button>
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-8">
              <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                <div className="flex flex-col md:flex-row gap-8 items-start">
                  {/* Khu vực Avatar */}
                  <label className="relative group cursor-pointer block shrink-0">
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={handleAvatarChange}
                    />
                    <div className="w-32 h-32 rounded-full bg-slate-50 overflow-hidden border-4 border-white shadow-md">
                      <img
                        alt="User avatar"
                        className="w-full h-full object-cover"
                        src={avatarPreview}
                      />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="material-symbols-outlined text-white text-3xl">
                        photo_camera
                      </span>
                    </div>
                  </label>

                  {/* Form nhập liệu */}
                  <div className="flex-1 w-full space-y-6">
                    {/* Hàng họ và tên */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-slate-400 px-1">
                          {t("profile.lastName", "Họ và tên đệm")}
                        </label>
                        <input
                          className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all font-medium text-slate-700"
                          placeholder="VD: Nguyễn Đăng"
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-slate-400 px-1">
                          {t("profile.firstName", "Tên")}
                        </label>
                        <input
                          className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all font-medium text-slate-700"
                          placeholder="VD: Duy Toàn"
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Hàng chuyên môn */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-slate-400 px-1">
                          {t("profile.professionalTitle", "Vị trí chuyên môn")}
                        </label>
                        <input
                          className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all font-medium text-slate-700"
                          placeholder="VD: UI/UX Designer"
                          type="text"
                          value={professionalTitle}
                          onChange={(e) => setProfessionalTitle(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-slate-400 px-1">
                          {t("postJob.expLevel", "Cấp độ kinh nghiệm")}
                        </label>
                        <select
                          className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all font-bold text-emerald-700 cursor-pointer"
                          value={experienceLevel}
                          onChange={(e) => setExperienceLevel(e.target.value)}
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

                    {/* Hàng email */}
                    <div className="space-y-2">
                      <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-slate-400 px-1">
                        {t("profile.email", "Email liên hệ")}
                      </label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                          mail
                        </span>
                        <input
                          className="w-full bg-slate-50 border-none rounded-xl pl-12 pr-4 py-3 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all font-medium text-slate-700"
                          placeholder="VD: toan.nguyen@example.com"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Hàng mức lương và địa điểm */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-slate-400 px-1">
                          {t("profile.hourlyRate", "Mức lương/giờ")} ($/hr)
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                            $
                          </span>
                          <input
                            className="w-full bg-slate-50 border-none rounded-xl pl-8 pr-4 py-3 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all font-medium text-slate-700"
                            type="number"
                            value={hourlyRate}
                            onChange={(e) => setHourlyRate(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[0.6875rem] font-bold tracking-widest uppercase text-slate-400 px-1">
                          {t("profile.location", "Địa điểm")}
                        </label>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                            location_on
                          </span>
                          <input
                            list="location-options"
                            className="w-full bg-slate-50 border-none rounded-xl pl-12 pr-4 py-3 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all font-medium text-slate-700"
                            placeholder={t(
                              "profile.locationPlaceholder",
                              "Chọn hoặc nhập vị trí",
                            )}
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                          />
                          <datalist id="location-options">
                            <option value="TP. Hồ Chí Minh, Việt Nam" />
                            <option value="Hà Nội, Việt Nam" />
                            <option value="Đà Nẵng, Việt Nam" />
                            <option value="Làm việc từ xa" />
                          </datalist>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">
                    {t("profile.bio") || "Giới thiệu bản thân"}
                  </h2>
                  <button
                    onClick={handleGenerateBio}
                    disabled={isGeneratingBio}
                    className="bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 transition-all disabled:opacity-50"
                  >
                    <span
                      className={`material-symbols-outlined text-[14px] ${isGeneratingBio ? "animate-spin" : ""}`}
                    >
                      {isGeneratingBio ? "sync" : "auto_awesome"}
                    </span>
                    {isGeneratingBio
                      ? t("profile.aiWriting") || "AI Đang viết..."
                      : t("profile.aiWrite") || "AI Viết hỗ trợ"}
                  </button>
                </div>
                <div className="w-full bg-slate-50 rounded-xl p-4 min-h-[200px] border border-transparent focus-within:border-emerald-500/20 transition-all">
                  <div className="flex gap-4 border-b border-slate-200 pb-2 mb-4">
                    <span className="material-symbols-outlined cursor-pointer hover:text-emerald-600">
                      format_bold
                    </span>
                    <span className="material-symbols-outlined cursor-pointer hover:text-emerald-600">
                      format_italic
                    </span>
                    <span className="material-symbols-outlined cursor-pointer hover:text-emerald-600">
                      format_list_bulleted
                    </span>
                    <span className="material-symbols-outlined cursor-pointer hover:text-emerald-600">
                      link
                    </span>
                  </div>
                  <textarea
                    className="w-full bg-transparent border-none focus:ring-0 resize-none h-40 font-body leading-relaxed text-slate-600 outline-none"
                    placeholder={
                      t("profile.bioPlaceholder") ||
                      "Hãy kể về kinh nghiệm và giá trị của bạn..."
                    }
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  ></textarea>
                </div>
              </section>

              <section className="space-y-6">
                <div className="flex items-center justify-between px-2">
                  <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">
                    {t("profile.experienceEducation") ||
                      "Kinh nghiệm & Học vấn"}
                  </h2>
                  <div className="flex gap-3">
                    <button
                      onClick={addEducation}
                      className="flex items-center gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-full text-sm font-bold hover:bg-slate-200 transition-all"
                    >
                      <span className="material-symbols-outlined text-sm">
                        add
                      </span>{" "}
                      {t("profile.addEducation") || "Thêm học vấn"}
                    </button>
                    <button
                      onClick={addExperience}
                      className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-full text-sm font-bold hover:shadow-md transition-all"
                    >
                      <span className="material-symbols-outlined text-sm">
                        add
                      </span>{" "}
                      {t("profile.addExperience") || "Thêm kinh nghiệm"}
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Experience Items */}
                  {experienceList.map((exp) => (
                    <div
                      key={exp.id}
                      className="bg-white rounded-2xl p-6 relative group border-l-4 border-emerald-600 shadow-sm border"
                    >
                      {exp.isEditing ? (
                        <div className="space-y-3">
                          <input
                            className="w-full bg-slate-50 font-bold text-lg rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
                            value={exp.title}
                            onChange={(e) =>
                              updateExperience(exp.id, "title", e.target.value)
                            }
                            placeholder="Vị trí (VD: Senior Developer)"
                          />
                          <input
                            className="w-full bg-slate-50 text-emerald-700 font-medium rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
                            value={exp.company}
                            onChange={(e) =>
                              updateExperience(
                                exp.id,
                                "company",
                                e.target.value,
                              )
                            }
                            placeholder="Công ty (VD: Tech Corp)"
                          />
                          <input
                            className="w-full bg-slate-50 text-slate-500 text-sm font-medium rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
                            value={exp.duration}
                            onChange={(e) =>
                              updateExperience(
                                exp.id,
                                "duration",
                                e.target.value,
                              )
                            }
                            placeholder="Thời gian (VD: 2021 - Present)"
                          />
                          <textarea
                            className="w-full bg-slate-50 text-slate-600 leading-relaxed rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20 resize-none h-24"
                            value={exp.description}
                            onChange={(e) =>
                              updateExperience(
                                exp.id,
                                "description",
                                e.target.value,
                              )
                            }
                            placeholder="Mô tả công việc..."
                          ></textarea>
                          <button
                            onClick={() =>
                              updateExperience(exp.id, "isEditing", false)
                            }
                            className="bg-emerald-600 text-white px-6 py-2 rounded-full font-bold text-sm"
                          >
                            {t("common.done") || "Xong"}
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex justify-between mb-2">
                            <div>
                              <h3 className="font-bold text-lg text-slate-800">
                                {exp.title || "Chưa đặt tên"}
                              </h3>
                              <p className="text-emerald-700 font-medium">
                                {exp.company || "Chưa nhập công ty"}
                              </p>
                            </div>
                            <p className="text-slate-400 text-sm font-medium">
                              {exp.duration}
                            </p>
                          </div>
                          <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">
                            {exp.description}
                          </p>
                        </>
                      )}
                      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                        <span
                          onClick={() =>
                            updateExperience(
                              exp.id,
                              "isEditing",
                              !exp.isEditing,
                            )
                          }
                          className="material-symbols-outlined p-2 hover:bg-slate-50 text-slate-400 cursor-pointer rounded-full"
                        >
                          edit
                        </span>
                        <span
                          onClick={() => removeExperience(exp.id)}
                          className="material-symbols-outlined p-2 hover:bg-rose-50 text-rose-500 cursor-pointer rounded-full"
                        >
                          delete
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* Education Items */}
                  {educationList.map((edu) => (
                    <div
                      key={edu.id}
                      className="bg-white rounded-2xl p-6 relative group border-l-4 border-teal-500 shadow-sm border border-slate-100"
                    >
                      {edu.isEditing ? (
                        <div className="space-y-3">
                          <input
                            className="w-full bg-slate-50 font-bold text-lg rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-teal-500/20"
                            value={edu.title}
                            onChange={(e) =>
                              updateEducation(edu.id, "title", e.target.value)
                            }
                            placeholder="Bằng cấp"
                          />
                          <input
                            className="w-full bg-slate-50 text-teal-700 font-medium rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-teal-500/20"
                            value={edu.school}
                            onChange={(e) =>
                              updateEducation(edu.id, "school", e.target.value)
                            }
                            placeholder="Trường học"
                          />
                          <input
                            className="w-full bg-slate-50 text-slate-500 text-sm font-medium rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-teal-500/20"
                            value={edu.duration}
                            onChange={(e) =>
                              updateEducation(
                                edu.id,
                                "duration",
                                e.target.value,
                              )
                            }
                            placeholder="Thời gian"
                          />
                          <textarea
                            className="w-full bg-slate-50 text-slate-600 leading-relaxed rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-teal-500/20 resize-none h-24"
                            value={edu.description}
                            onChange={(e) =>
                              updateEducation(
                                edu.id,
                                "description",
                                e.target.value,
                              )
                            }
                            placeholder="Mô tả..."
                          ></textarea>
                          <button
                            onClick={() =>
                              updateEducation(edu.id, "isEditing", false)
                            }
                            className="bg-teal-600 text-white px-6 py-2 rounded-full font-bold text-sm"
                          >
                            {t("common.done") || "Xong"}
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex justify-between mb-2">
                            <div>
                              <h3 className="font-bold text-lg text-slate-800">
                                {edu.title || "Chưa đặt tên"}
                              </h3>
                              <p className="text-teal-700 font-medium">
                                {edu.school || "Chưa nhập trường"}
                              </p>
                            </div>
                            <p className="text-slate-400 text-sm font-medium">
                              {edu.duration}
                            </p>
                          </div>
                          <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">
                            {edu.description}
                          </p>
                        </>
                      )}
                      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                        <span
                          onClick={() =>
                            updateEducation(edu.id, "isEditing", !edu.isEditing)
                          }
                          className="material-symbols-outlined p-2 hover:bg-slate-50 text-slate-400 cursor-pointer rounded-full"
                        >
                          edit
                        </span>
                        <span
                          onClick={() => removeEducation(edu.id)}
                          className="material-symbols-outlined p-2 hover:bg-rose-50 text-rose-500 cursor-pointer rounded-full"
                        >
                          delete
                        </span>
                      </div>
                    </div>
                  ))}

                  {experienceList.length === 0 &&
                    educationList.length === 0 && (
                      <p className="text-center text-sm font-medium text-slate-400 py-10 bg-white rounded-2xl border border-dashed border-slate-200">
                        {t("profile.emptyExp") ||
                          "Hãy thêm kinh nghiệm và học vấn để làm đẹp hồ sơ."}
                      </p>
                    )}
                </div>
              </section>

              {/* Saved Projects / Mini Portfolio Section */}
              <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 mt-8">
                <h2 className="text-xl font-extrabold text-slate-800 tracking-tight mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-emerald-600">folder_special</span>
                  {t("profile.savedProjects", "Dự án Mini-Portfolio đã lưu")}
                </h2>
                {profileData?.saved_projects && profileData.saved_projects.length > 0 ? (
                  <div className="space-y-6">
                    {profileData.saved_projects.map((proj, idx) => (
                      <div key={idx} className="bg-slate-50 rounded-2xl p-6 border border-slate-200 shadow-sm relative group hover:border-emerald-350 transition-all">
                        <div className="flex justify-between items-start mb-3">
                          <h3 className="font-bold text-base md:text-lg text-slate-850 leading-snug">
                            {proj.project_title}
                          </h3>
                          <button
                            onClick={async () => {
                              if (window.confirm("Bạn có chắc chắn muốn xóa dự án này khỏi danh sách đã lưu?")) {
                                const newSaved = profileData.saved_projects.filter((_, i) => i !== idx);
                                const updatedProfile = { ...profileData, saved_projects: newSaved };
                                setProfileData(updatedProfile);
                                try {
                                  await api.patch(`freelancers/${profileId}/`, { saved_projects: newSaved });
                                  toast.success("Đã xóa dự án thành công.");
                                } catch (err) {
                                  toast.error("Không thể xóa dự án.");
                                }
                              }
                            }}
                            className="text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity p-2 hover:bg-rose-550/10 rounded-full"
                            title="Xóa dự án"
                          >
                            <span className="material-symbols-outlined text-base">delete</span>
                          </button>
                        </div>
                        <p className="text-xs md:text-sm text-slate-600 leading-relaxed mb-4 whitespace-pre-wrap">
                          {proj.description}
                        </p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider mb-2">
                              Công nghệ sử dụng:
                            </h4>
                            <div className="flex flex-wrap gap-1.5">
                              {proj.tech_stack?.map((tech, i) => (
                                <span key={i} className="bg-white text-slate-655 text-[10px] font-bold px-2 py-1 rounded border border-slate-200">
                                  {tech}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div>
                            <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider mb-2">
                              Kỹ năng đạt được:
                            </h4>
                            <p className="text-xs text-slate-600 font-medium">
                              {proj.learning_outcomes}
                            </p>
                          </div>
                        </div>

                        {proj.core_features && proj.core_features.length > 0 && (
                          <div>
                            <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider mb-2">
                              Các tính năng cốt lõi:
                            </h4>
                            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {proj.core_features.map((feat, i) => (
                                <li key={i} className="text-xs text-slate-650 flex items-start gap-1.5 bg-white p-2.5 rounded-xl border border-slate-200">
                                  <span className="material-symbols-outlined text-emerald-500 text-sm mt-0.5">check_circle</span>
                                  <span className="font-semibold leading-relaxed">{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-sm font-medium text-slate-400 py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    {t("profile.emptyProjects", "Chưa có dự án nào được thiết kế & lưu từ Lộ Trình Học Tập.")}
                  </p>
                )}
              </section>
            </div>

            <div className="lg:col-span-4 space-y-8">
              <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                <h2 className="text-lg font-extrabold text-slate-800 tracking-tight mb-6">
                  {t("profile.skills") || "Kỹ năng chuyên môn"}
                </h2>
                <div className="flex flex-wrap gap-2 mb-6">
                  {skills.map((skill, index) => (
                    <div
                      key={`${skill}-${index}`}
                      className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-bold border border-emerald-100"
                    >
                      {skill}{" "}
                      <span
                        className="material-symbols-outlined text-sm cursor-pointer"
                        onClick={() => handleRemoveSkill(skill)}
                      >
                        close
                      </span>
                    </div>
                  ))}
                </div>
                <div className="space-y-4">
                  <div className="relative">
                    <input
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 transition-all outline-none"
                      placeholder={
                        t("profile.skillPlaceholder") || "Nhập kỹ năng & Enter"
                      }
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={handleAddSkill}
                    />
                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                      add_circle
                    </span>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-4 border border-emerald-100">
                    <div className="flex justify-between items-center mb-3">
                      <p className="text-[0.625rem] font-black uppercase text-emerald-700 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">
                          auto_awesome
                        </span>{" "}
                        {t("profile.aiSuggest") || "AI Gợi ý"}
                      </p>
                      <button
                        onClick={handleSuggestSkills}
                        disabled={isGeneratingSkills}
                        className="text-[0.625rem] font-bold bg-emerald-600 text-white px-3 py-1 rounded-full hover:bg-emerald-700 transition-all flex items-center gap-1 disabled:opacity-50"
                      >
                        <span
                          className={`material-symbols-outlined text-[12px] ${isGeneratingSkills ? "animate-spin" : ""}`}
                        >
                          {isGeneratingSkills ? "sync" : "refresh"}
                        </span>
                        {isGeneratingSkills
                          ? t("profile.extracting") || "Đang quét..."
                          : t("profile.aiSuggest") || "AI Gợi ý"}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {aiSkills.map((s, idx) => (
                        <button
                          key={idx}
                          onClick={() =>
                            !skills.includes(s) && setSkills([...skills, s])
                          }
                          className="text-[10px] bg-white text-slate-600 px-2 py-1 rounded border border-slate-200 hover:border-emerald-500 transition-all"
                        >
                          + {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                <h2 className="text-lg font-extrabold text-slate-800 tracking-tight mb-6">
                  {t("profile.cvFile", "Hồ sơ CV (PDF)")}
                </h2>
                <div className="bg-slate-50 rounded-2xl p-6 border border-dashed border-slate-200 text-center relative group">
                  <input
                    type="file"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    accept=".pdf"
                    onChange={handleCvChange}
                  />
                  <div className="flex flex-col items-center gap-2">
                    <span className="material-symbols-outlined text-4xl text-slate-300">
                      upload_file
                    </span>
                    <p className="text-sm font-bold text-slate-800">{cvName}</p>
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest font-black">
                      {t("profile.uploadCV") || "Bấm để tải lên CV mới"}
                    </p>
                  </div>
                </div>

                {/* Button autofill */}
                <div className="mt-4">
                  <button
                    onClick={handleAiAutofill}
                    disabled={isExtractingCV}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-bold shadow-lg shadow-emerald-100 hover:shadow-emerald-200 hover:-translate-y-0.5 transition-all active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isExtractingCV ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <span className="material-symbols-outlined text-[20px]">
                        psychology
                      </span>
                    )}
                    {isExtractingCV
                      ? t("profile.extracting", "Đang trích xuất...")
                      : t("profile.btnAutofill", "Tự động trích xuất CV")}
                  </button>
                  <p className="text-[9px] text-slate-400 text-center mt-2 italic px-2">
                    * AI sẽ bóc tách thông tin từ CV và điền vào các ô trống
                    phía trên. Bạn có thể kiểm tra lại trước khi lưu.
                  </p>
                </div>

                {aiSummary && (
                  <div className="mt-6 p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                    <h4 className="text-[10px] font-black uppercase text-emerald-700 mb-2 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">
                        auto_awesome
                      </span>{" "}
                      {t("profile.aiSummary", "AI Summary (From CV)")}
                    </h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed italic line-clamp-4">
                      {aiSummary}
                    </p>
                  </div>
                )}
              </section>

              <section className="bg-[#1e293b] rounded-2xl p-8 shadow-xl text-white relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                <h3 className="text-lg font-black mb-2 relative z-10">
                  {t("profile.portfolio", "Portfolio URL")}
                </h3>
                <p className="text-slate-400 text-xs mb-6 relative z-10">
                  {t(
                    "profile.portfolioDesc",
                    "Link tới các dự án thực tế của bạn.",
                  )}
                </p>
                <div className="relative z-10">
                  <input
                    className="w-full bg-white/10 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all placeholder:text-white/30 font-medium"
                    placeholder="https://behance.net/username"
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                  />
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
      <style>{`
        .glass-nav {
          background: rgba(255, 255, 255, 0.75);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.3);
        }
      `}</style>
    </div>
  );
}

export default Profile;
