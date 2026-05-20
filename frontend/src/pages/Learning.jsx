import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import FreelancerSidebar from '../components/FreelancerSidebar';
import LearningHero from '../components/LearningHero';
import LearningRoadmapTab from '../components/LearningRoadmapTab';
import LearningSidebar from '../components/LearningSidebar';
import LearningInterviewTab from '../components/LearningInterviewTab';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { useTranslation } from 'react-i18next';
import { useLearningProfile, useUpdateProfile } from '../hooks/learning/useLearningProfile';
import { useLearningRoadmap } from '../hooks/learning/useLearningRoadmap';
import { usePracticeHistory, useGenerateInterview, useSaveInterviewQuestion, useReviewInterviewAnswer } from '../hooks/learning/useInterviewPractice';
import { useProjectGenerator } from '../hooks/learning/useProjectGenerator';
import { useQuiz } from '../hooks/learning/useQuiz';

function Learning() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const userId = sessionStorage.getItem('user_id');
    
    // HOOKS
    const { data: profiles, isLoading: profileLoading } = useLearningProfile({ enabled: !!userId });
    const updateProfileMutation = useUpdateProfile();
    const generateRoadmapMutation = useLearningRoadmap();
    const generateInterviewMutation = useGenerateInterview();
    const saveQuestionMutation = useSaveInterviewQuestion();
    const reviewAnswerMutation = useReviewInterviewAnswer();
    const generateQuizMutation = useQuiz();
    const generateProjectMutation = useProjectGenerator();
    const { data: practiceHistoryData = [] } = usePracticeHistory({ enabled: !!userId });

    const myProfile = profiles ? (Array.isArray(profiles.results) ? profiles.results.find(p => String(p.user) === String(userId)) : (Array.isArray(profiles) ? profiles.find(p => String(p.user) === String(userId)) : profiles)) : null;

    const profile = myProfile;
    const loading = profileLoading;
    const xp = myProfile?.xp || 0;
    const level = myProfile?.level || 1;
    const analysis = myProfile?.learning_roadmap || null;
    const completedTasks = useMemo(() => myProfile?.completed_tasks || {}, [myProfile?.completed_tasks]);
    const savedProjects = myProfile?.saved_projects || [];
    const interviewData = myProfile?.interview_prep_data || null;

    const [localCareerGoal, setLocalCareerGoal] = useState("");
    useEffect(() => {
        if (myProfile?.career_goal) setLocalCareerGoal(myProfile.career_goal);
    }, [myProfile?.career_goal]);
    const careerGoal = localCareerGoal;
    const setCareerGoal = setLocalCareerGoal;

    const [error, setError] = useState(null);
    const [quizModalOpen, setQuizModalOpen] = useState(false);
    const [currentQuiz, setCurrentQuiz] = useState([]);
    const [activeTaskKey, setActiveTaskKey] = useState(null);
    const [quizAnswers, setQuizAnswers] = useState({});
    const [quizResult, setQuizResult] = useState(null);
    const [projectModalOpen, setProjectModalOpen] = useState(false);
    const [projectTopic, setProjectTopic] = useState("");
    const [generatedProject, setGeneratedProject] = useState(null);
    const [savingProject, setSavingProject] = useState(false);
    const [expandedMilestones, setExpandedMilestones] = useState({0: true});
    const [radarData, setRadarData] = useState([]);
    const [activeTab, setActiveTab] = useState("roadmap");
    const [interviewFilterCat, setInterviewFilterCat] = useState("All");
    const [interviewFilterDiff, setInterviewFilterDiff] = useState("All");
    const [interviewFilterCompany, setInterviewFilterCompany] = useState("All");
    const [expandedQuestions, setExpandedQuestions] = useState({});
    const [savedQuestionIds, setSavedQuestionIds] = useState([]);
    const [practiceHistory, setPracticeHistory] = useState([]);
    const [practiceModalOpen, setPracticeModalOpen] = useState(false);
    const [selectedQuestion, setSelectedQuestion] = useState(null);
    const [userAnswer, setUserAnswer] = useState("");
    const [reviewResult, setReviewResult] = useState(null);

    useEffect(() => {
        if (practiceHistoryData) {
            setPracticeHistory(practiceHistoryData);
        }
    }, [practiceHistoryData]);

    const getMilestoneIcon = (badgeStr) => {
        if (!badgeStr) return 'flag';
        const lower = badgeStr.toLowerCase();
        if (lower.includes('junior') || lower.includes('beginner') || lower.includes('1')) return 'school';
        if (lower.includes('mid') || lower.includes('intermediate') || lower.includes('2')) return 'military_tech';
        if (lower.includes('senior') || lower.includes('advanced') || lower.includes('3')) return 'workspace_premium';
        if (lower.includes('expert') || lower.includes('master')) return 'diamond';
        if (!badgeStr.includes('_level') && badgeStr.length < 20 && /^[a-z_]+$/.test(badgeStr)) return badgeStr;
        return 'flag';
    };

    const generateMockRadarData = (roadmapData, completed) => {
        if (!roadmapData || !roadmapData.roadmap) return;
        const skills = {};
        roadmapData.roadmap.forEach((m, mIdx) => {
            const skillName = m.milestone.split(':')[0].substring(0, 15);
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
        
        while(data.length < 3) {
            data.push({ subject: 'Soft Skills', A: 20, fullMark: 100 });
        }
        setRadarData(data.slice(0, 6));
    };

    useEffect(() => {
        if (analysis) {
            generateMockRadarData(analysis, completedTasks);
        }
    }, [analysis, completedTasks]);

    useEffect(() => {
        if (quizResult) {
            setTimeout(() => {
                const element = document.getElementById('quiz-result-view');
                if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
        }
    }, [quizResult]);

    const handleLogout = (e) => {
        if (e) e.preventDefault();
        if (window.confirm(t('common.logoutConfirm'))) {
            sessionStorage.clear();
            navigate('/');
        }
    };

    const handleClearGoals = () => {
        if (!profile) return;
        updateProfileData({ learning_roadmap: null, interview_prep_data: null });
        setCareerGoal("");
    };

    const updateProfileData = (updateData) => {
        if (!profile) return;
        updateProfileMutation.mutate({ id: profile.id, updateData });
    };

    const handleGenerateRoadmap = () => {
        if (!profile?.cv_url) {
            setError(t('profile.noCV'));
            return;
        }
        setError(null);
        generateRoadmapMutation.mutate(careerGoal, {
            onSuccess: () => {
                setExpandedMilestones({0: true});
                updateProfileData({ completed_tasks: {} });
            },
            onError: (err) => {
                setError(err.response?.data?.error || t('learning.analyzing'));
            }
        });
    };

    const handleGenerateInterview = (forceAi = false) => {
        setError("");
        const payload = { company_type: interviewFilterCompany };
        if (forceAi) payload.force_ai = true;
        
        generateInterviewMutation.mutate(payload, {
            onSuccess: () => {
                setExpandedQuestions({});
            },
            onError: (err) => {
                setError(err.response?.data?.error || t('learning.interview.generating'));
            }
        });
    };

    const handleSaveQuestion = (e, qId) => {
        e.stopPropagation();
        if (!qId) return;
        saveQuestionMutation.mutate(qId, {
            onSuccess: (res) => {
                if (res.data.status === 'saved') {
                    setSavedQuestionIds(prev => [...prev, qId]);
                } else {
                    setSavedQuestionIds(prev => prev.filter(id => id !== qId));
                }
            },
            onError: (err) => {
                alert(err.response?.data?.error || t('common.loading'));
            }
        });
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

    const handleSubmitAnswer = () => {
        if (!userAnswer.trim()) return;
        setReviewResult(null);
        reviewAnswerMutation.mutate(
            { 
                question_text: selectedQuestion.question,
                question_type: selectedQuestion.type,
                user_answer: userAnswer 
            },
            {
                onSuccess: (resData) => {
                    setReviewResult(resData.review || resData);
                },
                onError: (err) => {
                    console.error("Lỗi chấm điểm:", err);
                    alert(err.response?.data?.error || "Có lỗi xảy ra khi chấm điểm.");
                }
            }
        );
    };

    // HÀM IN PDF
    const handlePrintPDF = () => {
        window.print();
    };

    // HÀM CLICK VÀO TASK (LÀM QUIZ)
    const handleTaskClick = (mIdx, tIdx, taskTitle) => {
        const key = `${mIdx}-${tIdx}`;
        if (completedTasks[key]) return; // Đã xong rồi thì bỏ qua

        setActiveTaskKey(key);
        setQuizModalOpen(true);
        setCurrentQuiz([]);
        setQuizAnswers({});
        setQuizResult(null);

        generateQuizMutation.mutate({ task_title: taskTitle, career_goal: careerGoal }, {
            onSuccess: (resData) => {
                setCurrentQuiz(resData.quiz || []);
            },
            onError: (err) => {
                console.error("Lỗi sinh quiz", err);
                setQuizResult({ success: false, message: t('learning.quiz.failed') });
            }
        });
    };

    // CHẤM ĐIỂM QUIZ (Cần 80% đúng, tức 8/10)
    const handleSubmitQuiz = () => {
        let score = 0;
        currentQuiz.forEach((q, idx) => {
            if (quizAnswers[idx] === q.correct_option) score++;
        });

        const passingScore = Math.ceil(currentQuiz.length * 0.8);
        const isPassed = score >= passingScore;

        if (isPassed) {
            setQuizResult({ success: true, score: score, total: currentQuiz.length });
            
            const newTasks = { ...completedTasks, [activeTaskKey]: true };
            const newXp = xp + 100;
            const newLevel = Math.floor(newXp / 500) + 1;

            updateProfileData({ completed_tasks: newTasks, xp: newXp, level: newLevel });
            // Note: radar chart will automatically update due to useEffect
        } else {
            setQuizResult({ success: false, score: score, total: currentQuiz.length, message: t('learning.quiz.passingScore', { count: passingScore }) + " " + t('learning.quiz.tryAgain') });
        }
    };

    // HÀM SINH DỰ ÁN MINI
    const handleGenerateProject = () => {
        if (!projectTopic) return;
        setGeneratedProject(null);
        
        generateProjectMutation.mutate({
            focus_area: projectTopic,
            current_level: profile?.experience_level || "Junior"
        }, {
            onSuccess: (resData) => {
                setGeneratedProject(resData.project || resData);
            },
            onError: (error) => {
                console.error("Lỗi sinh dự án", error);
                alert(t('learning.quiz.failed'));
            }
        });
    };

    // LƯU DỰ ÁN VÀO PORTFOLIO
    const handleSaveProject = () => {
        if (!generatedProject) return;
        setSavingProject(true);
        const newSaved = [...savedProjects, generatedProject];
        updateProfileData({ saved_projects: newSaved });
        setTimeout(() => {
            setSavingProject(false);
            setProjectModalOpen(false);
            alert(t('learning.project.saved'));
        }, 800);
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
                    <div className="h-8 w-px bg-outline-variant/30 mx-2"></div>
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
                    
                    <LearningHero 
                        careerGoal={careerGoal}
                        setCareerGoal={setCareerGoal}
                        handleGenerateRoadmap={handleGenerateRoadmap}
                        analyzing={generateRoadmapMutation.isPending}
                        analysis={analysis}
                        profile={profile}
                        progress={progress}
                        completedTasks={completedTasks}
                        handleClearGoals={handleClearGoals}
                    />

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
                        <LearningRoadmapTab 
                            analysis={analysis}
                            expandedMilestones={expandedMilestones}
                            setExpandedMilestones={setExpandedMilestones}
                            getMilestoneIcon={getMilestoneIcon}
                            completedTasks={completedTasks}
                            handleTaskClick={handleTaskClick}
                        />
                        <LearningSidebar 
                            analysis={analysis}
                            radarData={radarData}
                            setProjectModalOpen={setProjectModalOpen}
                        />
                    </div>
                    ) : (
                        <LearningInterviewTab 
                            interviewData={interviewData}
                            interviewFilterCat={interviewFilterCat}
                            setInterviewFilterCat={setInterviewFilterCat}
                            interviewFilterDiff={interviewFilterDiff}
                            setInterviewFilterDiff={setInterviewFilterDiff}
                            interviewFilterCompany={interviewFilterCompany}
                            setInterviewFilterCompany={setInterviewFilterCompany}
                            expandedQuestions={expandedQuestions}
                            setExpandedQuestions={setExpandedQuestions}
                            handlePracticeClick={handlePracticeClick}
                            handleSaveQuestion={handleSaveQuestion}
                            savedQuestionIds={savedQuestionIds}
                            practiceHistory={practiceHistory}
                            setSelectedQuestion={setSelectedQuestion}
                            setReviewResult={setReviewResult}
                            setPracticeModalOpen={setPracticeModalOpen}
                            generatingInterview={generateInterviewMutation.isPending}
                            handleGenerateInterview={handleGenerateInterview}
                            handlePrintPDF={handlePrintPDF}
                            careerGoal={careerGoal}
                        />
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
                            {generateQuizMutation.isPending ? (
                                <div className="flex flex-col items-center justify-center py-20">
                                    <span className="material-symbols-outlined text-5xl text-teal-500 animate-spin mb-4">settings</span>
                                    <p className="text-slate-600 font-medium animate-pulse">{t('learning.quiz.loading')}</p>
                                </div>
                            ) : quizResult ? (
                                <div className="py-8" id="quiz-result-view">
                                    <div className={`max-w-4xl mx-auto p-8 rounded-[2rem] border shadow-2xl mb-8 ${quizResult.success ? 'bg-linear-to-b from-teal-50 to-white border-teal-200' : 'bg-linear-to-b from-rose-50 to-white border-rose-200'}`}>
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
                                            disabled={generateProjectMutation.isPending || !projectTopic}
                                            className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2 disabled:bg-slate-300 disabled:shadow-none text-lg"
                                        >
                                            {generateProjectMutation.isPending ? <span className="material-symbols-outlined animate-spin">sync</span> : <span className="material-symbols-outlined">auto_awesome</span>}
                                            {generateProjectMutation.isPending ? 'Designing architecture...' : t('learning.project.generate')}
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
                                            <div className="bg-linear-to-br from-amber-50 to-orange-50 p-5 rounded-2xl border border-amber-100 shadow-sm">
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
                                                disabled={reviewAnswerMutation.isPending || !userAnswer.trim()}
                                                className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2 disabled:bg-slate-300"
                                            >
                                                {reviewAnswerMutation.isPending ? <span className="material-symbols-outlined animate-spin">sync</span> : <span className="material-symbols-outlined">analytics</span>}
                                                {reviewAnswerMutation.isPending ? 'AI is analyzing your answer...' : 'Submit Answer'}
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
