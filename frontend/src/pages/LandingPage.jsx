import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from '../api';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';


const LandingPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [companies, setCompanies] = useState([]);
    const [topJobs, setTopJobs] = useState([]);
    const [freelancers, setFreelancers] = useState([]);
    const [skillCounts, setSkillCounts] = useState({});
    const [loading, setLoading] = useState(true);

    const skillsToTrack = ['Java', 'Python', 'ReactJS', 'AWS', 'Android', 'NodeJS', 'C++', 'Data Eng'];

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [companiesRes, jobsRes, freelancersRes] = await Promise.all([
                    axios.get('companies/'),
                    axios.get('jobs/'),
                    axios.get('freelancers/')
                ]);
                
                let fetchedCompanies = companiesRes.data.results || companiesRes.data;
                if (!fetchedCompanies || fetchedCompanies.length === 0) {
                    fetchedCompanies = [
                        { id: 'm1', company_name: 'VNG Corporation', logo: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBBBs8b6M6l7yAXpwKxMssj0CTFRBrBXn1jWXTe8aEPeE8m8zAkwFoSQsA70B1oGsqrb2Yh-jPK2uoIYzZBit6EUUKq8K4HyI6bWLr6kz4DrU3md8WQLe_O5YtvDHsv8k0Q856NWhk45edC6nX05gBXvL8nvINKis_A3N4cbbXQCi6U_OiN_T954Roc4ByqIq-XbRDmW5MnNB-H76cg2NYe8YSuh0MrwPxbxw4X-MsYB21-2J_UFM5svH8VNsc5WSnEVY3GGlQsWAkq', industries: ['Game', 'Social', 'Tech'], address: 'Ho Chi Minh', jobs: {length: 12} },
                        { id: 'm2', company_name: 'FPT Software', logo: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB7FHYE7z49mG4jqf60Fr5cCCYX--536tI2yFI_EMDExbH7v_wK2YVwFKEMjQo4DvIirJC_-B3PVD8Js3G_Hes_0swQY16tQdJWTq4E7df59akCwT48ik5Gn9aivZfNKMVyjF_XF-U3F5_xiZimPMI-YFXRrVo5m5FN9bybbfY7M8t0gT7e6PTk9KFdWSpn0JbbNgoRKZJ17zdGtXxsU9MQNQOop4ZaAt5tMT_LiJx1THRUcfEjlNGJDhDmXWqc0KRo9B1mx3-1DBsJ', industries: ['Cloud', 'AI', 'Outsourcing'], address: 'Ho Chi Minh', jobs: {length: 45} },
                        { id: 'm3', company_name: 'Axon Enterprise', logo: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB4vLSC8sATMVZgyildOmY-V-eBurzmaxAogRAyREnTcTpwPT2JiIrrBteIgicGM7G8cDq12SEZYucwq4loxcGZ9JS4JlosbORONUlAjFAbm3c6jrH9b3E3P3Y7M90d3LmXRgvlo-XZUMh7GsTj7kIS7HXAIDQqmBdI3Zg5QyUDVbYyHbiFXooU_GX7Je2b0jhu-XChn0Ssgueuhwxi81Ip0Dl3lQNZSkqtzm-A1SUslTV7tHF8N69stD7BuV9yfDVPik5aM6-uAf2E', industries: ['Security', 'Hardware', 'IoT'], address: 'Ho Chi Minh', jobs: {length: 8} }
                    ];
                }
                
                const companiesWithJobs = fetchedCompanies
                    .filter(c => (c.jobs?.length || 0) > 0)
                    .sort((a, b) => (a.jobs?.length || 0) - (b.jobs?.length || 0));

                setCompanies(companiesWithJobs.slice(0, 6));

                const allJobs = jobsRes.data.results || jobsRes.data;
                const sortedJobs = [...allJobs].sort((a, b) => (b.budget || 0) - (a.budget || 0)).slice(0, 6);
                setTopJobs(sortedJobs);

                const counts = {};
                skillsToTrack.forEach(skill => {
                    counts[skill] = allJobs.filter(job => 
                        (job.title + job.description + (job.skills || []).join(' ')).toLowerCase().includes(skill.toLowerCase())
                    ).length;
                });
                setSkillCounts(counts);

                let fetchedFreelancers = freelancersRes.data.results || freelancersRes.data;
                if (!fetchedFreelancers || fetchedFreelancers.length === 0) {
                    fetchedFreelancers = [
                        { id: 'f1', full_name: 'Nguyen Van A', title: 'Senior Data Engineer', skill_list: ['Python', 'Spark', 'SQL'], location: 'Ho Chi Minh', level: 5 },
                        { id: 'f2', full_name: 'Tran Thi B', title: 'UI/UX Designer', skill_list: ['Figma', 'React', 'Tailwind'], location: 'Da Nang', level: 4 },
                        { id: 'f3', full_name: 'Le Van C', title: 'Fullstack Developer', skill_list: ['NodeJS', 'React', 'MongoDB'], location: 'Hanoi', level: 3 }
                    ];
                }
                setFreelancers(fetchedFreelancers.slice(0, 6));

            } catch (error) {
                console.error("Lỗi lấy dữ liệu:", error);
                // Fallback data in case of error
                setCompanies([
                    { id: 'm3', company_name: 'Axon Enterprise', logo: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB4vLSC8sATMVZgyildOmY-V-eBurzmaxAogRAyREnTcTpwPT2JiIrrBteIgicGM7G8cDq12SEZYucwq4loxcGZ9JS4JlosbORONUlAjFAbm3c6jrH9b3E3P3Y7M90d3LmXRgvlo-XZUMh7GsTj7kIS7HXAIDQqmBdI3Zg5QyUDVbYyHbiFXooU_GX7Je2b0jhu-XChn0Ssgueuhwxi81Ip0Dl3lQNZSkqtzm-A1SUslTV7tHF8N69stD7BuV9yfDVPik5aM6-uAf2E', industries: ['Security', 'Hardware', 'IoT'], address: 'Ho Chi Minh', jobs: {length: 8} },
                    { id: 'm1', company_name: 'VNG Corporation', logo: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBBBs8b6M6l7yAXpwKxMssj0CTFRBrBXn1jWXTe8aEPeE8m8zAkwFoSQsA70B1oGsqrb2Yh-jPK2uoIYzZBit6EUUKq8K4HyI6bWLr6kz4DrU3md8WQLe_O5YtvDHsv8k0Q856NWhk45edC6nX05gBXvL8nvINKis_A3N4cbbXQCi6U_OiN_T954Roc4ByqIq-XbRDmW5MnNB-H76cg2NYe8YSuh0MrwPxbxw4X-MsYB21-2J_UFM5svH8VNsc5WSnEVY3GGlQsWAkq', industries: ['Game', 'Social', 'Tech'], address: 'Ho Chi Minh', jobs: {length: 12} },
                    { id: 'm2', company_name: 'FPT Software', logo: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB7FHYE7z49mG4jqf60Fr5cCCYX--536tI2yFI_EMDExbH7v_wK2YVwFKEMjQo4DvIirJC_-B3PVD8Js3G_Hes_0swQY16tQdJWTq4E7df59akCwT48ik5Gn9aivZfNKMVyjF_XF-U3F5_xiZimPMI-YFXRrVo5m5FN9bybbfY7M8t0gT7e6PTk9KFdWSpn0JbbNgoRKZJ17zdGtXxsU9MQNQOop4ZaAt5tMT_LiJx1THRUcfEjlNGJDhDmXWqc0KRo9B1mx3-1DBsJ', industries: ['Cloud', 'AI', 'Outsourcing'], address: 'Ho Chi Minh', jobs: {length: 45} }
                ]);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    return (
        <div className="bg-[#f7f8f9] text-[#161d1b] font-sans antialiased">
            <style>{`
                .material-symbols-outlined {
                    font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
                }
                .fill-icon {
                    font-variation-settings: 'FILL' 1;
                }
                .primary-gradient {
                    background: linear-gradient(135deg, #006b5c 0%, #00bfa5 100%);
                }
                .glass-effect {
                    backdrop-filter: blur(24px);
                }
                .search-box-shadow {
                    box-shadow: 0 12px 48px -4px rgba(0, 0, 0, 0.12), 0 4px 16px -4px rgba(0, 0, 0, 0.08);
                }
                html {
                    font-size: 18px;
                }
                @media (min-width: 768px) {
                    html {
                        font-size: 20px;
                    }
                }

                .card-bg {
                    height: 160px;
                    background-color: #fff;
                    background-image: repeating-radial-gradient(
                        circle at bottom center, 
                        #ffffff 0, 
                        #ffffff 12px, 
                        #f0f0f0 12.5px, 
                        #ffffff 13px
                    );
                }
                .card-logo {
                    position: absolute;
                    top: 100px;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 130px;
                    height: 130px;
                    background-color: #fff;
                    border: 1px solid #e5e5e5;
                    border-radius: 1rem;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 20px;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
                    z-index: 10;
                }
                .card-logo img {
                    max-width: 100%;
                    max-height: 100%;
                    object-fit: contain;
                }
                .status-dot {
                    width: 10px;
                    height: 10px;
                    background-color: #00b14f;
                    border-radius: 50%;
                    display: inline-block;
                    box-shadow: 0 0 0 4px #d4f2e3;
                }
                .lang-switcher-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 6px 12px;
                    border-radius: 99px;
                    background: rgba(255, 255, 255, 0.1);
                    color: white;
                    font-size: 14px;
                    font-weight: 700;
                    transition: all 0.2s;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }
                .lang-switcher-btn:hover {
                    background: rgba(255, 255, 255, 0.2);
                    border-color: #00bfa5;
                }
                .flag-icon {
                    width: 20px;
                    height: 14px;
                    object-fit: cover;
                    border-radius: 2px;
                }
            `}</style>

            {/* Navigation */}
            <nav className="fixed top-0 w-full z-50 bg-slate-900/95 glass-effect border-b border-slate-800">
                <div className="flex justify-between items-center w-full px-10 py-5 max-w-[1440px] mx-auto">
                    <div className="flex items-center space-x-12">
                        <Link to="/" className="text-3xl font-black tracking-tighter text-white" style={{}}>FreelanceAI</Link>
                        <div className="hidden md:flex space-x-10 text-base font-semibold">
                            <Link to="/about" className="text-slate-300 hover:text-white transition-colors">{t('nav.about')}</Link>
                            <Link to="/blog" className="text-slate-300 hover:text-white transition-colors">{t('nav.blog')}</Link>
                        </div>
                    </div>
                    <div className="flex items-center space-x-6">
                        {/* Language Switcher */}
                        <div className="flex items-center">
                            <button 
                                onClick={() => i18n.changeLanguage(i18n.language === 'vi' ? 'en' : 'vi')}
                                className="lang-switcher-btn"
                            >
                                {i18n.language === 'vi' ? (
                                    <>
                                        <img src="https://flagcdn.com/w40/vn.png" alt="VN" className="flag-icon" />
                                        <span>VI</span>
                                    </>
                                ) : (
                                    <>
                                        <img src="https://flagcdn.com/w40/us.png" alt="EN" className="flag-icon" />
                                        <span>EN</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <Link to="/login" className="text-base font-semibold text-slate-300 hover:text-white px-6 py-3">{t('nav.signIn')}</Link>
                        <Link to="/register" className="bg-[#00bfa5] text-white px-10 py-3.5 rounded-full font-black text-base hover:bg-[#00a891] transition-all transform hover:scale-105">{t('nav.signUp')}</Link>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="pt-48 pb-32 bg-slate-900 relative overflow-hidden">
                <div className="max-w-7xl mx-auto px-10 text-center relative z-10">
                    <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-white mb-12 tracking-tight leading-tight">
                        {t('hero.title')}
                    </h1>
                </div>
                {/* Decorative Element */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#00bfa5]/10 rounded-full blur-[120px] pointer-events-none"></div>
            </section>

            {/* Top Employers Section */}
            <section className="py-32 bg-white">
                <div className="max-w-[1440px] mx-auto px-10">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-20 gap-6">
                        <div>
                            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight">{t('topEmployers.title')}</h2>
                            <p className="text-slate-500 mt-6 text-xl lg:text-2xl font-medium">{t('topEmployers.subtitle')}</p>
                        </div>
                        <Link to="/companies" className="text-[#00bfa5] font-black text-xl flex items-center hover:translate-x-2 transition-transform">
                            {t('topEmployers.viewAll')} <span className="material-symbols-outlined text-3xl ml-2">arrow_forward</span>
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {companies.map((company) => (
                            <div key={company.id} onClick={() => navigate(`/public-profile/${company.id}`)} className="bg-white border border-[#e5e5e5] rounded-xl flex flex-col relative overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-1 group cursor-pointer">
                                <div className="card-bg"></div>
                                <div className="card-logo">
                                    <img src={company.logo || 'https://via.placeholder.com/150'} alt="Logo" />
                                </div>
                                <div className="pt-16 px-6 pb-6 text-center flex-grow flex flex-col">
                                    <h3 className="text-lg font-bold text-[#121212] mb-4 group-hover:text-[#00bfa5] transition-colors">{company.company_name}</h3>
                                    <div className="flex flex-wrap justify-center gap-2 mb-auto">
                                        {(company.industries || ['Tech']).slice(0, 3).map((tag, idx) => (
                                            <span key={idx} className="bg-[#f4f4f4] text-[#555555] text-[11px] font-medium px-3 py-1 rounded-full">{tag}</span>
                                        ))}
                                    </div>
                                </div>
                                <div className="bg-[#fafafa] border-t border-[#e5e5e5] p-4 flex justify-between items-center">
                                    <span className="text-[#777777] text-xs font-medium">{company.address || 'Viet Nam'}</span>
                                    <div className="flex items-center gap-2 text-[#121212] text-[13px] font-bold">
                                        <span className="status-dot"></span> {company.jobs?.length || 0} {t('topEmployers.jobsCount')} <span className="text-[#a0a0a0] text-sm">&gt;</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Top Freelancers Section - MỚI THÊM */}
            <section className="py-32 bg-slate-50">
                <div className="max-w-[1440px] mx-auto px-10">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-20 gap-6">
                        <div>
                            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight">{t('topFreelancers.title')}</h2>
                            <p className="text-slate-500 mt-6 text-xl lg:text-2xl font-medium">{t('topFreelancers.subtitle')}</p>
                        </div>
                        <Link to="/freelancers" className="text-[#00bfa5] font-black text-xl flex items-center hover:translate-x-2 transition-transform">
                            {t('topFreelancers.viewAll')} <span className="material-symbols-outlined text-3xl ml-2">arrow_forward</span>
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {freelancers.slice(0, 6).map((fl) => (
                            <div key={fl.id} onClick={() => navigate(`/public-freelancer/${fl.id}`)} className="bg-white border border-[#e5e5e5] rounded-xl flex flex-col relative overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-1 group cursor-pointer">
                                <div className="card-bg opacity-40"></div>
                                <div className="card-logo rounded-full overflow-hidden p-0 border-4 border-white shadow-xl">
                                    <img src={fl.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(fl.full_name)}&background=random`} alt="Avatar" className="w-full h-full object-cover" />
                                </div>
                                <div className="pt-16 px-6 pb-6 text-center flex-grow flex flex-col">
                                    <h3 className="text-lg font-bold text-[#121212] mb-1 group-hover:text-[#00bfa5] transition-colors">{fl.full_name}</h3>
                                    <p className="text-sm font-semibold text-primary mb-4">{fl.professional_title || fl.title || t('common.itProfessional')}</p>
                                    <div className="flex flex-wrap justify-center gap-2 mb-auto">
                                        {(fl.skill_list || ['Developer']).slice(0, 3).map((skill, idx) => (
                                            <span key={idx} className="bg-emerald-50 text-emerald-700 text-[11px] font-bold px-3 py-1 rounded-full border border-emerald-100">{skill}</span>
                                        ))}
                                    </div>
                                </div>
                                <div className="bg-[#fafafa] border-t border-[#e5e5e5] p-4 flex justify-between items-center">
                                    <span className="text-[#777777] text-xs font-medium">{fl.location || t('common.remote')}</span>
                                    <div className="flex items-center gap-2 text-[#121212] text-[13px] font-bold">
                                        <span className="material-symbols-outlined text-amber-400 text-sm fill-icon">star</span>
                                        {fl.level || 1} {t('topFreelancers.level')} <span className="text-[#a0a0a0] text-sm">&gt;</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="py-32 bg-slate-50 border-y border-slate-200">
                <div className="max-w-[1440px] mx-auto px-10">
                    <h2 className="text-4xl font-black text-slate-900 mb-16 text-center tracking-tight">{t('skills.title')}</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                        {skillsToTrack.map((skill) => (
                            <Link key={skill} to={`/find-jobs?keyword=${skill}`} className="bg-white p-8 rounded-3xl border border-slate-200 hover:border-[#00bfa5] hover:shadow-xl transition-all group flex flex-col justify-between">
                                <div className="flex justify-between items-start mb-6">
                                    <span className="text-3xl font-black text-slate-900">{skill}</span>
                                    {['Java', 'ReactJS'].includes(skill) && <span className="bg-red-500 text-white text-xs px-3 py-1 rounded-full font-black tracking-widest">{t('skills.hot')}</span>}
                                </div>
                                <div className="text-xl text-slate-500 font-semibold group-hover:text-[#00bfa5] transition-colors">
                                    {skillCounts[skill] || 0} {t('skills.available')} <span className="material-symbols-outlined align-middle ml-1">trending_up</span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-slate-950 text-slate-400 py-24 px-10">
                <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-4 gap-20">
                    <div className="space-y-8">
                        <div className="text-3xl font-black text-white tracking-tighter">FreelanceAI</div>
                        <p className="text-lg leading-relaxed max-w-sm">{t('footer.desc')}</p>
                    </div>
                    <div>
                        <h4 className="font-black text-white mb-8 uppercase text-sm tracking-[0.2em]">{t('footer.platform')}</h4>
                        <ul className="space-y-4 text-lg">
                            <li><Link className="hover:text-[#00bfa5] transition-colors" to="/about">{t('nav.about')}</Link></li>
                             <li><Link className="hover:text-[#00bfa5] transition-colors" to="/careers">{t('footer.careers')}</Link></li>
                             <li><Link className="hover:text-[#00bfa5] transition-colors" to="/press">{t('footer.press')}</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-black text-white mb-8 uppercase text-sm tracking-[0.2em]">{t('footer.legal')}</h4>
                        <ul className="space-y-4 text-lg">
                             <li><Link className="hover:text-[#00bfa5] transition-colors" to="/privacy">{t('footer.privacy')}</Link></li>
                             <li><Link className="hover:text-[#00bfa5] transition-colors" to="/terms">{t('footer.terms')}</Link></li>
                             <li><Link className="hover:text-[#00bfa5] transition-colors" to="/cookies">{t('footer.cookies')}</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-black text-white mb-8 uppercase text-sm tracking-[0.2em]">{t('footer.contact')}</h4>
                        <p className="text-lg mb-6">support@freelanceai.com</p>
                        <div className="flex space-x-6 mt-6">
                            <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center hover:bg-[#00bfa5] hover:text-white transition-all transform hover:scale-110 cursor-pointer">
                                <span className="material-symbols-outlined text-xl">alternate_email</span>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center hover:bg-[#00bfa5] hover:text-white transition-all transform hover:scale-110 cursor-pointer">
                                <span className="material-symbols-outlined text-xl">language</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="max-w-[1440px] mx-auto mt-20 pt-12 border-t border-slate-900 text-center text-sm font-medium tracking-widest text-slate-500 uppercase">
                    {t('footer.rights')}
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;