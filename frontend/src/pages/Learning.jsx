import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import FreelancerSidebar from '../components/FreelancerSidebar';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { useTranslation } from 'react-i18next';

function Learning() {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const userId = sessionStorage.getItem('user_id');
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    
    // STATES FOR PERSONALIZATION
    const [careerGoal, setCareerGoal] = useState("");

    // Safely map milestone_badge to valid Material Icons
    const getMilestoneIcon = (badgeStr) => {
        if (!badgeStr) return 'flag';
        const lower = badgeStr.toLowerCase();
        if (lower.includes('junior') || lower.includes('beginner') || lower.includes('1')) return 'school';
        if (lower.includes('mid') || lower.includes('intermediate') || lower.includes('2')) return 'military_tech';
        if (lower.includes('senior') || lower.includes('advanced') || lower.includes('3')) return 'workspace_premium';
        if (lower.includes('expert') || lower.includes('master')) return 'diamond';
        // Check if it's a known valid material icon name (simple heuristic)
        if (!badgeStr.includes('_level') && badgeStr.length < 20 && /^[a-z_]+$/.test(badgeStr)) return badgeStr;
        return 'flag';
    };

    const [analyzing, setAnalyzing] = useState(false);
    const [analysis, setAnalysis] = useState(null);
    const [completedTasks, setCompletedTasks] = useState({}); // { "mIdx-tIdx": true }
    const [savedProjects, setSavedProjects] = useState([]);
    const [xp, setXp] = useState(0);
    const [level, setLevel] = useState(1);
    const [error, setError] = useState(null);

    // STATES FOR AI QUIZ (AUTO-VERIFICATION)
    const [quizModalOpen, setQuizModalOpen] = useState(false);
    const [quizLoading, setQuizLoading] = useState(false);
    const [currentQuiz, setCurrentQuiz] = useState([]);
    const [activeTaskKey, setActiveTaskKey] = useState(null); // "mIdx-tIdx"
    const [quizAnswers, setQuizAnswers] = useState({}); // { questionIndex: selectedOptionIndex }
    const [quizResult, setQuizResult] = useState(null);

    // Scroll to result when quiz ends
    useEffect(() => {
        if (quizResult) {
            setTimeout(() => {
                const element = document.getElementById('quiz-result-view');
                if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
        }
    }, [quizResult]);

    // STATES FOR MINI PROJECT GENERATOR
    const [projectModalOpen, setProjectModalOpen] = useState(false);
    const [projectLoading, setProjectLoading] = useState(false);
    const [projectTopic, setProjectTopic] = useState("");
    const [generatedProject, setGeneratedProject] = useState(null);
    const [savingProject, setSavingProject] = useState(false);

    // ACCORDION STATE
    const [expandedMilestones, setExpandedMilestones] = useState({0: true});

    // RADAR CHART DATA
    const [radarData, setRadarData] = useState([]);

    // INTERVIEW PREP STATE
    const [activeTab, setActiveTab] = useState("roadmap"); // "roadmap" | "interview"
    const [interviewData, setInterviewData] = useState(null);
    const [generatingInterview, setGeneratingInterview] = useState(false);
    const [interviewFilterCat, setInterviewFilterCat] = useState("All");
    const [interviewFilterDiff, setInterviewFilterDiff] = useState("All");
    const [interviewFilterCompany, setInterviewFilterCompany] = useState("All");
    const [expandedQuestions, setExpandedQuestions] = useState({});
    const [savedQuestionIds, setSavedQuestionIds] = useState([]);
    const [practiceHistory, setPracticeHistory] = useState([]);

    // STATES FOR INTERVIEW PRACTICE
    const [practiceModalOpen, setPracticeModalOpen] = useState(false);
    const [selectedQuestion, setSelectedQuestion] = useState(null);
    const [userAnswer, setUserAnswer] = useState("");
    const [reviewLoading, setReviewLoading] = useState(false);
    const [reviewResult, setReviewResult] = useState(null);

    // XỬ LÝ ĐĂNG XUẤT
    const handleLogout = (e) => {
        if (e) e.preventDefault();
        if (window.confirm(t('common.logoutConfirm'))) {
            sessionStorage.clear();
            navigate('/');
        }
    };

    // LẤY THÔNG TIN USER TỪ BACKEND
    const fetchUserData = async () => {
        try {
            const response = await api.get('freelancers/');
            const allProfiles = response.data.results || response.data;
            const myProfile = allProfiles.find(p => String(p.user) === String(userId));
            if (myProfile) {
                setProfile(myProfile);
                setCareerGoal(myProfile.career_goal || "");
                setXp(myProfile.xp || 0);
                setLevel(myProfile.level || 1);
                
                // Lấy lộ trình và task đã hoàn thành từ DB
                if (myProfile.learning_roadmap) {
                    setAnalysis(myProfile.learning_roadmap);
                    generateMockRadarData(myProfile.learning_roadmap, myProfile.completed_tasks || {});
                }
                if (myProfile.completed_tasks) {
                    setCompletedTasks(myProfile.completed_tasks);
                }
                if (myProfile.saved_projects) {
                    setSavedProjects(myProfile.saved_projects);
                }
                if (myProfile.interview_prep_data) {
                    setInterviewData(myProfile.interview_prep_data);
                }
                fetchPracticeHistory();
            }
        } catch (error) {
            console.error("Lỗi khi tải dữ liệu:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (userId) fetchUserData();
        else setLoading(false);
    }, [userId]);

    // LƯU CẬP NHẬT PROFILE VÀO BACKEND
    const updateProfileData = async (updateData) => {
        if (!profile) return;
        try {
            await api.patch(`freelancers/${profile.id}/`, updateData);
        } catch (err) {
            console.error("Lỗi update profile", err);
        }
    };

    // GENERATE RADAR DATA (Mock base on roadmap)
    const generateMockRadarData = (roadmapData, completed) => {
        if (!roadmapData || !roadmapData.roadmap) return;
        // Gom nhóm kỹ năng từ Milestone title
        const skills = {};
        roadmapData.roadmap.forEach((m, mIdx) => {
            const skillName = m.milestone.split(':')[0].substring(0, 15); // Lấy chữ đầu làm tên kỹ năng
            if (!skills[skillName]) skills[skillName] = { total: 0, done: 0 };
            m.tasks.forEach((t, tIdx) => {
                skills[skillName].total++;
                if (completed[`${mIdx}-${tIdx}`]) skills[skillName].done++;
            });
        });

        const data = Object.keys(skills).map(key => ({
            subject: key,
            A: skills[key].total === 0 ? 0 : Math.round((skills[key].done / skills[key].total) * 100),
            fullMark: 100,
        }));
        
        // Cần ít nhất 3 đỉnh cho Radar
        while(data.length < 3) {
            data.push({ subject: 'Soft Skills', A: 20, fullMark: 100 });
        }
        setRadarData(data.slice(0, 6)); // Giới hạn 6 đỉnh cho đẹp
    };

    // HÀM GỌI AI PHÂN TÍCH LỘ TRÌNH HỌC TẬP MỚI
    const handleGenerateRoadmap = async () => {
        if (!profile?.cv_url) {
            setError(t('profile.noCV'));
            return;
        }

        setAnalyzing(true);
        setError(null);

        try {
            const response = await api.post('ai-analyze-cv/', { career_goal: careerGoal });
            const data = response.data.analysis;
            setAnalysis(data);
            setCompletedTasks({}); // Reset
            setInterviewData(null); // Clear stale interview data UI
            generateMockRadarData(data, {});
            setExpandedMilestones({0: true});
            
            updateProfileData({ completed_tasks: {} });
        } catch (error) {
            console.error("Lỗi phân tích lộ trình:", error);
            setError(error.response?.data?.error || t('learning.analyzing'));
        } finally {
            setAnalyzing(false);
        }
    };

    // HÀM TẠO BỘ CÂU HỎI PHỎNG VẤN
    const handleGenerateInterview = async (forceAi = false) => {
        setGeneratingInterview(true);
        setError("");
        try {
            const payload = { company_type: interviewFilterCompany };
            if (forceAi) payload.force_ai = true;
            
            const response = await api.post("ai-engine/generate-interview/", payload);
            setInterviewData(response.data);
            setExpandedQuestions({});
        } catch (error) {
            console.error("Lỗi khi tạo bộ câu hỏi:", error);
            setError(error.response?.data?.error || t('learning.interview.generating'));
        } finally {
            setGeneratingInterview(false);
        }
    };

    // HÀM LƯU BỘ CÂU HỎI VÀO MY PRACTICE
    const fetchPracticeHistory = async () => {
        try {
            const res = await api.get('ai-engine/practice-history/');
            setPracticeHistory(res.data);
        } catch (err) {
            console.error("Lỗi lấy lịch sử luyện tập:", err);
        }
    };

    const handleSaveQuestion = async (e, qId) => {
        e.stopPropagation();
        if (!qId) return;
        try {
            const res = await api.post('ai-engine/save-interview-question/', { question_id: qId });
            if (res.data.status === 'saved') {
                setSavedQuestionIds(prev => [...prev, qId]);
            } else {
                setSavedQuestionIds(prev => prev.filter(id => id !== qId));
            }
        } catch (error) {
            alert(error.response?.data?.error || t('common.loading'));
        }
    };

    // SCROLL TO TOP WHEN FILTER CHANGES
    useEffect(() => {
        const listContainer = document.querySelector('.interview-list-container');
        if (listContainer) {
            listContainer.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [interviewFilterCat, interviewFilterDiff, interviewFilterCompany]);

    // HÀM LUYỆN TẬP PHỎNG VẤN
    const handlePracticeClick = (question) => {
        setSelectedQuestion(question);
        setPracticeModalOpen(true);
        setUserAnswer("");
        setReviewResult(null);
    };

    const handleSubmitAnswer = async () => {
        if (!userAnswer.trim()) return;
        setReviewLoading(true);
        try {
            const response = await api.post('ai-engine/review-answer/', {
                question_text: selectedQuestion.question,
                question_type: selectedQuestion.type,
                user_answer: userAnswer
            });
            setReviewResult(response.data);
            fetchPracticeHistory(); // Refresh history
            
            // Re-fetch profile to get updated readiness score if necessary
            const profRes = await api.get('freelancers/me/');
            if (profRes.data.interview_prep_data) {
                setInterviewData(profRes.data.interview_prep_data);
            }
        } catch (error) {
            console.error("Lỗi đánh giá câu trả lời:", error);
            alert(t('learning.quiz.failed'));
        } finally {
            setReviewLoading(false);
        }
    };

    // HÀM IN PDF
    const handlePrintPDF = () => {
        window.print();
    };

    // HÀM CLICK VÀO TASK (LÀM QUIZ)
    const handleTaskClick = async (mIdx, tIdx, taskTitle) => {
        const key = `${mIdx}-${tIdx}`;
        if (completedTasks[key]) return; // Đã xong rồi thì bỏ qua

        setActiveTaskKey(key);
        setQuizModalOpen(true);
        setQuizLoading(true);
        setCurrentQuiz([]);
        setQuizResult(null);
        setQuizAnswers({});

        try {
            const response = await api.post('ai-engine/generate-quiz/', {
                task_title: taskTitle,
                career_goal: careerGoal
            });
            setCurrentQuiz(response.data.quiz);
        } catch (err) {
            console.error("Lỗi sinh quiz", err);
            setQuizResult({ success: false, message: t('learning.quiz.failed') });
        } finally {
            setQuizLoading(false);
        }
    };

    // CHẤM ĐIỂM QUIZ (Cần 80% đúng, tức 8/10)
    const handleSubmitQuiz = () => {
        let score = 0;
        currentQuiz.forEach((q, idx) => {
            if (quizAnswers[idx] === q.correct_answer_index) score++;
        });

        const passingScore = Math.ceil(currentQuiz.length * 0.8);

        if (score >= passingScore) {
            setQuizResult({ success: true, score: score, total: currentQuiz.length });
            
            const newTasks = { ...completedTasks, [activeTaskKey]: true };
            setCompletedTasks(newTasks);
            
            const newXp = xp + 100; // Tăng XP lên 100 cho 10 câu
            const newLevel = Math.floor(newXp / 500) + 1;
            setXp(newXp);
            setLevel(newLevel);

            updateProfileData({ completed_tasks: newTasks, xp: newXp, level: newLevel });
            generateMockRadarData(analysis, newTasks); // Cập nhật lại Radar
            
            // let user read explanations if they want
            // setTimeout(() => setQuizModalOpen(false), 3000);
        } else {
            setQuizResult({ success: false, score: score, total: currentQuiz.length, message: t('learning.quiz.passingScore', { count: passingScore }) + " " + t('learning.quiz.tryAgain') });
        }
    };

    // HÀM SINH DỰ ÁN MINI
    const handleGenerateProject = async () => {
        setProjectLoading(true);
        setGeneratedProject(null);
        try {
            const response = await api.post('ai-engine/generate-project/', {
                topic_interest: projectTopic
            });
            setGeneratedProject(response.data.project);
        } catch (err) {
            console.error(err);
        } finally {
            setProjectLoading(false);
        }
    };

    // LƯU DỰ ÁN VÀO PORTFOLIO
    const handleSaveProject = async () => {
        if (!generatedProject) return;
        setSavingProject(true);
        const newSaved = [...savedProjects, generatedProject];
        setSavedProjects(newSaved);
        await updateProfileData({ saved_projects: newSaved });
        setSavingProject(false);
        setProjectModalOpen(false);
        alert(t('learning.project.saved'));
    };

    // TÍNH TOÁN TIẾN ĐỘ
    const calculateProgress = () => {
        if (!analysis || !analysis.roadmap) return 0;
        let total = 0;
        let completed = 0;
        analysis.roadmap.forEach((m, mIdx) => {
            m.tasks.forEach((t, tIdx) => {
                total++;
                if (completedTasks[`${mIdx}-${tIdx}`]) completed++;
            });
        });
        return total === 0 ? 0 : Math.round((completed / total) * 100);
    };

    const progress = calculateProgress();

    if (loading) return <div className="flex justify-center items-center min-h-screen text-teal-600 font-bold">{t('common.loading')}</div>;

    return (
        <div className="bg-slate-50 min-h-screen font-['Inter'] relative">
            <nav className="fixed top-0 w-full z-50 glass-nav flex justify-between items-center px-6 py-3 shadow-xl shadow-teal-950/5">
                <div className="flex items-center gap-4">
                    <span className="text-xl font-bold tracking-tighter text-teal-700">FreelanceAI</span>
                    <div className="hidden md:flex ml-8 gap-6"></div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-teal-50 rounded-full border border-teal-100 shadow-sm cursor-help" title={`Next level in ${500 - (xp % 500)} XP`}>
                        <span className="material-symbols-outlined text-teal-600 text-sm">stars</span>
                        <span className="text-xs font-bold text-teal-700">{xp} XP</span>
                        <span className="text-[10px] bg-teal-600 text-white px-1.5 py-0.5 rounded-md ml-1">LV {level}</span>
                    </div>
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
                        {sessionStorage.getItem('username') || 'User'}
                    </span>
                    <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-teal-100 bg-slate-100">
                        <img alt="User" className="w-full h-full object-cover" src={profile?.avatar || `https://ui-avatars.com/api/?name=${sessionStorage.getItem('username') || 'User'}`} />
                    </div>
                </div>
            </nav>

            <FreelancerSidebar profile={profile} username={sessionStorage.getItem('username')} handleLogout={handleLogout} />

            <main className="md:ml-64 pt-24 pb-12 px-8">
                <div className="max-w-6xl mx-auto">
                    
                    {/* Hero Section */}
                    <div className="mb-10 bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-200/60 relative overflow-hidden">
                        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                            <div>
                                <div className="inline-flex items-center gap-2 bg-rose-50 text-rose-600 px-3 py-1 rounded-full text-xs font-bold mb-4 border border-rose-100">
                                    <span className="material-symbols-outlined text-sm">local_fire_department</span>
                                    {t('learning.xpStreak')}
                                </div>
                                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-4">{t('learning.targetTitle')}</h1>
                                <p className="text-slate-500 mb-6 leading-relaxed">{t('learning.targetSubtitle')}</p>
                                
                                {!analysis ? (
                                    <div className="flex gap-3 max-w-md">
                                        <input 
                                            type="text" 
                                            value={careerGoal}
                                            onChange={(e) => setCareerGoal(e.target.value)}
                                            placeholder={t('learning.goalPlaceholder')}
                                            className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                                        />
                                        <button 
                                            onClick={handleGenerateRoadmap}
                                            disabled={analyzing}
                                            className="bg-teal-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-teal-700 transition-all shadow-lg shadow-teal-900/10 disabled:bg-slate-200 disabled:text-slate-400 flex items-center justify-center min-w-[120px]"
                                        >
                                            {analyzing ? <span className="material-symbols-outlined animate-spin">sync</span> : t('learning.createRoadmap')}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-4">
                                        <div className="bg-slate-100 px-4 py-2 rounded-xl border border-slate-200 flex items-center gap-2">
                                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('learning.currentGoal')}</span>
                                            <span className="font-bold text-slate-800">{careerGoal || profile?.career_goal || "Unknown"}</span>
                                        </div>
                                        <button 
                                            onClick={() => {
                                                if (window.confirm(t('learning.confirmChangeGoal'))) {
                                                    setAnalysis(null);
                                                    setInterviewData(null); // Clear old interview data
                                                }
                                            }}
                                            className="text-teal-600 text-sm font-bold hover:underline flex items-center gap-1"
                                        >
                                            <span className="material-symbols-outlined text-sm">refresh</span>
                                            {t('learning.changeGoal')}
                                        </button>
                                    </div>
                                )}
                            </div>
                            <div className="hidden lg:flex justify-end gap-4">
                                <div className="bg-teal-50 rounded-3xl p-6 border border-teal-100 w-full max-w-[200px] flex flex-col justify-center">
                                    <div className="flex items-center justify-between mb-4">
                                        <span className="text-xs font-bold text-teal-600 uppercase">{t('learning.overallProgress')}</span>
                                        <span className="text-xl font-black text-teal-700">{progress}%</span>
                                    </div>
                                    <div className="w-full bg-teal-200/40 h-3 rounded-full mb-2 overflow-hidden">
                                        <div className="bg-teal-600 h-full transition-all duration-1000" style={{ width: `${progress}%` }}></div>
                                    </div>
                                    <p className="text-[9px] text-teal-600/70 font-medium">Completed {Object.keys(completedTasks).length} {t('learning.tasksCompleted')}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="mb-8 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl flex items-center gap-3">
                            <span className="material-symbols-outlined">error</span>
                            <p className="text-sm font-semibold">{error}</p>
                        </div>
                    )}

                    {/* TABS */}
                    <div className="flex border-b border-slate-200 mb-8 mt-2">
                        <button 
                            onClick={() => setActiveTab("roadmap")}
                            className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors ${activeTab === "roadmap" ? "border-teal-600 text-teal-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}
                        >
                            {t('learning.roadmapTab')}
                        </button>
                        <button 
                            onClick={() => setActiveTab("interview")}
                            className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === "interview" ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}
                        >
                            <span className="material-symbols-outlined text-sm">record_voice_over</span>
                            {t('learning.interviewTab')}
                        </button>
                    </div>

                    {activeTab === "roadmap" ? (
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                        {/* LEFT: Dynamic Roadmap */}
                        <div className="xl:col-span-2 space-y-6">
                            <div className="flex items-center justify-between px-2">
                                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-teal-600">route</span>
                                    {t('learning.roadmapTab')}
                                </h2>
                                <span className="text-xs font-medium text-slate-500 bg-slate-200/50 px-3 py-1 rounded-full border border-slate-200">
                                    Click task to start AI Quiz
                                </span>
                            </div>

                            {analysis ? (
                                <div className="space-y-4">
                                    {analysis.roadmap?.map((milestone, mIdx) => (
                                        <div key={mIdx} className="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
                                            <div 
                                                onClick={() => setExpandedMilestones(prev => ({...prev, [mIdx]: !prev[mIdx]}))}
                                                className="p-5 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between cursor-pointer hover:bg-slate-100 transition-colors"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center overflow-hidden">
                                                        <span className="material-symbols-outlined">{getMilestoneIcon(milestone.milestone_badge)}</span>
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold text-slate-800 text-lg">{milestone.milestone}</h3>
                                                        {milestone.key_outcomes && milestone.key_outcomes.length > 0 && (
                                                            <p className="text-xs text-slate-500 mt-1">Goal: {milestone.key_outcomes.join(', ')}</p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-[10px] bg-white border border-slate-200 px-2 py-1 rounded-lg text-slate-500 font-bold uppercase tracking-wider">
                                                        {milestone.tasks?.length || 0} {t('learning.tasks')}
                                                    </span>
                                                    <span className={`material-symbols-outlined text-slate-400 transition-transform ${expandedMilestones[mIdx] ? 'rotate-180' : ''}`}>
                                                        expand_more
                                                    </span>
                                                </div>
                                            </div>
                                            
                                            {expandedMilestones[mIdx] && (
                                                <div className="p-5 space-y-6">
                                                    {milestone.suggested_projects && milestone.suggested_projects.length > 0 && (
                                                        <div className="bg-indigo-50/50 rounded-2xl p-4 border border-indigo-100/50">
                                                            <h4 className="text-xs font-bold text-indigo-800 uppercase tracking-wider mb-3 flex items-center gap-2">
                                                                <span className="material-symbols-outlined text-sm">rocket_launch</span>
                                                                {t('learning.project.title')}
                                                            </h4>
                                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                                {milestone.suggested_projects.map((proj, pIdx) => (
                                                                    <div key={pIdx} className="bg-white p-3 rounded-xl border border-indigo-100 shadow-sm hover:shadow-md transition-shadow group relative overflow-hidden">
                                                                        <div className="flex justify-between items-start mb-2">
                                                                            <h5 className="font-bold text-sm text-slate-800 group-hover:text-indigo-600 transition-colors">{proj.title}</h5>
                                                                            <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${proj.difficulty === 'beginner' ? 'bg-green-100 text-green-700' : proj.difficulty === 'advanced' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                                                                                {proj.difficulty || 'Normal'}
                                                                            </span>
                                                                        </div>
                                                                        <p className="text-xs text-slate-500 mb-3 line-clamp-2">{proj.description}</p>
                                                                        {proj.github_template && (
                                                                            <a href={proj.github_template} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded hover:bg-slate-200 transition-colors">
                                                                                <span className="material-symbols-outlined text-[12px]">code</span>
                                                                                Template
                                                                            </a>
                                                                        )}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="space-y-3">
                                                        {milestone.tasks?.map((task, tIdx) => {
                                                            const isDone = completedTasks[`${mIdx}-${tIdx}`];
                                                            return (
                                                                <div 
                                                                    key={tIdx} 
                                                                    className={`p-4 rounded-2xl transition-all border group ${isDone ? 'bg-teal-50/30 border-teal-100 opacity-70' : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm'}`}
                                                                >
                                                                    <div className="flex gap-4">
                                                                        <div 
                                                                            onClick={() => handleTaskClick(mIdx, tIdx, task.task)}
                                                                            className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center border-2 transition-all cursor-pointer ${isDone ? 'bg-teal-600 border-teal-600 text-white shadow-md shadow-teal-600/20' : 'border-slate-200 bg-slate-50 text-slate-400 group-hover:border-teal-500 group-hover:text-teal-500 group-hover:bg-teal-50'}`}
                                                                            title={t('learning.startQuiz')}
                                                                        >
                                                                            {isDone ? <span className="material-symbols-outlined text-lg font-bold">check</span> : <span className="material-symbols-outlined text-lg">quiz</span>}
                                                                        </div>
                                                                        
                                                                        <div className="flex-1 min-w-0">
                                                                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                                                                    task.priority === 'Critical' ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                                                                                    task.priority === 'Important' ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'bg-slate-100 text-slate-500 border border-slate-200'
                                                                                }`}>
                                                                                    {task.priority || t('learning.recommended')}
                                                                                </span>
                                                                                {task.difficulty && (
                                                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200 uppercase">
                                                                                        {task.difficulty}
                                                                                    </span>
                                                                                )}
                                                                                {task.estimated_time && (
                                                                                    <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                                                                                        <span className="material-symbols-outlined text-[12px]">schedule</span>
                                                                                        {task.estimated_time}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <p className={`text-sm font-medium ${isDone ? 'text-slate-500 line-through' : 'text-slate-800'}`}>{task.task}</p>
                                                                            
                                                                            {!isDone && task.multiple_learning_links && task.multiple_learning_links.length > 0 && (
                                                                                <div className="mt-3 flex flex-wrap gap-2">
                                                                                    {task.multiple_learning_links.map((link, lIdx) => (
                                                                                        <a 
                                                                                            key={lIdx}
                                                                                            href={link.url}
                                                                                            target="_blank"
                                                                                            rel="noreferrer"
                                                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-white hover:text-indigo-600 hover:border-indigo-200 transition-colors"
                                                                                        >
                                                                                            <span className="material-symbols-outlined text-[14px]">
                                                                                                {link.type === 'video' ? 'play_circle' : link.type === 'coding' ? 'code' : 'menu_book'}
                                                                                            </span>
                                                                                            {link.title}
                                                                                        </a>
                                                                                    ))}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="bg-white rounded-[2rem] p-12 text-center border border-dashed border-slate-300">
                                    <span className="material-symbols-outlined text-5xl text-slate-200 mb-4">rocket_launch</span>
                                    <p className="text-slate-400 font-medium">{t('learning.noRoadmap')}</p>
                                </div>
                            )}
                        </div>

                        {/* RIGHT SIDEBAR */}
                        <div className="space-y-8">
                            
                            {/* OVERVIEW METRICS */}
                            {analysis && (
                                <div className="space-y-6">
                                    <div className="bg-white rounded-3xl p-6 border border-slate-200/60 shadow-sm flex flex-col items-center">
                                        <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2 w-full justify-center">
                                            <span className="material-symbols-outlined text-indigo-500">speed</span>
                                            {t('learning.skillScore')}
                                        </h3>
                                        <div className="relative w-32 h-32 flex items-center justify-center">
                                            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                                                <circle cx="50" cy="50" r="40" fill="transparent" stroke="#f1f5f9" strokeWidth="12" />
                                                <circle 
                                                    cx="50" cy="50" r="40" fill="transparent" 
                                                    stroke={analysis.job_readiness_score >= 80 ? '#10b981' : analysis.job_readiness_score >= 60 ? '#f59e0b' : '#ef4444'} 
                                                    strokeWidth="12" 
                                                    strokeDasharray="251.2" 
                                                    strokeDashoffset={251.2 - (251.2 * (analysis.job_readiness_score || 0)) / 100}
                                                    strokeLinecap="round"
                                                    className="transition-all duration-1000 ease-out"
                                                />
                                            </svg>
                                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                                <span className="text-3xl font-black text-slate-800">{analysis.job_readiness_score || 0}</span>
                                                <span className="text-[10px] text-slate-500 font-bold">/100</span>
                                            </div>
                                        </div>
                                        {analysis.estimated_total_time && (
                                            <div className="mt-6 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-xl text-sm font-bold flex items-center gap-2 border border-indigo-100 w-full justify-center">
                                                <span className="material-symbols-outlined text-lg">timelapse</span>
                                                Est. Time: {analysis.estimated_total_time}
                                            </div>
                                        )}
                                        {analysis.next_milestone_recommendation && (
                                            <p className="mt-4 text-xs text-slate-500 text-center leading-relaxed">
                                                <span className="font-bold text-slate-700">Weekly Tip: </span>
                                                {analysis.next_milestone_recommendation}
                                            </p>
                                        )}
                                    </div>

                                    {(analysis.jd_skills?.length > 0 || analysis.skills_gap?.length > 0) && (
                                        <div className="bg-white rounded-3xl p-6 border border-slate-200/60 shadow-sm">
                                            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                                                <span className="material-symbols-outlined text-rose-500 text-sm">troubleshoot</span>
                                                Skills Gap Analysis
                                            </h3>
                                            
                                            {analysis.jd_skills?.length > 0 && (
                                                <div className="mb-4">
                                                    <p className="text-xs font-bold text-slate-500 uppercase mb-2">Common in JD</p>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {analysis.jd_skills.map((skill, i) => (
                                                            <span key={i} className="px-2 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-md border border-slate-200">{skill}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {analysis.skills_gap?.length > 0 && (
                                                <div>
                                                    <p className="text-xs font-bold text-slate-500 uppercase mb-2">Missing Skills</p>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {analysis.skills_gap.map((skill, i) => (
                                                            <span key={i} className="px-2 py-1 bg-rose-50 text-rose-600 text-[10px] font-bold rounded-md border border-rose-200">{skill}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* RADAR CHART */}
                            {radarData.length > 0 && (
                                <div className="bg-white rounded-3xl p-6 border border-slate-200/60 shadow-sm">
                                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-teal-600 text-sm">radar</span>
                                        {t('learning.aiAnalysis')}
                                    </h3>
                                    <div className="h-[200px] w-full">
                                        <ResponsiveContainer width="100%" height={200} minWidth={0}>
                                            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                                                <PolarGrid stroke="#e2e8f0" />
                                                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }} />
                                                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                                <Radar name="Tiến độ" dataKey="A" stroke="#0d9488" fill="#14b8a6" fillOpacity={0.5} />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            )}

                            {/* PROJECT GENERATOR */}
                            <div className="bg-gradient-to-br from-indigo-900 to-indigo-800 rounded-3xl p-6 text-white shadow-xl shadow-indigo-900/10 relative overflow-hidden">
                                <div className="relative z-10">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="material-symbols-outlined text-indigo-300">engineering</span>
                                        <h3 className="font-bold text-lg">{t('learning.project.title')}</h3>
                                    </div>
                                    <p className="text-xs text-indigo-200 mb-4 leading-relaxed">
                                        Learning is not just about points, but real-world products. AI designs personalized projects for your Portfolio.
                                    </p>
                                    <button 
                                        onClick={() => setProjectModalOpen(true)}
                                        className="w-full py-3 bg-white text-indigo-900 rounded-xl text-sm font-bold hover:bg-indigo-50 transition-colors shadow-lg shadow-black/10 flex items-center justify-center gap-2"
                                    >
                                        <span className="material-symbols-outlined text-sm">magic_button</span>
                                        {t('learning.project.generate')}
                                    </button>
                                </div>
                                <span className="material-symbols-outlined absolute -right-8 -bottom-8 text-9xl text-white/5 rotate-12 pointer-events-none">code_blocks</span>
                            </div>

                        </div>
                    </div>
                    ) : (
                        <div className="space-y-8">
                            {/* INTERVIEW UI */}
                            {interviewData ? (
                                <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                                    <div className="xl:col-span-2 space-y-6">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-2">
                                            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                                <span className="material-symbols-outlined text-indigo-600">forum</span>
                                                {t('learning.interview.title')}
                                            </h2>
                                            <div className="flex flex-wrap gap-2 justify-end">
                                                <select 
                                                    value={interviewFilterCat}
                                                    onChange={(e) => setInterviewFilterCat(e.target.value)}
                                                    className="bg-white border border-slate-200 text-sm font-medium text-slate-600 px-3 py-1.5 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20"
                                                >
                                                    <option value="All">{t('findJobs.allCategories')}</option>
                                                    {[...new Set((interviewData.question_bank || []).map(q => q.category))].map((c, i) => (
                                                        <option key={i} value={c}>{c}</option>
                                                    ))}
                                                </select>
                                                <select 
                                                    value={interviewFilterDiff}
                                                    onChange={(e) => setInterviewFilterDiff(e.target.value)}
                                                    className="bg-white border border-slate-200 text-sm font-medium text-slate-600 px-3 py-1.5 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 print:hidden"
                                                >
                                                    <option value="All">{t('findJobs.allLevels')}</option>
                                                    <option value="Easy">Easy</option>
                                                    <option value="Medium">Medium</option>
                                                    <option value="Hard">Hard</option>
                                                </select>
                                                <select 
                                                    value={interviewFilterCompany}
                                                    onChange={(e) => setInterviewFilterCompany(e.target.value)}
                                                    className="bg-white border border-slate-200 text-sm font-medium text-slate-600 px-3 py-1.5 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 print:hidden"
                                                >
                                                    <option value="All">{t('learning.interview.allEnvironments')}</option>
                                                    <option value="FAANG">{t('learning.interview.faang')}</option>
                                                    <option value="Startup">{t('learning.interview.startup')}</option>
                                                    <option value="Product">{t('learning.interview.product')}</option>
                                                    <option value="Outsource">{t('learning.interview.outsource')}</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="space-y-4 printable-area interview-list-container">
                                            {(interviewData.question_bank || []).filter(q => (interviewFilterCat === 'All' || q.category === interviewFilterCat) && (interviewFilterDiff === 'All' || q.difficulty === interviewFilterDiff) && (interviewFilterCompany === 'All' || !q.company_type || q.company_type === interviewFilterCompany)).map((q, qIdx) => (
                                                <div key={qIdx} className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
                                                    <div 
                                                        onClick={() => setExpandedQuestions(prev => ({...prev, [qIdx]: !prev[qIdx]}))}
                                                        className="p-5 flex items-start gap-4 cursor-pointer hover:bg-slate-50 transition-colors"
                                                    >
                                                        <div className="mt-1">
                                                            <span className={`material-symbols-outlined ${q.type === 'Behavioral' ? 'text-amber-500' : 'text-indigo-500'}`}>
                                                                {q.type === 'Behavioral' ? 'psychology' : 'code'}
                                                            </span>
                                                        </div>
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">{q.category}</span>
                                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${q.difficulty === 'Easy' ? 'bg-green-50 text-green-600' : q.difficulty === 'Hard' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}>{t(`learning.${q.difficulty.toLowerCase()}`)}</span>
                                                                <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md">{q.type}</span>
                                                                {q.company_type && <span className="text-[10px] font-bold bg-purple-50 text-purple-600 px-2 py-0.5 rounded-md border border-purple-200">{q.company_type}</span>}
                                                            </div>
                                                            <h3 className="font-bold text-slate-800 text-base leading-relaxed">{q.question}</h3>
                                                        </div>
                                                        <div className="flex flex-col items-center gap-2 print:hidden">
                                                            <div className="flex gap-1">
                                                                <button 
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handlePracticeClick(q);
                                                                    }} 
                                                                    className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-bold hover:bg-indigo-100 transition-colors border border-indigo-100"
                                                                >
                                                                    {t('learning.practice').toUpperCase()}
                                                                </button>
                                                                {q.id && (
                                                                    <button onClick={(e) => handleSaveQuestion(e, q.id)} className="p-1 hover:bg-slate-200 rounded-full text-slate-400 transition-colors" title={t('learning.saveQuestion')}>
                                                                        <span className={`material-symbols-outlined ${savedQuestionIds.includes(q.id) ? 'fill-current text-indigo-500' : ''}`} style={savedQuestionIds.includes(q.id) ? {fontVariationSettings: "'FILL' 1"} : {}}>bookmark</span>
                                                                    </button>
                                                                )}
                                                            </div>
                                                            <span className={`material-symbols-outlined text-slate-400 transition-transform ${expandedQuestions[qIdx] ? 'rotate-180' : ''}`}>expand_more</span>
                                                        </div>
                                                    </div>
                                                    {(expandedQuestions[qIdx] || window.matchMedia("print").matches) && (
                                                        <div className="p-5 pt-0 border-t border-slate-100 mt-2 bg-slate-50/50">
                                                            <div className="pt-4">
                                                                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                                                                    <span className="material-symbols-outlined text-sm">lightbulb</span>
                                                                    Key Concepts / STAR Method
                                                                </h4>
                                                                <p className="text-sm text-slate-700 leading-relaxed bg-white p-4 rounded-xl border border-slate-200">{q.key_concepts_or_star}</p>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                        
                                        {/* LỊCH SỬ LUYỆN TẬP */}
                                        {practiceHistory?.length > 0 && (
                                            <div className="mt-12">
                                                <div className="flex items-center justify-between mb-6">
                                                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                                        <span className="material-symbols-outlined text-indigo-600">history</span>
                                                        Practice History
                                                    </h2>
                                                    <span className="text-xs text-slate-400 font-medium">Showing last 20 attempts</span>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {practiceHistory.map((h) => (
                                                        <div key={h.id} className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm hover:border-indigo-200 transition-all group">
                                                            <div className="flex items-center justify-between mb-3">
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase">{new Date(h.created_at).toLocaleDateString('vi-VN')}</span>
                                                                <div className={`px-2 py-1 rounded-lg text-xs font-black ${h.score >= 80 ? 'bg-green-50 text-green-600' : h.score >= 60 ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'}`}>
                                                                    {h.score}/100
                                                                </div>
                                                            </div>
                                                            <h4 className="font-bold text-slate-800 text-sm line-clamp-2 mb-4 h-10">{h.question_text}</h4>
                                                            <button 
                                                                onClick={() => {
                                                                    setSelectedQuestion({ question: h.question_text, type: h.question_type });
                                                                    setReviewResult(h.ai_feedback);
                                                                    setPracticeModalOpen(true);
                                                                }}
                                                                className="w-full py-2 text-xs font-bold text-indigo-600 bg-indigo-50 rounded-xl hover:bg-indigo-100 transition-colors"
                                                            >
                                                                View AI Feedback
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-6">
                                        <div className="bg-gradient-to-br from-indigo-900 to-indigo-800 rounded-3xl p-6 text-white shadow-xl flex flex-col items-center text-center relative overflow-hidden">
                                            <div className="relative z-10 w-full">
                                                <h3 className="font-bold mb-6 flex items-center justify-center gap-2">
                                                    <span className="material-symbols-outlined text-indigo-300">target</span>
                                                    Interview Readiness
                                                </h3>
                                                <div className="relative w-32 h-32 mx-auto flex items-center justify-center mb-6">
                                                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                                                        <circle cx="50" cy="50" r="40" fill="transparent" stroke="rgba(255,255,255,0.1)" strokeWidth="12" />
                                                        <circle 
                                                            cx="50" cy="50" r="40" fill="transparent" 
                                                            stroke={interviewData.interview_readiness_score >= 80 ? '#34d399' : interviewData.interview_readiness_score >= 60 ? '#fbbf24' : '#f87171'} 
                                                            strokeWidth="12" 
                                                            strokeDasharray="251.2" 
                                                            strokeDashoffset={251.2 - (251.2 * (interviewData.interview_readiness_score || 0)) / 100}
                                                            strokeLinecap="round"
                                                            className="transition-all duration-1000 ease-out"
                                                        />
                                                    </svg>
                                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                                        <span className="text-4xl font-black">{interviewData.interview_readiness_score || 0}</span>
                                                    </div>
                                                </div>
                                                
                                                <button 
                                                    onClick={() => handleGenerateInterview(true)}
                                                    disabled={generatingInterview}
                                                    className="w-full py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-bold transition-colors border border-white/20 flex items-center justify-center gap-2 mb-3"
                                                >
                                                    {generatingInterview ? <span className="material-symbols-outlined animate-spin">sync</span> : <span className="material-symbols-outlined">refresh</span>}
                                                    {generatingInterview ? t('common.loading') : 'Generate New Question Set'}
                                                </button>
                                                <button 
                                                    onClick={handlePrintPDF}
                                                    className="w-full py-2.5 bg-indigo-900/40 hover:bg-indigo-900/60 text-indigo-100 rounded-xl text-sm font-bold transition-colors border border-indigo-500/30 flex items-center justify-center gap-2"
                                                >
                                                    <span className="material-symbols-outlined text-sm">print</span>
                                                    Export PDF
                                                </button>
                                            </div>
                                            <span className="material-symbols-outlined absolute -right-8 -bottom-8 text-9xl text-white/5 rotate-12 pointer-events-none">model_training</span>
                                        </div>

                                        <div className="bg-white rounded-3xl p-6 border border-slate-200/60 shadow-sm">
                                            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                                                <span className="material-symbols-outlined text-amber-500 text-sm">tips_and_updates</span>
                                                Practice Tips
                                            </h3>
                                            <p className="text-sm text-slate-600 leading-relaxed">
                                                {interviewData.practice_suggestions}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white rounded-[2rem] p-12 text-center border border-dashed border-slate-300 max-w-2xl mx-auto">
                                    <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <span className="material-symbols-outlined text-4xl text-indigo-500">record_voice_over</span>
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-800 mb-2">No Interview Kit Found</h3>
                                    <p className="text-slate-500 mb-8">AI Technical Recruiter will create a real-world question set based on your career goals.</p>
                                    <button 
                                        onClick={() => handleGenerateInterview(true)}
                                        disabled={generatingInterview || !careerGoal}
                                        className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-900/20 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none inline-flex items-center gap-2"
                                    >
                                        {generatingInterview ? <span className="material-symbols-outlined animate-spin">sync</span> : <span className="material-symbols-outlined">magic_button</span>}
                                        {generatingInterview ? 'AI is drafting documents...' : 'Generate Interview Kit'}
                                    </button>
                                    {!careerGoal && <p className="text-xs text-rose-500 mt-4">Please return to the Learning Roadmap tab to define your career goal first.</p>}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </main>

            {/* QUIZ MODAL */}
            {quizModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur z-20 shadow-sm">
                            <div>
                                <h3 className="font-bold text-lg text-slate-800">{t('learning.quiz.title')}</h3>
                                <p className="text-xs text-slate-500">Answer 80% correctly to verify competency and earn 100 XP.</p>
                            </div>
                            <button onClick={() => setQuizModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        
                        <div className="p-6 flex-1 bg-slate-50/50">
                            {quizLoading ? (
                                <div className="flex flex-col items-center justify-center py-20">
                                    <span className="material-symbols-outlined text-5xl text-teal-500 animate-spin mb-4">settings</span>
                                    <p className="text-slate-600 font-medium animate-pulse">{t('learning.quiz.loading')}</p>
                                </div>
                            ) : quizResult ? (
                                <div className="py-8" id="quiz-result-view">
                                    <div className={`max-w-4xl mx-auto p-8 rounded-[2rem] border shadow-2xl mb-8 ${quizResult.success ? 'bg-gradient-to-b from-teal-50 to-white border-teal-200' : 'bg-gradient-to-b from-rose-50 to-white border-rose-200'}`}>
                                        <div className="text-center">
                                            <span className={`material-symbols-outlined text-7xl mb-4 ${quizResult.success ? 'text-teal-500' : 'text-rose-500'}`}>
                                                {quizResult.success ? 'verified' : 'cancel'}
                                            </span>
                                            <h3 className={`text-5xl font-black mb-2 ${quizResult.success ? 'text-teal-700' : 'text-rose-700'}`}>
                                                {quizResult.score} / {quizResult.total}
                                            </h3>
                                            <p className={`text-lg font-bold mb-6 ${quizResult.success ? 'text-teal-600' : 'text-rose-600'}`}>
                                                {quizResult.success ? 'Tuyệt vời! Bạn đã vượt qua bài đánh giá (+100 XP).' : quizResult.message}
                                            </p>
                                            {!quizResult.success && (
                                                <button 
                                                    onClick={() => {
                                                        setQuizResult(null);
                                                        setQuizAnswers({});
                                                    }}
                                                    className="px-8 py-3 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 transition-all shadow-lg shadow-rose-900/20"
                                                >
                                                    Thử lại ngay
                                                </button>
                                            )}
                                        </div>

                                        {/* Review Section */}
                                        <div className="mt-12 space-y-6">
                                            <h4 className="text-xl font-black text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-4">
                                                <span className="material-symbols-outlined">menu_book</span>
                                                Chi tiết và Giải thích
                                            </h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {currentQuiz.map((q, idx) => {
                                                    const isCorrect = quizAnswers[idx] === q.correct_answer_index;
                                                    return (
                                                        <div key={idx} className={`p-5 rounded-2xl border transition-all ${isCorrect ? 'bg-emerald-50/30 border-emerald-100' : 'bg-rose-50/30 border-rose-100'}`}>
                                                            <div className="flex items-start gap-3 mb-3">
                                                                <span className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-[10px] font-black ${isCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
                                                                    {isCorrect ? '✓' : '✗'}
                                                                </span>
                                                                <p className="text-sm font-bold text-slate-800 leading-relaxed">{q.question}</p>
                                                            </div>
                                                            <div className="ml-9 space-y-2">
                                                                <p className="text-xs">
                                                                    <span className="font-bold text-slate-500">Đáp án của bạn: </span>
                                                                    <span className={isCorrect ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                                                                        {q.options[quizAnswers[idx]] || 'Chưa chọn'}
                                                                    </span>
                                                                </p>
                                                                {!isCorrect && (
                                                                    <p className="text-xs">
                                                                        <span className="font-bold text-slate-500">Đáp án đúng: </span>
                                                                        <span className="text-emerald-600 font-bold">{q.options[q.correct_answer_index]}</span>
                                                                    </p>
                                                                )}
                                                                <div className="mt-3 p-3 bg-white/60 rounded-xl border border-slate-100 italic text-[11px] text-slate-600 leading-relaxed">
                                                                    <span className="font-bold not-italic text-slate-800 block mb-1">💡 Giải thích:</span>
                                                                    {q.explanation}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {currentQuiz.map((q, qIdx) => (
                                        <div key={qIdx} className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow">
                                            <p className="font-bold text-slate-800 mb-4 text-sm leading-relaxed"><span className="text-teal-600 mr-1">Q{qIdx + 1}.</span> {q.question}</p>
                                            <div className="space-y-2">
                                                {q.options.map((opt, oIdx) => (
                                                    <label key={oIdx} className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${quizAnswers[qIdx] === oIdx ? 'bg-teal-50 border-teal-500 shadow-sm ring-1 ring-teal-500' : 'bg-slate-50 border-slate-200 hover:border-teal-300 hover:bg-white'}`}>
                                                        <input 
                                                            type="radio" 
                                                            name={`q_${qIdx}`} 
                                                            className="text-teal-600 focus:ring-teal-500 w-4 h-4 mt-0.5"
                                                            checked={quizAnswers[qIdx] === oIdx}
                                                            onChange={() => setQuizAnswers({...quizAnswers, [qIdx]: oIdx})}
                                                        />
                                                        <span className="text-sm font-medium text-slate-700 leading-snug">{opt}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                    <div className="md:col-span-2 pt-4">
                                        <button 
                                            onClick={handleSubmitQuiz}
                                            disabled={Object.keys(quizAnswers).length < currentQuiz.length}
                                            className="w-full max-w-md mx-auto block py-4 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700 transition-colors disabled:bg-slate-300 disabled:shadow-none shadow-lg shadow-teal-900/20 text-lg"
                                        >
                                            Submit Assessment
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* PROJECT GENERATOR MODAL */}
            {projectModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
                        <div className="p-6 bg-indigo-900 text-white flex items-center justify-between shrink-0 shadow-md z-10">
                            <div>
                                <h3 className="font-bold text-xl">{t('learning.project.title')}</h3>
                                <p className="text-xs text-indigo-200 mt-1 opacity-90">Get a high-quality project to impress clients.</p>
                            </div>
                            <button onClick={() => setProjectModalOpen(false)} className="p-2 text-indigo-200 hover:bg-white/10 rounded-full transition-colors">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        
                        <div className="p-8 overflow-y-auto bg-slate-50 flex-1">
                            {!generatedProject ? (
                                <div className="max-w-xl mx-auto space-y-6 py-8">
                                    <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm text-center">
                                        <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <span className="material-symbols-outlined text-3xl text-indigo-500">draw</span>
                                        </div>
                                        <label className="block text-lg font-bold text-slate-800 mb-2">{t('learning.project.topic')}</label>
                                        <p className="text-sm text-slate-500 mb-6">AI will design an app around your passion, combining {careerGoal} skills.</p>
                                        <input 
                                            type="text" 
                                            value={projectTopic}
                                            onChange={(e) => setProjectTopic(e.target.value)}
                                            placeholder={t('learning.project.topicPlaceholder')}
                                            className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-5 py-4 text-base focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all mb-4 text-center"
                                        />
                                        <button 
                                            onClick={handleGenerateProject}
                                            disabled={projectLoading || !projectTopic}
                                            className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2 disabled:bg-slate-300 disabled:shadow-none text-lg"
                                        >
                                            {projectLoading ? <span className="material-symbols-outlined animate-spin">sync</span> : <span className="material-symbols-outlined">auto_awesome</span>}
                                            {projectLoading ? 'Designing architecture...' : t('learning.project.generate')}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-md">
                                        <div className="flex justify-between items-start mb-6">
                                            <h2 className="text-3xl font-black text-slate-900">{generatedProject.project_title}</h2>
                                            <div className="inline-flex px-3 py-1 bg-green-50 text-green-600 text-[10px] font-bold uppercase tracking-wider rounded-lg border border-green-200 shadow-sm">
                                                Portfolio Ready
                                            </div>
                                        </div>
                                        
                                        <p className="text-slate-600 mb-8 leading-relaxed text-base bg-slate-50 p-4 rounded-xl border border-slate-100">{generatedProject.description}</p>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-indigo-200 transition-colors">
                                                <h4 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-indigo-500 bg-indigo-50 p-1.5 rounded-lg">code</span>
                                                    Tech Stack
                                                </h4>
                                                <div className="flex flex-wrap gap-2">
                                                    {generatedProject.tech_stack.map((t, i) => (
                                                        <span key={i} className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg border border-slate-200">{t}</span>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-5 rounded-2xl border border-amber-100 shadow-sm">
                                                <h4 className="font-bold text-amber-900 text-sm mb-3 flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-amber-600 bg-white p-1.5 rounded-lg shadow-sm">emoji_events</span>
                                                    Key Outcomes
                                                </h4>
                                                <p className="text-sm text-amber-800 leading-relaxed font-medium">{generatedProject.learning_outcomes}</p>
                                            </div>
                                        </div>

                                        <div className="mb-8">
                                            <h4 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
                                                <span className="material-symbols-outlined text-teal-500 bg-teal-50 p-1.5 rounded-lg">task_alt</span>
                                                Core Features (Your Tasks)
                                            </h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                {generatedProject.core_features.map((f, i) => (
                                                    <div key={i} className="flex items-start gap-3 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                                                        <span className="material-symbols-outlined text-teal-500 text-lg">check_circle</span>
                                                        <span className="text-sm text-slate-700 font-medium">{f}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="flex justify-end gap-4 sticky bottom-0 bg-slate-50 pt-4 pb-2">
                                        <button onClick={() => setGeneratedProject(null)} className="px-6 py-3 bg-white border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-sm">Generate Another</button>
                                        <button 
                                            onClick={handleSaveProject} 
                                            disabled={savingProject}
                                            className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-900/20 flex items-center gap-2"
                                        >
                                            {savingProject ? <span className="material-symbols-outlined animate-spin">sync</span> : <span className="material-symbols-outlined">bookmark_add</span>}
                                            {t('learning.project.saving')}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* INTERVIEW PRACTICE MODAL */}
            {practiceModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                            <h3 className="font-bold text-lg text-slate-800">{t('learning.interviewPrep')}</h3>
                            <button onClick={() => setPracticeModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        
                        <div className="p-6 overflow-y-auto bg-slate-50 flex-1">
                            {selectedQuestion && (
                                <div className="space-y-6">
                                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                                        <div className="flex items-center gap-2 mb-3">
                                            <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md">{selectedQuestion.type}</span>
                                            <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">{selectedQuestion.category}</span>
                                        </div>
                                        <h4 className="font-bold text-slate-900 text-lg leading-relaxed">{selectedQuestion.question}</h4>
                                    </div>

                                    {!reviewResult ? (
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-2">Your Answer:</label>
                                                <textarea 
                                                    value={userAnswer}
                                                    onChange={(e) => setUserAnswer(e.target.value)}
                                                    placeholder="Type your answer here... (Use STAR method for behavioral questions)"
                                                    className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-4 text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all h-40 resize-none"
                                                />
                                            </div>
                                            <button 
                                                onClick={handleSubmitAnswer}
                                                disabled={reviewLoading || !userAnswer.trim()}
                                                className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2 disabled:bg-slate-300"
                                            >
                                                {reviewLoading ? <span className="material-symbols-outlined animate-spin">sync</span> : <span className="material-symbols-outlined">analytics</span>}
                                                {reviewLoading ? 'AI is analyzing your answer...' : 'Submit Answer'}
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <div className="md:col-span-1 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center">
                                                    <span className="text-xs font-bold text-slate-400 uppercase mb-2">Assessment Score</span>
                                                    <div className={`text-5xl font-black ${reviewResult.score >= 80 ? 'text-green-500' : reviewResult.score >= 60 ? 'text-amber-500' : 'text-rose-500'}`}>
                                                        {reviewResult.score}
                                                    </div>
                                                    <span className="text-xs font-bold text-slate-400 mt-1">/100</span>
                                                </div>
                                                <div className="md:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                                                    <h5 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
                                                        <span className="material-symbols-outlined text-indigo-500 text-sm">reviews</span>
                                                        AI Recruiter Feedback
                                                    </h5>
                                                    <p className="text-sm text-slate-600 leading-relaxed italic">"{reviewResult.feedback}"</p>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="bg-green-50 p-5 rounded-2xl border border-green-100">
                                                    <h5 className="text-xs font-bold text-green-700 uppercase mb-3 flex items-center gap-2">
                                                        <span className="material-symbols-outlined text-sm">check_circle</span>
                                                        Strengths
                                                    </h5>
                                                    <ul className="space-y-2">
                                                        {reviewResult.strengths.map((s, i) => (
                                                            <li key={i} className="text-sm text-green-800 flex items-start gap-2">
                                                                <span className="mt-1 w-1 h-1 rounded-full bg-green-500 shrink-0" />
                                                                {s}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                                <div className="bg-rose-50 p-5 rounded-2xl border border-rose-100">
                                                    <h5 className="text-xs font-bold text-rose-700 uppercase mb-3 flex items-center gap-2">
                                                        <span className="material-symbols-outlined text-sm">warning</span>
                                                        Weaknesses
                                                    </h5>
                                                    <ul className="space-y-2">
                                                        {reviewResult.weaknesses.map((w, i) => (
                                                            <li key={i} className="text-sm text-rose-800 flex items-start gap-2">
                                                                <span className="mt-1 w-1 h-1 rounded-full bg-rose-500 shrink-0" />
                                                                {w}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            </div>

                                            <div className="bg-indigo-900 text-white p-6 rounded-2xl shadow-xl">
                                                <h5 className="text-sm font-bold text-indigo-300 mb-4 flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-sm">auto_awesome</span>
                                                    AI Recommended Answer
                                                </h5>
                                                <div className="text-sm leading-relaxed whitespace-pre-wrap opacity-95">
                                                    {reviewResult.better_version}
                                                </div>
                                            </div>

                                            <button 
                                                onClick={() => setReviewResult(null)}
                                                className="w-full py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors"
                                            >
                                                Try Again
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Learning;
