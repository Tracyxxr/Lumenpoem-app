import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Send,
  RefreshCw,
  Check,
  ArrowLeft,
  Download,
  Image as ImageIcon,
  Sparkles,
  Loader2,
  Home,
  Lightbulb,
  Compass,
  BookOpen,
  BarChart3,
  User,
  Flame,
  Settings2,
  X,
  ChevronRight
} from 'lucide-react';
import { getAiGuidance, analyzePoemVisuals, generatePoemImage, VisualAnalysis } from './lib/gemini.ts';

type AppState = 'home' | 'choosing_scene' | 'choosing_imagery' | 'writing' | 'reflecting' | 'completed' | 'streak';
type Lang = 'en' | 'zh';

const TRANSLATIONS = {
  en: {
    greeting: { morning: 'good morning.', afternoon: 'good afternoon.', evening: 'good evening.' },
    home: {
      subtitle: 'Daily Poetic Check-In',
      title: 'reflect on today!',
      begin: 'Begin',
      checkinCount: '22,118 people checked-in today!',
      yourPractices: 'Your Practices',
      seeAll: 'See All',
      weeklyTheme: 'Weekly Theme',
      weeklyThemeTitle: 'on not being there yet.',
      weeklyThemeDay: 'Day 4 of 7',
      weeklyThemeDesc: "Are you someone who's always on time, always late, or does it depend?",
      reflect: 'Reflect',
      practices: ['Evening Unwind', 'Mood Check-In', 'Thought Dump'],
    },
    scene: {
      title: 'Enter the Scene',
      subtitle: 'Choose a space that resonates with your current feeling.',
    },
    imagery: {
      back: 'Back to Scenes',
      title: 'select imagery',
      subtitle: 'Choose an element that captures your inner tension.',
    },
    writing: {
      placeholder: 'Type your line...',
      aiThinking: 'AI is thinking...',
      finishPoem: 'Finish Poem',
      aiErrorTitle: 'AI Connection Issue:',
      aiErrorHint: 'Please check if GEMINI_API_KEY is set.',
    },
    reflecting: {
      title: 'Review & Reflect',
      reflectionLabel: 'Self-Reflection',
      reflectionPlaceholder: 'How did this make you feel?',
      generateCard: 'Generate Card',
      downloadCard: 'Download Card',
      continue: 'Continue',
      noIllustration: 'Could not generate illustration. Using text-only card.',
    },
    completed: {
      title: "You've completed\nyour",
      titleItalic: 'poetry check-in',
      feedbackQuestion: 'Did this check-in feel helpful today?',
      feedback: ['No', 'A little', 'Yes'],
      saveFinish: 'Save & Finish',
    },
    streak: {
      title: '1-day streak.',
      line1: 'Inner work is a journey.',
      line2: 'You just made the first step!',
      awesome: 'Awesome!',
      days: ['Thu', 'Fri', 'Sat'],
    },
    nav: ['Home', 'Ideas', 'Explore', 'History', 'Trends'],
  },
  zh: {
    greeting: { morning: '早上好', afternoon: '下午好', evening: '晚上好' },
    home: {
      subtitle: '每日诗意签到',
      title: '记录今天的感受',
      begin: '开始',
      checkinCount: '今天已有 22,118 人完成签到！',
      yourPractices: '你的练习',
      seeAll: '查看全部',
      weeklyTheme: '本周主题',
      weeklyThemeTitle: '关于尚未抵达的地方',
      weeklyThemeDay: '第 4 天，共 7 天',
      weeklyThemeDesc: '你是一个总是准时、总是迟到的人，还是视情况而定？',
      reflect: '反思',
      practices: ['夜晚放松', '情绪签到', '思绪倾泻'],
    },
    scene: {
      title: '选择场景',
      subtitle: '选择一个与你当下感受共鸣的空间',
    },
    imagery: {
      back: '返回场景',
      title: '选择意象',
      subtitle: '选择一个能捕捉你内心张力的元素',
    },
    writing: {
      placeholder: '写下你的诗句……',
      aiThinking: 'AI 正在思考……',
      finishPoem: '完成诗歌',
      aiErrorTitle: 'AI 连接问题：',
      aiErrorHint: '请检查 GEMINI_API_KEY 是否已设置。',
    },
    reflecting: {
      title: '回顾与反思',
      reflectionLabel: '自我反思',
      reflectionPlaceholder: '这让你有什么感受？',
      generateCard: '生成卡片',
      downloadCard: '下载卡片',
      continue: '继续',
      noIllustration: '无法生成插图，将使用纯文字卡片。',
    },
    completed: {
      title: '你已完成今日的',
      titleItalic: '诗意签到',
      feedbackQuestion: '今天的签到对你有帮助吗？',
      feedback: ['没有', '有一点', '有帮助'],
      saveFinish: '保存并完成',
    },
    streak: {
      title: '连续打卡 1 天',
      line1: '内心的修行是一段旅程。',
      line2: '你刚刚迈出了第一步！',
      awesome: '太棒了！',
      days: ['周四', '周五', '周六'],
    },
    nav: ['主页', '灵感', '探索', '历史', '趋势'],
  },
};

const SCENES = [
  { id: 'forest',       en: 'Forest',        zh: '森林',   icon: '🌲', enDesc: 'A deep, whispering woodland',        zhDesc: '幽深的低语森林' },
  { id: 'desert',       en: 'Desert',        zh: '沙漠',   icon: '🏜️', enDesc: 'Vast, silent golden sands',          zhDesc: '辽阔寂静的金色沙漠' },
  { id: 'seaside',      en: 'Seaside',       zh: '海边',   icon: '🌊', enDesc: 'Rhythmic waves and salt air',        zhDesc: '节奏鲜明的浪声与咸湿空气' },
  { id: 'rainy_night',  en: 'Rainy Night',   zh: '雨夜',   icon: '🌧️', enDesc: 'Cool drops on dark windows',         zhDesc: '夜窗上的细雨' },
  { id: 'misty_morning',en: 'Misty Morning', zh: '晨雾',   icon: '🌫️', enDesc: 'Soft light through white haze',      zhDesc: '白雾中的柔光' },
];

const IMAGERY = [
  { id: 'flame',   en: 'Flame',   zh: '火焰', icon: '🔥' },
  { id: 'storm',   en: 'Storm',   zh: '风暴', icon: '⚡' },
  { id: 'tide',    en: 'Tide',    zh: '潮汐', icon: '🌊' },
  { id: 'fog',     en: 'Fog',     zh: '迷雾', icon: '☁️' },
  { id: 'ash',     en: 'Ash',     zh: '余烬', icon: '💨' },
  { id: 'glimmer', en: 'Glimmer', zh: '微光', icon: '✨' },
  { id: 'stone',   en: 'Stone',   zh: '顽石', icon: '🪨' },
  { id: 'leaves',  en: 'Leaves',  zh: '落叶', icon: '🍃' },
];

export default function App() {
  const [poemLines, setPoemLines] = useState<string[]>([]);
  const [currentGuide, setCurrentGuide] = useState<string>("");
  const [appState, setAppState] = useState<AppState>('home');
  const [selectedScene, setSelectedScene] = useState<string | null>(null);
  const [selectedImagery, setSelectedImagery] = useState<string | null>(null);
  const [userReflection, setUserReflection] = useState<string>("");
  const [inputLine, setInputLine] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState<boolean>(false);
  const [includeReflection, setIncludeReflection] = useState<boolean>(true);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('home');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [genError, setGenError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>('en');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch("/api/health");
        if (!res.ok) throw new Error("Server not responding");
        setApiError(null);
      } catch (err) {
        setApiError("Cannot connect to the backend server. Please ensure the dev server is running.");
      }
    };
    checkStatus();
  }, []);

  const handleStartWriting = () => setAppState('choosing_scene');

  const handleSelectScene = (sceneId: string) => {
    setSelectedScene(sceneId);
    setAppState('choosing_imagery');
  };

  const handleSelectImagery = async (imageryId: string) => {
    setSelectedImagery(imageryId);
    setIsLoading(true);
    setAppState('writing');

    try {
      setApiError(null);
      const sceneLabel = SCENES.find(s => s.id === selectedScene)?.[lang] || "";
      const imageryLabel = IMAGERY.find(i => i.id === imageryId)?.[lang] || "";
      const firstGuide = await getAiGuidance([], false, sceneLabel, imageryLabel, lang);
      setCurrentGuide(firstGuide);
    } catch (error: any) {
      setApiError(error.message || "Failed to connect to AI server");
      setCurrentGuide(lang === 'zh' ? "深呼吸，感受此刻的宁静……" : "Breathe deeply, and feel the stillness of this moment...");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddLine = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputLine.trim() || isLoading) return;

    const newLine = inputLine.trim();
    const newLines = [...poemLines, newLine];
    setPoemLines(newLines);
    setInputLine("");
    setIsLoading(true);

    try {
      setApiError(null);
      const sceneLabel = SCENES.find(s => s.id === selectedScene)?.[lang] || "";
      const imageryLabel = IMAGERY.find(i => i.id === selectedImagery)?.[lang] || "";
      const nextGuide = await getAiGuidance(newLines, false, sceneLabel, imageryLabel, lang);
      if (nextGuide === currentGuide) {
        const retryGuide = await getAiGuidance(newLines, true, sceneLabel, imageryLabel, lang);
        setCurrentGuide(retryGuide);
      } else {
        setCurrentGuide(nextGuide);
      }
    } catch (error: any) {
      setApiError(error.message || "Failed to get next prompt from AI");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewPrompt = async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      const sceneLabel = SCENES.find(s => s.id === selectedScene)?.[lang] || "";
      const imageryLabel = IMAGERY.find(i => i.id === selectedImagery)?.[lang] || "";
      const nextGuide = await getAiGuidance(poemLines, true, sceneLabel, imageryLabel, lang);
      setCurrentGuide(nextGuide);
    } catch (error: any) {
      setApiError(error.message || "Failed to refresh prompt");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinishPoem = () => {
    if (inputLine.trim()) {
      setPoemLines(prev => [...prev, inputLine.trim()]);
      setInputLine("");
    }
    setAppState('reflecting');
  };

  const handleContinueToComplete = () => setAppState('completed');
  const handleGoToStreak = () => setAppState('streak');

  const handleBack = () => {
    if (appState === 'choosing_scene') setAppState('home');
    else if (appState === 'choosing_imagery') setAppState('choosing_scene');
    else if (appState === 'writing') setAppState('choosing_imagery');
    else if (appState === 'reflecting') setAppState('writing');
    else if (appState === 'completed') setAppState('reflecting');
    else if (appState === 'streak') setAppState('completed');
    setGeneratedImageUrl(null);
  };

  const handleReset = () => {
    setPoemLines([]);
    setCurrentGuide("");
    setAppState('home');
    setSelectedScene(null);
    setSelectedImagery(null);
    setUserReflection("");
    setGeneratedImageUrl(null);
    setFeedback(null);
  };

  const generatePoemCard = async () => {
    if (isGeneratingImage) return;
    setGenError(null);
    setIsGeneratingImage(true);

    try {
      await document.fonts.ready;

      const sceneLabel = SCENES.find(s => s.id === selectedScene)?.en || "";
      const imageryLabel = IMAGERY.find(i => i.id === selectedImagery)?.en || "";

      const visualData = await analyzePoemVisuals(poemLines, sceneLabel, imageryLabel);
      const generatedImage = await generatePoemImage(visualData.imageryPrompt);

      if (!generatedImage) setGenError(t.reflecting.noIllustration);

      const canvas = canvasRef.current;
      if (!canvas) throw new Error("Canvas not found");
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error("Context not found");

      const width = 800;
      const titleHeight = 120;
      const lineHeight = 60;
      const illustrationHeight = generatedImage ? 600 : 0;
      const illustrationGap = generatedImage ? 60 : 0;
      const poemContentHeight = Math.max(200, poemLines.length * lineHeight);

      let reflectionPartHeight = 0;
      if (includeReflection && userReflection) {
        const charsPerLine = 50;
        const refLines = Math.ceil(userReflection.length / charsPerLine);
        reflectionPartHeight = 100 + refLines * 45;
      }

      const totalHeight = titleHeight + (illustrationHeight ? illustrationHeight + illustrationGap : 0) + poemContentHeight + reflectionPartHeight + 120;
      canvas.width = width;
      canvas.height = totalHeight;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, totalHeight);

      if (generatedImage) {
        try {
          const img = new Image();
          const imageLoadPromise = new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = (e) => reject(new Error("Failed to load image: " + e));
          });
          img.src = generatedImage;
          await imageLoadPromise;

          const imgW = img.naturalWidth || 600;
          const imgH = img.naturalHeight || 800;
          const scale = Math.min(width / imgW, illustrationHeight / imgH) * 0.95;
          const drawWidth = imgW * scale;
          const drawHeight = imgH * scale;

          ctx.save();
          ctx.drawImage(img, (width - drawWidth) / 2, 150, drawWidth, drawHeight);
          ctx.restore();
        } catch (e) {
          console.error("Failed to draw illustration on canvas:", e);
        }
      }

      ctx.fillStyle = '#111';
      ctx.font = '700 56px "Crimson Pro", serif';
      ctx.fillText('LumenPoem', 80, 100);

      let currentY = 150 + (illustrationHeight ? illustrationHeight + illustrationGap : 0);
      ctx.font = '400 32px "Crimson Pro", serif';
      ctx.fillStyle = '#111';
      poemLines.forEach(line => {
        ctx.fillText(line, 100, currentY);
        currentY += lineHeight;
      });

      if (includeReflection && userReflection) {
        currentY += 60;
        ctx.fillStyle = visualData.color || '#9B4D73';
        ctx.font = '700 32px "Crimson Pro", serif';
        ctx.fillText(lang === 'zh' ? '反思' : 'Reflection', 100, currentY);
        currentY += 50;
        ctx.fillStyle = '#444';
        ctx.font = '400 28px "Crimson Pro", serif';
        const charsPerLine = 50;
        for (let i = 0; i < userReflection.length; i += charsPerLine) {
          ctx.fillText(userReflection.substring(i, i + charsPerLine), 100, currentY);
          currentY += 40;
        }
      }

      ctx.fillStyle = '#8E8E93';
      ctx.font = '700 16px "Inter", sans-serif';
      ctx.fillText('GENERATED BY LUMENPOEM', 80, totalHeight - 60);

      setGeneratedImageUrl(canvas.toDataURL('image/png'));
    } catch (error) {
      console.error("Error generating card:", error);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t.greeting.morning;
    if (hour < 18) return t.greeting.afternoon;
    return t.greeting.evening;
  };

  return (
    <div className="min-h-screen pb-24">
      {/* Top Bar */}
      <header className="px-6 pt-12 pb-6 flex items-center justify-between">
        <div className="flex items-center gap-2 bg-stoic-gray/20 px-4 py-2 rounded-full">
          <Flame size={18} className="text-orange-500 fill-orange-500" />
          <span className="font-bold text-sm">0</span>
        </div>
        <div className="flex flex-col items-center">
          <h1 className="text-xl font-bold lowercase">{getTimeGreeting()}</h1>
        </div>
        <div className="flex items-center gap-2">
          {/* Language Toggle */}
          <button
            onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}
            className="text-xs font-bold px-3 py-1.5 rounded-full border border-stoic-border hover:border-stoic-black hover:bg-stoic-bg transition-all"
          >
            {lang === 'en' ? '中文' : 'EN'}
          </button>
          <div className="w-10 h-10 bg-stoic-gray/20 rounded-full flex items-center justify-center">
            <User size={20} className="text-stoic-black" />
          </div>
        </div>
      </header>

      <main className="px-6 space-y-8">
        <AnimatePresence mode="wait">
          {appState === 'home' ? (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Date Strip */}
              <div className="flex justify-between px-2">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day, i) => {
                  const date = 29 + i;
                  const isToday = day === 'Th';
                  return (
                    <div key={day} className={`flex flex-col items-center gap-1 ${isToday ? 'bg-stoic-border px-3 py-2 -mt-2 rounded-2xl' : 'text-stoic-gray'}`}>
                      <span className="text-[10px] font-bold uppercase">{day}</span>
                      <span className="text-sm font-bold">{date < 32 ? date : date - 31}</span>
                    </div>
                  );
                })}
              </div>

              {/* Hero Card */}
              <div className="stoic-card bg-stoic-black text-white p-12 flex flex-col items-center text-center space-y-8 min-h-[450px] justify-center relative">
                {apiError && (
                  <div className="absolute top-4 left-4 right-4 bg-red-900/90 border-2 border-red-500 text-white px-6 py-4 rounded-2xl text-sm animate-in fade-in slide-in-from-top-4 z-50 shadow-2xl">
                    <p className="font-black text-lg mb-2 uppercase tracking-tighter">⚠️ Connection Error</p>
                    <p className="font-medium mb-3 opacity-90">{apiError}</p>
                  </div>
                )}
                <div className="w-32 h-32 relative">
                  <div className="absolute inset-0 bg-white/10 rounded-full blur-2xl"></div>
                  <Sparkles size={80} className="text-white relative z-10" />
                </div>
                <div className="space-y-2">
                  <p className="text-stoic-gray text-sm font-medium">{t.home.subtitle}</p>
                  <h2 className="text-4xl font-bold text-white lowercase">{t.home.title}</h2>
                </div>
                <button
                  onClick={handleStartWriting}
                  className="bg-white text-stoic-black px-12 py-4 rounded-full font-bold text-lg hover:scale-105 transition-transform"
                >
                  {t.home.begin}
                </button>
                <p className="absolute bottom-6 text-[10px] text-stoic-gray uppercase tracking-widest">
                  {t.home.checkinCount}
                </p>
              </div>

              {/* Practices Section */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold">{t.home.yourPractices}</h3>
                  <Settings2 size={18} className="text-stoic-gray" />
                </div>
                <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                  {[
                    { icon: <BookOpen />, color: 'bg-purple-100' },
                    { icon: <Compass />, color: 'bg-blue-100' },
                    { icon: <Lightbulb />, color: 'bg-yellow-100' }
                  ].map((practice, i) => (
                    <div key={i} className="stoic-card min-w-[140px] p-6 flex flex-col items-center text-center gap-4">
                      <div className={`w-16 h-16 rounded-full ${practice.color} flex items-center justify-center`}>
                        {React.cloneElement(practice.icon as React.ReactElement, { size: 28, className: 'text-stoic-black' })}
                      </div>
                      <span className="text-xs font-bold leading-tight">{t.home.practices[i]}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Weekly Theme */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold">{t.home.weeklyTheme}</h3>
                  <div className="flex items-center gap-1 text-stoic-gray text-xs font-bold">
                    {t.home.seeAll} <ChevronRight size={14} />
                  </div>
                </div>
                <div className="stoic-card p-10 flex flex-col items-center text-center space-y-6">
                  <div className="space-y-1">
                    <h4 className="text-2xl font-bold lowercase">{t.home.weeklyThemeTitle}</h4>
                    <p className="text-stoic-gray text-xs font-bold uppercase">{t.home.weeklyThemeDay}</p>
                  </div>
                  <p className="text-stoic-gray text-sm leading-relaxed max-w-[200px]">{t.home.weeklyThemeDesc}</p>
                  <button className="stoic-button-outline text-sm py-2">{t.home.reflect}</button>
                </div>
              </section>
            </motion.div>

          ) : appState === 'choosing_scene' ? (
            <motion.div
              key="choosing_scene"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="space-y-2">
                <h2 className="text-3xl font-bold lowercase">{t.scene.title}</h2>
                <p className="text-stoic-gray">{t.scene.subtitle}</p>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {SCENES.map((scene) => (
                  <button
                    key={scene.id}
                    onClick={() => handleSelectScene(scene.id)}
                    className="stoic-card p-6 flex items-center gap-6 text-left hover:border-stoic-black transition-all group"
                  >
                    <span className="text-4xl group-hover:scale-110 transition-transform">{scene.icon}</span>
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold">{scene[lang]}</h3>
                      <p className="text-sm text-stoic-gray">{lang === 'zh' ? scene.zhDesc : scene.enDesc}</p>
                    </div>
                    <ChevronRight size={20} className="ml-auto text-stoic-border group-hover:text-stoic-black" />
                  </button>
                ))}
              </div>
            </motion.div>

          ) : appState === 'choosing_imagery' ? (
            <motion.div
              key="choosing_imagery"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="space-y-2">
                <button onClick={handleBack} className="flex items-center gap-1 text-stoic-gray hover:text-stoic-black mb-4 text-sm font-medium">
                  <ChevronRight size={16} className="rotate-180" /> {t.imagery.back}
                </button>
                <h2 className="text-4xl font-bold lowercase">{t.imagery.title}</h2>
                <p className="text-stoic-gray text-lg">{t.imagery.subtitle}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {IMAGERY.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleSelectImagery(item.id)}
                    className="stoic-card p-8 flex flex-col items-center gap-4 text-center hover:border-stoic-black transition-all group"
                  >
                    <span className="text-5xl group-hover:scale-110 transition-transform">{item.icon}</span>
                    <h3 className="text-lg font-bold lowercase">{item[lang]}</h3>
                  </button>
                ))}
              </div>
            </motion.div>

          ) : appState === 'writing' ? (
            <motion.div
              key="writing"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="fixed inset-0 bg-stoic-bg z-50 flex flex-col"
            >
              <header className="p-6 flex justify-between items-center">
                <button onClick={handleBack} className="p-2 rounded-full hover:bg-stoic-border">
                  <ArrowLeft size={24} />
                </button>
                <div className="flex flex-col items-center gap-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className={`w-1.5 h-1.5 rounded-full ${i <= poemLines.length + 1 ? 'bg-stoic-black' : 'bg-stoic-border'}`} />
                    ))}
                  </div>
                </div>
                <button onClick={handleReset} className="p-2 rounded-full hover:bg-stoic-border">
                  <X size={24} />
                </button>
              </header>

              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-12">
                <div className="space-y-6 max-w-lg">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={currentGuide}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-2xl font-serif italic leading-relaxed text-stoic-black"
                    >
                      {isLoading ? "..." : currentGuide}
                    </motion.p>
                  </AnimatePresence>
                  <div className="flex justify-center">
                    <button onClick={handleNewPrompt} className="text-stoic-gray hover:text-stoic-black transition-colors">
                      <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                    </button>
                  </div>
                </div>

                {apiError && (
                  <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-2 rounded-xl text-xs max-w-md">
                    <p className="font-bold">{t.writing.aiErrorTitle}</p>
                    <p>{apiError}</p>
                    <p className="mt-2 text-[10px] opacity-70">{t.writing.aiErrorHint}</p>
                  </div>
                )}

                <form onSubmit={handleAddLine} className="w-full max-w-md relative">
                  <input
                    type="text"
                    value={inputLine}
                    onChange={(e) => setInputLine(e.target.value)}
                    placeholder={isLoading ? t.writing.aiThinking : t.writing.placeholder}
                    disabled={isLoading}
                    className={`w-full bg-transparent border-b-2 ${isLoading ? 'border-stoic-gray opacity-50' : 'border-stoic-black'} py-4 text-xl font-serif outline-none text-center transition-all`}
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !inputLine.trim()}
                    className={`absolute right-0 bottom-4 ${isLoading ? 'text-stoic-gray' : 'text-stoic-black'}`}
                  >
                    {isLoading ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
                  </button>
                </form>

                {poemLines.length > 0 && (
                  <button onClick={handleFinishPoem} className="stoic-button-pill">
                    {t.writing.finishPoem}
                  </button>
                )}
              </div>
            </motion.div>

          ) : appState === 'reflecting' ? (
            <motion.div
              key="reflecting"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <header className="px-6 pt-4 flex justify-between items-center">
                <button onClick={handleBack} className="p-2 rounded-full hover:bg-stoic-border">
                  <ArrowLeft size={24} />
                </button>
                <button onClick={handleReset} className="p-2 rounded-full hover:bg-stoic-border">
                  <X size={24} />
                </button>
              </header>

              <div className="stoic-card mx-6 p-8 space-y-6">
                <h3 className="text-2xl font-bold">{t.reflecting.title}</h3>
                <div className="space-y-4">
                  {poemLines.map((line, i) => (
                    <p key={i} className="text-lg font-serif border-l-2 border-stoic-border pl-4">{line}</p>
                  ))}
                </div>
                <div className="space-y-4">
                  <p className="text-sm text-stoic-gray font-medium uppercase">{t.reflecting.reflectionLabel}</p>
                  <textarea
                    value={userReflection}
                    onChange={(e) => setUserReflection(e.target.value)}
                    placeholder={t.reflecting.reflectionPlaceholder}
                    className="w-full h-32 bg-stoic-bg rounded-2xl p-4 outline-none focus:ring-1 ring-stoic-black"
                  />
                </div>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={generatePoemCard}
                    disabled={isGeneratingImage}
                    className="stoic-button-pill w-full flex items-center justify-center gap-2"
                  >
                    {isGeneratingImage ? <Loader2 className="animate-spin" /> : <ImageIcon size={20} />}
                    {t.reflecting.generateCard}
                  </button>

                  {genError && (
                    <div className="text-xs text-amber-600 bg-amber-50 p-3 rounded-xl border border-amber-100 text-center">
                      <p>{genError}</p>
                    </div>
                  )}

                  {generatedImageUrl && (
                    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4 py-2">
                      <img src={generatedImageUrl} className="w-full rounded-[32px] shadow-xl border border-stoic-border" referrerPolicy="no-referrer" />
                      <a href={generatedImageUrl} download="poem.png" className="flex items-center justify-center gap-2 text-stoic-black font-bold text-sm">
                        <Download size={16} /> {t.reflecting.downloadCard}
                      </a>
                    </motion.div>
                  )}

                  <button onClick={handleContinueToComplete} className="stoic-button-outline w-full flex items-center justify-center">
                    {t.reflecting.continue}
                  </button>
                </div>
              </div>
            </motion.div>

          ) : appState === 'completed' ? (
            <motion.div
              key="completed"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="fixed inset-0 bg-white z-50 flex flex-col items-center justify-center p-8 text-center space-y-12"
            >
              <div className="absolute top-12 right-8 flex gap-4">
                <button className="p-3 rounded-full border border-stoic-border hover:bg-stoic-bg transition-colors">
                  <Download size={24} className="text-stoic-black" />
                </button>
                <button className="p-3 rounded-full border border-stoic-border hover:bg-stoic-bg transition-colors">
                  <Sparkles size={24} className="text-stoic-black" />
                </button>
              </div>

              <div className="space-y-8 flex flex-col items-center">
                <div className="w-48 h-48 relative flex items-center justify-center">
                  <div className="absolute inset-0 bg-stoic-bg rounded-full blur-3xl opacity-50"></div>
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="text-6xl mb-2">🕊️</div>
                    {generatedImageUrl ? (
                      <div className="w-32 h-40 overflow-hidden rounded-2xl shadow-lg border border-stoic-border bg-white mt-2">
                        <img src={generatedImageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                    ) : (
                      <>
                        <div className="w-24 h-1 bg-stoic-black rounded-full mb-2"></div>
                        <div className="text-4xl">🪶</div>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  {lang === 'en' ? (
                    <h2 className="text-3xl font-bold leading-tight">
                      You've completed<br />your <span className="font-serif italic">poetry check-in</span>
                    </h2>
                  ) : (
                    <h2 className="text-3xl font-bold leading-tight">
                      你已完成今日的<br /><span className="font-serif italic">诗意签到</span>
                    </h2>
                  )}
                </div>
              </div>

              <div className="space-y-6 w-full max-w-xs">
                <p className="text-stoic-gray font-medium">{t.completed.feedbackQuestion}</p>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: t.completed.feedback[0], icon: '👎' },
                    { label: t.completed.feedback[1], icon: '👋' },
                    { label: t.completed.feedback[2], icon: '👍' }
                  ].map((item) => (
                    <button
                      key={item.label}
                      onClick={() => setFeedback(item.label)}
                      className={`flex flex-col items-center gap-3 p-4 rounded-3xl border transition-all group ${
                        feedback === item.label
                          ? 'border-stoic-black bg-stoic-bg shadow-inner'
                          : 'border-stoic-border hover:border-stoic-black hover:bg-stoic-bg'
                      }`}
                    >
                      <span className={`text-2xl transition-transform ${feedback === item.label ? 'scale-110' : 'group-hover:scale-110'}`}>{item.icon}</span>
                      <span className={`text-xs font-bold transition-colors ${feedback === item.label ? 'text-stoic-black' : 'text-stoic-gray group-hover:text-stoic-black'}`}>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleGoToStreak}
                className="w-full max-w-sm py-5 rounded-full bg-stoic-black text-white font-bold text-xl hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg"
              >
                {t.completed.saveFinish}
              </button>
            </motion.div>

          ) : (
            <motion.div
              key="streak"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="fixed inset-0 bg-white z-50 flex flex-col items-center justify-center p-8 text-center space-y-12"
            >
              <div className="absolute top-12 right-8 flex gap-4">
                <button className="p-3 rounded-full border border-stoic-border hover:bg-stoic-bg transition-colors">
                  <Download size={24} className="text-stoic-black" />
                </button>
                <button className="p-3 rounded-full border border-stoic-border hover:bg-stoic-bg transition-colors">
                  <Sparkles size={24} className="text-stoic-black" />
                </button>
              </div>

              <div className="space-y-12 flex flex-col items-center">
                <div className="relative w-32 h-32 flex items-center justify-center">
                  {[0, 60, 120, 180, 240, 300].map((deg, i) => (
                    <div
                      key={i}
                      className={`absolute w-5 h-12 rounded-full ${i === 0 ? 'bg-stoic-black' : 'bg-stoic-gray/20'}`}
                      style={{ transform: `rotate(${deg}deg) translateY(-24px)`, transformOrigin: 'center bottom' }}
                    />
                  ))}
                  <div className="absolute w-4 h-4 bg-white rounded-full z-10" />
                </div>

                <div className="space-y-4">
                  <h2 className="text-4xl font-bold">{t.streak.title}</h2>
                  <p className="text-2xl text-stoic-black font-medium leading-relaxed max-w-xs">
                    {t.streak.line1}<br />{t.streak.line2}
                  </p>
                </div>

                <div className="flex gap-6 pt-4">
                  {[
                    { day: t.streak.days[0], active: true },
                    { day: t.streak.days[1], active: false },
                    { day: t.streak.days[2], active: false }
                  ].map((item, i) => (
                    <div key={i} className="flex flex-col items-center gap-3">
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center ${item.active ? 'bg-stoic-bg border-2 border-stoic-black' : 'bg-stoic-gray/20'}`}>
                        {item.active && <Flame size={24} className="text-stoic-black fill-stoic-black" />}
                      </div>
                      <span className="text-xs font-bold text-stoic-gray uppercase">{item.day}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={handleReset}
                className="w-full max-w-sm py-5 rounded-full bg-stoic-black text-white font-bold text-xl hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg"
              >
                {t.streak.awesome}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-stoic-border px-6 py-3 flex justify-between items-center z-40">
        {[
          { id: 'home',    icon: <Home size={20} /> },
          { id: 'ideas',   icon: <Lightbulb size={20} /> },
          { id: 'explore', icon: <Compass size={20} /> },
          { id: 'history', icon: <BookOpen size={20} /> },
          { id: 'trends',  icon: <BarChart3 size={20} /> }
        ].map((item, i) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
          >
            <div className="nav-icon-bg">{item.icon}</div>
            <span>{t.nav[i]}</span>
          </button>
        ))}
      </nav>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
