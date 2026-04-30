import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import ClientSidebar from '../components/ClientSidebar';

function CompanyProfile() {
    const navigate = useNavigate();
    const userId = sessionStorage.getItem('user_id');

    // 1. STATE LƯU TRỮ - ĐẦY ĐỦ CÁC TRƯỜNG NHƯ TRONG HTML CỦA NHÓM
    const [formData, setFormData] = useState({
        company_name: '',
        slogan: '',
        website: '',
        phone: '',
        address: '',
        founded_year: '',
        size: '11-50 nhân viên',
        description: '',
        industries: [],
        // Thêm các trường Social Media
        facebook: '',
        linkedin: '',
        twitter: '',
        logo_url: ''
    });

    const [loading, setLoading] = useState(true);
    const [profileId, setProfileId] = useState(null);

    // 2. LẤY DỮ LIỆU TỪ BACKEND
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await api.get('companies/');
                const allCompanies = response.data.results || response.data;
                const myProfile = allCompanies.find(c => String(c.user) === String(userId));

                if (myProfile) {
                    setProfileId(myProfile.id);
                    setFormData({
                        company_name: myProfile.company_name || '',
                        slogan: myProfile.slogan || '',
                        website: myProfile.website || '',
                        phone: myProfile.phone || '',
                        address: myProfile.address || '',
                        founded_year: myProfile.founded_year || '',
                        size: myProfile.size || '11-50 nhân viên',
                        description: myProfile.description || '',
                        industries: myProfile.industries || [],
                        facebook: myProfile.facebook || '',
                        linkedin: myProfile.linkedin || '',
                        twitter: myProfile.twitter || '',
                        logo_url: myProfile.logo
                    });
                }
            } catch (error) {
                console.error("Lỗi khi tải hồ sơ:", error);
            } finally {
                setLoading(false);
            }
        };
        if (userId) fetchProfile();
    }, [userId]);

    // 3. CÁC HÀM XỬ LÝ LOGIC
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const removeIndustry = (nameToRemove) => {
        setFormData(prev => ({
            ...prev,
            industries: prev.industries.filter(name => name !== nameToRemove)
        }));
    };

    const addIndustry = () => {
        const newName = prompt("Nhập lĩnh vực mới (Ví dụ: AI, Blockchain):");
        if (newName && !formData.industries.includes(newName)) {
            setFormData(prev => ({
                ...prev,
                industries: [...prev.industries, newName]
            }));
        }
    };

    const handleSave = async () => {
        try {
            console.log("Dữ liệu gửi đi:", formData);

            // NẾU ĐÃ CÓ PROFILE -> Cập nhật (PATCH)
            if (profileId) {
                const response = await api.patch(`companies/${profileId}/`, formData);
                if (response.status === 200) {
                    alert("Cập nhật thành công! Đã đồng bộ vào Database.");
                }
            }
            // NẾU CHƯA CÓ PROFILE -> Tạo mới (POST)
            else {
                // Phải đính kèm userId vào formData để Django biết profile này của ai
                const dataToPost = { ...formData, user: userId };
                const response = await api.post('companies/', dataToPost);

                // Lưu lại cái ID vừa được tạo để lần sau bấm lưu nó sẽ nhảy vào PATCH
                setProfileId(response.data.id);
                alert("Tạo hồ sơ doanh nghiệp thành công!");
            }
        } catch (error) {
            console.error("Lỗi từ Django:", error.response?.data || error);
            alert("Lưu thất bại. Kiểm tra Console F12 để xem Django la làng cái gì.");
        }
    };

    const handleLogout = (e) => {
        if (e) e.preventDefault();
        if (window.confirm("Bạn có chắc chắn muốn đăng xuất không?")) {
            sessionStorage.clear();
            navigate('/');
        }
    };

    const fileInputRef = useRef(null);

    const handleLogoChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Kiểm tra dung lượng 2MB
        if (file.size > 2 * 1024 * 1024) {
            alert("Ảnh nặng quá (hơn 2MB rồi)! Chọn cái khác nhẹ hơn nhé.");
            return;
        }

        const uploadData = new FormData();
        uploadData.append('logo', file);

        try {
            // Gửi PATCH lên Django
            const response = await api.patch(`companies/${profileId}/`, uploadData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            // Cập nhật lại logo trên giao diện
            setFormData(prev => ({ ...prev, logo_url: response.data.logo }));
            alert("Đã cập nhật logo mới thành công! ✨");
        } catch (error) {
            console.error("Lỗi upload:", error);
            alert("Không thể upload ảnh.");
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-teal-700">Đang đồng bộ hồ sơ... 🏢</div>;

    return (
        <div className="bg-surface selection:bg-primary-container selection:text-on-primary-container">
            {/* TopNavBar - NGUYÊN BẢN 100% */}
            <nav className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-xl flex justify-between items-center px-8 h-16 w-full shadow-xl shadow-slate-200/50">
                <div className="flex items-center gap-8">
                    <span className="text-2xl font-black text-teal-700 tracking-tight">FreelanceAI</span>
                    <div className="hidden md:flex gap-6 items-center">
                        <a onClick={() => navigate('/client')} className="text-slate-500 hover:text-teal-600 font-['Inter'] tracking-tight transition-all cursor-pointer">Dashboard</a>
                        {/* <a className="text-slate-500 hover:text-teal-600 font-['Inter'] tracking-tight transition-all" href="#">Messages</a> */}
                        {/* <a className="text-slate-500 hover:text-teal-600 font-['Inter'] tracking-tight transition-all" href="#">Payments</a> */}
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/notifications')} className="p-2 hover:bg-slate-50/50 rounded-full transition-all">
                        <span className="material-symbols-outlined text-slate-500">notifications</span>
                    </button>
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-surface-container-highest ml-2">
                        <img alt="Profile" className="w-full h-full object-cover" src={formData.logo_url || "https://lh3.googleusercontent.com/aida-public/AB6AXuD6IWF8jo9kS-XIgSuH8JNcPVFw3U4LTYW9EF8fvK5vIqSa4ZPVAV8q-Cy8jD8HL1aufRGzu0P3ggmOtyupxSkm1IvPYD2oj7O-ttOM5PbC9XBzqJrAhAyoy2oLHaRPL15P-7RECSNkV5VQfu_GhwDiQXbegT0K6EgPOu60Gd-u050rtAJFB9tOQv-5GUeCzuCy9l2gi1yhoWgcbufN5QDVwxxQA4vzPxNtNnuDbVQQGDWmdKVzZDKFqvI4MsWMDwfb0Ak1RFCsbOFM"} />
                    </div>
                </div>
            </nav>

            {/* SideNavBar Dùng chung */}
            <ClientSidebar companyName={formData.company_name} handleLogout={handleLogout} />

            {/* Main Content Canvas */}
            <main className="md:ml-64 pt-16 min-h-screen">
                <header className="sticky top-16 z-40 bg-white/80 backdrop-blur-md border-b border-surface-variant/30 px-8 py-4 flex justify-between items-center">
                    <h1 className="text-xl font-bold text-on-surface tracking-tight">Chỉnh sửa hồ sơ công ty</h1>
                    <button
                        onClick={handleSave}
                        className="bg-primary text-white px-8 py-2.5 rounded-full font-semibold shadow-lg shadow-primary/20 hover:bg-[#005246] active:scale-95 transition-all"
                    >
                        Lưu thay đổi
                    </button>
                </header>

                <div className="p-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-10">
                    <div className="lg:col-span-3 space-y-10">

                        {/* Profile Header Card */}
                        <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
                            <div className="flex flex-col md:flex-row gap-8 items-start">
                                <div className="relative group">
                                    {/* THÊM INPUT FILE ẨN Ở ĐÂY */}
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleLogoChange}
                                        accept="image/*"
                                        className="hidden"
                                    />

                                    <div className="w-32 h-32 rounded-full border-4 border-surface-container-low overflow-hidden bg-slate-50 shadow-inner">
                                        {/* DÙNG DỮ LIỆU logo_url TỪ STATE */}
                                        <img
                                            alt="Company Logo"
                                            className="w-full h-full object-cover"
                                            src={formData.logo_url || "https://lh3.googleusercontent.com/aida-public/AB6AXuBVfp4gKdvfD9tmPzbvEf8_YnnBQptyt3kF-FXQSEuigAlaPC5xyQUUKWChMiW4qB9_91MrifDXpOw9Z_Z3LVlnz0bLXh3k9MaDFouPgZ-ukWfxhuoeN_BJUyAbSnadu5KXDNrXy8QjqdCdDoOcreOZQa85f9wnx7v8UCnIjog90YXsvdFM4Ps0vu92q-rRVRqQRV6ESrcvlgKMhHRCldvuTZQ_EW7w8I4IDwIobu1SFEQmhCAN96xCtsGxKrshYelZCGj5BRurV9qq"}
                                        />
                                    </div>

                                    {/* SỬA NÚT CAMERA: Thêm onClick để kích hoạt chọn file */}
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current.click()}
                                        className="absolute bottom-0 right-0 bg-primary text-white p-2 rounded-full shadow-lg hover:scale-110 transition-transform active:scale-95"
                                    >
                                        <span className="material-symbols-outlined text-sm">photo_camera</span>
                                    </button>
                                </div>

                                <div className="flex-1 w-full space-y-4">
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-1">Tên công ty</label>
                                        <input
                                            name="company_name"
                                            value={formData.company_name}
                                            onChange={handleInputChange}
                                            className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-full px-6 py-3 text-on-surface font-medium"
                                            type="text"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-1">Slogan / Tagline</label>
                                        <input
                                            name="slogan"
                                            value={formData.slogan}
                                            onChange={handleInputChange}
                                            className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-full px-6 py-3 text-on-surface"
                                            type="text"
                                            placeholder="Đưa giải pháp công nghệ vươn tầm thế giới"
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Thông tin cơ bản */}
                        <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
                            <h2 className="text-lg font-bold text-on-surface mb-6 flex items-center gap-2"><span className="w-1.5 h-6 bg-primary rounded-full"></span> Thông tin cơ bản</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-1"><label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-1">Website (URL)</label><input name="website" value={formData.website} onChange={handleInputChange} className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-full px-6 py-3" type="url" /></div>
                                <div className="space-y-1"><label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-1">Số điện thoại</label><input name="phone" value={formData.phone} onChange={handleInputChange} className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-full px-6 py-3" type="tel" /></div>
                                <div className="space-y-1 md:col-span-2"><label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-1">Địa chỉ công ty</label><input name="address" value={formData.address} onChange={handleInputChange} className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-full px-6 py-3" type="text" /></div>
                                <div className="space-y-1"><label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-1">Năm thành lập</label><input name="founded_year" value={formData.founded_year} onChange={handleInputChange} className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-full px-6 py-3" type="number" /></div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-1">Quy mô công ty</label>
                                    <select name="size" value={formData.size} onChange={handleInputChange} className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-full px-6 py-3 appearance-none">
                                        <option value="1-10">1-10 nhân viên</option>
                                        <option value="11-50">11-50 nhân viên</option>
                                        <option value="51-200">51-200 nhân viên</option>
                                        <option value="201+">201+ nhân viên</option>
                                    </select>
                                </div>
                            </div>
                        </section>

                        {/* Mô tả công ty */}
                        <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
                            <h2 className="text-lg font-bold text-on-surface mb-6 flex items-center gap-2"><span className="w-1.5 h-6 bg-primary rounded-full"></span> Mô tả công ty</h2>
                            <div className="border border-surface-variant rounded-lg overflow-hidden">
                                <div className="bg-surface-container-low p-2 flex gap-2 border-b border-surface-variant/50">
                                    <button className="p-2 hover:bg-white rounded transition-colors"><span className="material-symbols-outlined text-sm">format_bold</span></button>
                                    <button className="p-2 hover:bg-white rounded transition-colors"><span className="material-symbols-outlined text-sm">format_italic</span></button>
                                    <button className="p-2 hover:bg-white rounded transition-colors"><span className="material-symbols-outlined text-sm">format_list_bulleted</span></button>
                                    <button className="p-2 hover:bg-white rounded transition-colors"><span className="material-symbols-outlined text-sm">link</span></button>
                                </div>
                                <textarea name="description" value={formData.description} onChange={handleInputChange} className="w-full p-6 border-none focus:ring-0 text-on-surface leading-relaxed" rows="6"></textarea>
                            </div>
                        </section>

                        {/* Ngành nghề / Lĩnh vực */}
                        <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
                            <h2 className="text-lg font-bold text-on-surface mb-6 flex items-center gap-2"><span className="w-1.5 h-6 bg-primary rounded-full"></span> Ngành nghề / Lĩnh vực</h2>
                            <div className="flex flex-wrap gap-3 mb-6">
                                {formData.industries && formData.industries.map((name) => (
                                    <div key={name} className="bg-primary text-white px-5 py-2 rounded-full flex items-center gap-2 text-sm font-medium shadow-sm transition-all hover:bg-primary-fixed-variant">
                                        {name}
                                        <span onClick={() => removeIndustry(name)} className="material-symbols-outlined text-xs cursor-pointer hover:text-red-200">close</span>
                                    </div>
                                ))}
                                <button type="button" onClick={addIndustry} className="border-2 border-dashed border-outline-variant text-outline px-5 py-2 rounded-full text-sm font-medium hover:border-primary hover:text-primary transition-colors flex items-center gap-2">
                                    <span className="material-symbols-outlined text-sm">add</span> Thêm lĩnh vực
                                </button>
                            </div>
                        </section>

                        {/* LIÊN KẾT MẠNG XÃ HỘI */}
                        <section className="bg-surface-container-lowest rounded-lg p-8 shadow-sm">
                            <h2 className="text-lg font-bold text-on-surface mb-6 flex items-center gap-2"><span className="w-1.5 h-6 bg-primary rounded-full"></span> Liên kết mạng xã hội</h2>
                            <div className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center"><span className="material-symbols-outlined text-blue-600">social_leaderboard</span></div>
                                    <input name="facebook" value={formData.facebook} onChange={handleInputChange} className="flex-1 bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-full px-6 py-3" type="text" placeholder="facebook.com/your-page" />
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center"><span className="material-symbols-outlined text-blue-700">link</span></div>
                                    <input name="linkedin" value={formData.linkedin} onChange={handleInputChange} className="flex-1 bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-full px-6 py-3" type="text" placeholder="linkedin.com/company/your-company" />
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center"><span className="material-symbols-outlined text-slate-800">share</span></div>
                                    <input name="twitter" value={formData.twitter} onChange={handleInputChange} className="flex-1 bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-full px-6 py-3" placeholder="Twitter (X) handle" type="text" />
                                </div>
                            </div>
                        </section>

                        {/* Bottom Buttons */}
                        <div className="flex items-center justify-end gap-4 py-10">
                            <button onClick={() => navigate('/client')} className="px-10 py-3 rounded-full font-bold border-2 border-primary text-primary hover:bg-surface-container-low transition-colors">Hủy</button>
                            <button
                                onClick={handleSave}
                                className="px-10 py-3 bg-primary text-white rounded-full font-bold shadow-lg shadow-teal-900/20 hover:bg-teal-800 active:scale-95 transition-all"
                            >
                                Lưu thay đổi
                            </button>
                        </div>
                    </div>

                    {/* Sidebar Column (1/4) - PREVIEW CARD GIỮ NGUYÊN */}
                    <aside className="space-y-8">
                        <div className="bg-white rounded-lg shadow-xl shadow-slate-200/50 overflow-hidden border border-surface-variant/20 sticky top-44">
                            <div className="bg-gradient-to-r from-teal-600 to-teal-400 h-20"></div>
                            <div className="px-6 pb-6 -mt-10 text-center">
                                <div className="w-20 h-20 mx-auto rounded-full border-4 border-white overflow-hidden bg-white shadow-md shadow-slate-200">
                                    <img alt="Logo" className="w-full h-full object-cover" src={formData.logo_url || "https://lh3.googleusercontent.com/aida-public/AB6AXuBJRJ0K3lMdlvjEZCOW-3N4QJwqKGRGTDc3NDY9klOxc4piydxn9xDEM6PgrW4QWwweo8PklwRLFr8_H_WcDx4wSLDRCrkSS3wQrZh6M_oKaUIutaJeLBvU9IRmzpvFB429ZxYAYA7D5F-3VKtX_JKNHI3lF0F63J9j80FqYtFTOtyIKS1z6zECYlj1XlsmvXgzEfRGUpzQrL6oemgtX3rjI05kTNG5AgpQ894NUCVUWQ2FRljBlK3eOdV8YlEuOCD4wzXBCOo0Nr-r"} />
                                </div>
                                <h3 className="font-bold text-lg mt-3">{formData.company_name || "Tên công ty"}</h3>
                                <p className="text-slate-500 text-sm mb-4">Hoạt động từ {formData.founded_year || '2018'}</p>
                                <div className="flex justify-center gap-2 mb-6">
                                    {formData.industries.slice(0, 2).map(i => (
                                        <span key={i} className="px-2 py-1 bg-slate-100 text-[10px] font-bold uppercase tracking-tight rounded">{i}</span>
                                    ))}
                                </div>
                                <div className="text-left space-y-3 mb-6 text-xs text-slate-600">
                                    <div className="flex items-center gap-2"><span className="material-symbols-outlined text-base">location_on</span> {formData.address || 'Quận 1, TP. HCM'}</div>
                                    <div className="flex items-center gap-2"><span className="material-symbols-outlined text-base">group</span> {formData.size}</div>
                                </div>
                                <button
                                    onClick={() => navigate(`/public-profile/${profileId}`)}
                                    className="w-full py-2 bg-slate-900 text-white rounded-full text-sm font-bold hover:bg-teal-700 transition-all shadow-lg active:scale-95"
                                >
                                    Xem hồ sơ công khai
                                </button>
                            </div>
                        </div>
                    </aside>
                </div>
            </main>
        </div>
    );
}

export default CompanyProfile;