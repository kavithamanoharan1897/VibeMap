import { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import { Sparkles, History, Cpu, Waves, Square, X, Zap, Shield, Brain, List, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import VibeCommandBar from './components/VibeCommandBar';
import VibeBubbleMap from './components/VibeBubbleMap';
import './App.css';

// Custom ReactMarkdown components — clean, human-readable synthesis display
const markdownComponents = {
  h1: ({ children }) => (
    <h2 className="text-[13px] font-black text-purple-700 uppercase tracking-wide mt-5 mb-2 first:mt-0 flex items-center gap-2">
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h3 className="text-[12px] font-black text-indigo-600 mt-4 mb-1.5">{children}</h3>
  ),
  h3: ({ children }) => (
    <h4 className="text-[11px] font-bold text-gray-700 mt-3 mb-1">{children}</h4>
  ),
  p: ({ children }) => (
    <p className="text-[13px] text-gray-600 font-medium leading-relaxed mb-3">{children}</p>
  ),
  strong: ({ children }) => (
    <strong className="font-black text-gray-800">{children}</strong>
  ),
  li: ({ children }) => (
    <li className="flex gap-2 text-[13px] text-gray-600 leading-relaxed mb-1.5">
      <span className="text-purple-400 shrink-0 mt-0.5">▸</span><span>{children}</span>
    </li>
  ),
  ul: ({ children }) => <ul className="mb-3 ml-1">{children}</ul>,
  ol: ({ children }) => <ol className="mb-3 ml-1">{children}</ol>,
};

const CATEGORY_STYLES = {
  PHYSICAL:     { pill: 'bg-emerald-50 text-emerald-600 border-emerald-100',  dot: 'bg-emerald-400' },
  MENTAL:       { pill: 'bg-blue-50 text-blue-600 border-blue-100',           dot: 'bg-blue-400' },
  SOCIAL:       { pill: 'bg-purple-50 text-purple-600 border-purple-100',     dot: 'bg-purple-400' },
  PRODUCTIVITY: { pill: 'bg-orange-50 text-orange-600 border-orange-100',     dot: 'bg-orange-400' },
  REST:         { pill: 'bg-slate-50 text-slate-500 border-slate-100',        dot: 'bg-slate-400' },
};

function App() {
  const [activities, setActivities] = useState([]);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [showMission, setShowMission] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);
  const [mobileView, setMobileView] = useState('MAP');
  const [displayText, setDisplayText] = useState('');
  const [selectedVibe, setSelectedVibe] = useState(null);
  const [targetText, setTargetText] = useState('');

  const summaryEndRef = useRef(null);

  const userId = useMemo(() => {
    let id = localStorage.getItem('vibe_user_id');
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('vibe_user_id', id); }
    return id;
  }, []);

  axios.defaults.headers.common['X-User-ID'] = userId;

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const response = await axios.get('/api/activities');
        setActivities(response.data || []);
      } catch (err) { 
        console.error('Failed to fetch activities:', err); 
        setActivities([]);
      }
    };

    fetchActivities();
  }, [userId]);

  // Auto-scroll synthesis as text grows
  useEffect(() => {
    summaryEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [displayText]);

  const typeIntervalRef = useRef(null);

  const handleSynthesis = (text) => {
    if (!text) return;
    setTargetText(text);
    setDisplayText(''); // Clear immediately before speech starts

    // Cancel any ongoing speech and intervals
    window.speechSynthesis.cancel();
    if (typeIntervalRef.current) clearInterval(typeIntervalRef.current);

    // Strip markdown chars and emojis from spoken text so it doesn't read "smiling face with stars"
    const utterance = new SpeechSynthesisUtterance(
      text.replace(/[#*▸]/g, '').replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '').replace(/User's/g, 'Your')
    );
    utterance.rate = 1.0;
    
    // Start speaking immediately
    setIsSpeaking(true);
    setDisplayText(""); // start empty

    // Perfectly sync text reveal with spoken words
    utterance.onboundary = (event) => {
      if (event.name === 'word') {
        // Reveal text up to the current word being spoken (plus a little buffer so the word itself is visible)
        // We find the next space after the current word index to reveal the whole word
        let nextSpace = text.indexOf(' ', event.charIndex);
        if (nextSpace === -1) nextSpace = text.length;
        setDisplayText(text.slice(0, nextSpace));
      }
    };

    // When voice ends, ensure all text is revealed
    utterance.onend = () => {
      setIsSpeaking(false);
      if (typeIntervalRef.current) clearInterval(typeIntervalRef.current);
      setDisplayText(text);
    };

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    if (typeIntervalRef.current) clearInterval(typeIntervalRef.current);
    if (targetText) setDisplayText(targetText); // reveal full text immediately
  };

  const handleVibeSubmit = async (vibeText) => {
    setIsThinking(true);
    try {
      const res = await axios.post('/api/vibe', { input: vibeText });
      const items = Array.isArray(res.data) ? res.data : [res.data];
      setActivities(prev => [...prev, ...items]);
      
      // Automatically open the detail drawer for the newly logged vibe to show the AI's direct encouragement!
      if (items.length > 0) {
        setSelectedVibe(items[0]);
      }
    } catch (err) { console.error('Vibe post failed', err); }
    finally { setIsThinking(false); }
  };

  const balanceScore = useMemo(() => {
    if (!activities.length) return 100;
    const mental = activities.filter(a => a.category === 'MENTAL' || a.category === 'PRODUCTIVITY').length;
    return Math.max(0, 100 - (mental / activities.length) * 100);
  }, [activities]);

  // Momentum Trend — handles first-time users gracefully
  const momentumStats = useMemo(() => {
    const todayStr     = new Date().toLocaleDateString();
    const yesterdayStr = new Date(Date.now() - 86400000).toLocaleDateString();

    const getStats = (dateStr) => {
      const filtered = activities.filter(a => {
        const d = a.timestamp ? new Date(a.timestamp) : new Date();
        return d.toLocaleDateString() === dateStr;
      });
      return filtered.length === 0
        ? null
        : {
            energy: filtered.reduce((acc, a) => acc + (a.energyImpact || 0), 0) / filtered.length,
            focus:  filtered.reduce((acc, a) => acc + (a.focusDepth  || 8), 0) / filtered.length,
          };
    };

    const tStats = getStats(todayStr);
    const yStats = getStats(yesterdayStr);
    const isFirstDay = !yStats;

    const eDelta = tStats && yStats ? tStats.energy - yStats.energy : null;
    const fDelta = tStats && yStats ? tStats.focus  - yStats.focus  : null;

    // Raw today values for first-day display
    const todayEnergy = tStats ? tStats.energy : null;
    const todayFocus  = tStats ? tStats.focus  : null;

    let trendInsight;
    if (!tStats) {
      trendInsight = "Start logging your first vibe below to activate momentum tracking.";
    } else if (isFirstDay) {
      trendInsight = "This is your baseline day! Log more vibes and tomorrow you'll see your momentum trend.";
    } else if (eDelta > 0 && fDelta > 0) {
      trendInsight = "You're peaking! Both energy and focus are surging above yesterday.";
    } else if (eDelta > 0) {
      trendInsight = "Energy is up! Your drive is stronger than yesterday.";
    } else if (fDelta > 0) {
      trendInsight = "Focus is sharpening — you're finding deeper flow than yesterday.";
    } else {
      trendInsight = "Baseline shifting. Consider optimising for recovery or deep work.";
    }

    return { eDelta, fDelta, trendInsight, isFirstDay, todayEnergy, todayFocus };
  }, [activities]);

  // Group activities by date, sorted newest → oldest (Today first)
  const groupedActivities = useMemo(() => {
    const todayLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const groups = activities.reduce((acc, activity) => {
      const raw = activity.timestamp ? new Date(activity.timestamp) : new Date();
      const dateStr = isNaN(raw.getTime()) ? 'Recent' : raw.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const label = dateStr === todayLabel ? 'Today' : dateStr;
      if (!acc[label]) acc[label] = { label, date: isNaN(raw.getTime()) ? new Date() : raw, items: [] };
      acc[label].items.push(activity);
      return acc;
    }, {});

    return Object.values(groups)
      .sort((a, b) => b.date - a.date) // newest first
      .map(g => ({ ...g, items: g.items.slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)) }));
  }, [activities]);

  const isSynthesising = targetText && (isSpeaking || displayText.length < targetText.length);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1e293b] flex flex-col items-center relative overflow-hidden font-sans">

      {/* ── Welcome Mission Modal ── */}
      <AnimatePresence>
        {showMission && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-white/80 backdrop-blur-3xl overflow-y-auto">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              className="bg-white border border-gray-100 rounded-[48px] p-6 md:p-12 max-w-2xl w-full shadow-2xl relative my-auto">
              <div className="flex flex-col items-center gap-6 mb-8 text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-700 rounded-[32px] flex items-center justify-center shadow-xl shadow-purple-200">
                  <Brain className="text-white w-10 h-10" />
                </div>
                <div>
                  <h2 className="text-3xl font-black tracking-tighter text-gray-900 mb-3">VibeMap <span className="text-purple-600 font-medium">Pro</span></h2>
                  <p className="text-sm text-gray-500 font-medium leading-relaxed max-w-md mx-auto">
                    Your personal Neural Workspace — map your daily activities to visualise the rhythm of your
                    <span className="text-purple-600 font-bold"> Focus</span>, <span className="text-blue-600 font-bold">Energy</span>, and <span className="text-emerald-600 font-bold">Cognitive Wealth</span>.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 mb-10">
                {[
                  { icon: Zap,      color: 'text-orange-500', title: 'Visualise', desc: 'Turn feelings into a volumetric neural map.' },
                  { icon: Shield,   color: 'text-emerald-500',title: 'Balance',   desc: 'Identify trends and protect your energy.' },
                  { icon: Sparkles, color: 'text-purple-500', title: 'Coach',     desc: 'AI insights tailored to your momentum.' },
                ].map(({ icon: Icon, color, title, desc }) => (
                  <div key={title} className="p-5 bg-gray-50 rounded-3xl border border-gray-100">
                    <Icon className={`w-5 h-5 ${color} mb-3`} />
                    <h4 className="text-[9px] font-black uppercase tracking-widest text-gray-400 mb-1">{title}</h4>
                    <p className="text-[10px] text-gray-600 leading-tight">{desc}</p>
                  </div>
                ))}
              </div>
              <button onClick={() => setShowMission(false)}
                className="w-full py-5 bg-black text-white font-black uppercase text-xs tracking-[0.3em] rounded-3xl shadow-xl active:scale-95 transition-all">
                Initialize Workspace
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full h-screen flex flex-col p-3 md:p-6 lg:p-10 overflow-hidden gap-4 md:gap-6">

        {/* ── Header ── */}
        <header className="flex items-center justify-between bg-white/80 border border-gray-100 backdrop-blur-3xl rounded-[32px] p-5 px-10 shadow-sm shrink-0">
          <div className="flex items-center gap-5">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-[18px] flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Sparkles className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-900 tracking-tighter leading-none">VibeMap <span className="text-purple-600 font-medium">Pro</span></h1>
              <span className="text-[9px] text-gray-400 font-black uppercase tracking-widest opacity-60">Neural Interface</span>
            </div>
          </div>
          <div className="flex items-center gap-8">
            <div className="hidden md:flex flex-col items-end gap-2 px-6 border-r border-gray-100">
              <span className="text-[8px] font-black text-gray-400 uppercase tracking-[0.3em]">Cognitive Balance</span>
              <div className="w-32 h-1.5 bg-gray-50 rounded-full overflow-hidden border border-gray-100">
                <motion.div animate={{ width: `${balanceScore}%` }} className="h-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
              </div>
            </div>
            <div className="flex items-center gap-3 bg-gray-50/80 border border-gray-100 rounded-2xl py-2.5 px-5">
              <div className={`w-2 h-2 rounded-full ${isThinking ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'}`} />
              <span className="text-[10px] font-black text-gray-900 tracking-widest uppercase">Gemma Active</span>
            </div>
          </div>
        </header>

        {/* ── Main ── */}
        <main className="flex-1 flex flex-col lg:flex-row gap-6 md:gap-10 min-h-0 overflow-hidden">

          {/* Spatial Map */}
          <div className={`${mobileView === 'MAP' ? 'flex' : 'hidden lg:flex'} flex-[3] bg-white/40 rounded-[40px] border border-gray-100 backdrop-blur-xl relative overflow-hidden shadow-inner`}>
            <VibeBubbleMap activities={activities} onHover={setHoveredId} selectedVibe={selectedVibe} setSelectedVibe={setSelectedVibe} isLight />
            
            {/* Neural Sync Loader */}
            <AnimatePresence>
              {isThinking && (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-[200] bg-white/40 backdrop-blur-md flex flex-col items-center justify-center gap-6"
                >
                  <div className="relative">
                    <motion.div 
                      animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="absolute inset-0 bg-purple-400 rounded-full blur-3xl"
                    />
                    <div className="relative w-24 h-24 bg-white rounded-[32px] shadow-2xl flex items-center justify-center border border-purple-100">
                      <Cpu className="w-10 h-10 text-purple-600 animate-spin" />
                    </div>
                  </div>
                  <div className="text-center">
                    <h3 className="text-xs font-black text-gray-900 uppercase tracking-[0.5em] mb-2">Synchronizing Neural Map</h3>
                    <div className="flex gap-1 justify-center">
                      {[0, 1, 2].map(i => (
                        <motion.div 
                          key={i}
                          animate={{ opacity: [0.2, 1, 0.2] }}
                          transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                          className="w-1.5 h-1.5 bg-purple-500 rounded-full"
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="absolute inset-x-0 bottom-8 flex justify-center lg:hidden z-[100]">
              <button onClick={() => setMobileView('INSIGHTS')}
                className="px-8 py-4 bg-black text-white font-black uppercase text-[11px] tracking-widest rounded-full shadow-2xl flex items-center gap-3 active:scale-95 transition-all">
                <List className="w-4 h-4" /> View Insights
              </button>
            </div>
          </div>

          {/* ── Insights Sidebar ── */}
          <aside className={`${mobileView === 'INSIGHTS' ? 'flex' : 'hidden lg:flex'} lg:w-[480px] flex flex-col gap-3 h-full min-h-0`}>

            {/* ── Momentum Card (Static Header of Sidebar) ── */}
            <div className="shrink-0 bg-white rounded-[32px] border border-gray-100 p-5 shadow-sm">
              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2 mb-4">
                <Waves className="w-3 h-3 text-blue-500" /> {momentumStats.isFirstDay ? 'Today\'s Baseline' : 'Momentum vs Yesterday'}
              </span>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div className="p-3 bg-gray-50 rounded-2xl flex flex-col gap-0.5">
                  <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Energy</span>
                  {momentumStats.isFirstDay ? (
                    <span className="text-xl font-black text-gray-700">
                      {momentumStats.todayEnergy !== null ? (momentumStats.todayEnergy > 0 ? '+' : '') + momentumStats.todayEnergy.toFixed(1) : '—'}
                    </span>
                  ) : (
                    <span className={`text-xl font-black ${momentumStats.eDelta >= 0 ? 'text-emerald-500' : 'text-orange-500'}`}>
                      {momentumStats.eDelta > 0 ? '↑' : momentumStats.eDelta < 0 ? '↓' : '→'} {momentumStats.eDelta !== null ? Math.abs(momentumStats.eDelta).toFixed(1) : '—'}
                    </span>
                  )}
                  <span className="text-[8px] text-gray-400 font-medium block">{momentumStats.isFirstDay ? 'avg today' : 'vs yesterday'}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-2xl flex flex-col gap-0.5">
                  <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Focus</span>
                  {momentumStats.isFirstDay ? (
                    <span className="text-xl font-black text-gray-700">
                      {momentumStats.todayFocus !== null ? momentumStats.todayFocus.toFixed(1) : '—'}
                    </span>
                  ) : (
                    <span className={`text-xl font-black ${momentumStats.fDelta >= 0 ? 'text-blue-500' : 'text-purple-500'}`}>
                      {momentumStats.fDelta > 0 ? '↑' : momentumStats.fDelta < 0 ? '↓' : '→'} {momentumStats.fDelta !== null ? Math.abs(momentumStats.fDelta).toFixed(1) : '—'}
                    </span>
                  )}
                  <span className="text-[8px] text-gray-400 font-medium block">{momentumStats.isFirstDay ? 'avg today' : 'vs yesterday'}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse shrink-0" />
                <p className="text-[10px] text-gray-500 font-medium italic leading-tight">{momentumStats.trendInsight}</p>
              </div>
            </div>

            {/* ── Scrollable Body ── */}
            <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-3 pr-2 pb-10">
              {/* Synthesis */}
              <div className="bg-white rounded-[40px] border border-gray-100 p-5 flex flex-col shadow-sm shrink-0">
                <div className="flex items-center justify-between mb-4 shrink-0">
                  <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <Sparkles className="w-3 h-3 text-purple-500" /> Synthesis
                  </h3>
                  <div className="flex gap-2">
                    {isSynthesising ? (
                      <button onClick={() => stopSpeaking()}
                        className="p-2.5 bg-red-500 text-white rounded-xl shadow-lg active:scale-95 animate-pulse" title="Stop & Reveal">
                        <Square className="w-4 h-4 fill-current" />
                      </button>
                    ) : (
                      <button onClick={async () => {
                        setSummaryLoading(true); setTargetText(''); setDisplayText('');
                        try {
                          const res = await axios.get('/api/summary');
                          setSummary(res.data); handleSynthesis(res.data);
                        } catch { } finally { setSummaryLoading(false); }
                      }} className="p-2.5 bg-purple-600 text-white rounded-xl shadow-lg active:scale-95">
                        <Sparkles className={`w-4 h-4 ${summaryLoading ? 'animate-spin' : ''}`} />
                      </button>
                    )}
                    <button onClick={() => setMobileView('MAP')} className="lg:hidden p-2.5 bg-gray-50 text-gray-400 rounded-xl">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Text area — strictly contained with internal scroll */}
                <div className="h-[220px] overflow-y-auto custom-scrollbar rounded-[28px] border border-dashed border-gray-200 bg-slate-50/30 p-5 flex flex-col">
                    {summaryLoading ? (
                      <div className="flex-1 flex flex-col items-center justify-center gap-3 py-6">
                        <Cpu className="w-7 h-7 text-purple-500 animate-spin" />
                        <span className="text-[10px] font-black text-purple-500 uppercase tracking-[0.4em] animate-pulse">Analysing Momentum…</span>
                      </div>
                    ) : displayText.length > 0 ? (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1">
                        <ReactMarkdown components={markdownComponents}>{displayText}</ReactMarkdown>
                        <div ref={summaryEndRef} />
                      </motion.div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center gap-3 opacity-40 py-6">
                        <div className="w-10 h-10 rounded-full border border-gray-300 border-dashed animate-[spin_10s_linear_infinite] flex items-center justify-center">
                          <MessageSquare className="w-4 h-4 text-gray-300" />
                        </div>
                        <p className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-400 text-center">
                          Neural Engine Standby<br /><span className="text-[7px] opacity-50">READY FOR SYNC</span>
                        </p>
                      </div>
                    )}
                </div>
              </div>

            {/* ── Chronological Journey — takes all remaining height ── */}
            <div className="bg-gray-50/60 rounded-[40px] border border-gray-100 p-5 flex flex-col shadow-sm shrink-0">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2 shrink-0">
                <History className="w-3 h-3" /> Chronological Journey
              </span>
              <div className="space-y-5">
                {groupedActivities.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 opacity-40 py-10">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 text-center">No vibes logged yet.<br /><span className="text-[8px] opacity-60">Start by describing your current activity below.</span></p>
                  </div>
                ) : groupedActivities.map(({ label, items }) => (
                  <div key={label} className="mb-6">
                    {/* Date group header */}
                    <div className="flex items-center gap-2 mb-4">
                      <span className={`text-[8px] font-black uppercase tracking-[0.4em] ${label === 'Today' ? 'text-purple-500' : 'text-gray-400'}`}>{label}</span>
                      <div className="flex-1 h-px bg-gray-200" />
                    </div>
                    
                    {/* Timeline Container */}
                    <div className="relative border-l-2 border-gray-200 ml-2 space-y-6 pb-2">
                      {items.map((activity) => {
                        const style = CATEGORY_STYLES[activity.category] || CATEGORY_STYLES.REST;
                        const timeStr = activity.timestamp && !isNaN(new Date(activity.timestamp).getTime())
                          ? new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : '';
                        return (
                          <div key={activity.id} className="relative pl-6 group cursor-pointer" onClick={() => setSelectedVibe(activity)}>
                            {/* Timeline Dot */}
                            <div className={`absolute -left-[5px] top-1.5 w-2 h-2 rounded-full ring-4 ring-white ${style.dot} group-hover:scale-150 transition-transform`} />
                            
                            {/* Content Card */}
                            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:border-purple-200 hover:shadow-md transition-all">
                              <div className="flex justify-between items-start mb-1.5">
                                <p className="text-[13px] font-black text-gray-900 italic tracking-tight leading-tight group-hover:text-purple-700 transition-colors">
                                  "{activity.action}"
                                </p>
                                <span className="text-[9px] text-gray-400 font-bold ml-2 shrink-0">{timeStr}</span>
                              </div>
                              <div className="flex items-center gap-2 mb-2">
                                <span className={`text-[7px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${style.pill}`}>
                                  {activity.category || 'LOG'}
                                </span>
                                {activity.duration > 0 && (
                                  <span className="text-[8px] text-gray-400 font-bold">{activity.duration} min</span>
                                )}
                              </div>
                              {activity.aiResponse && (
                                <p className="text-[10px] text-gray-500 italic leading-relaxed">
                                  {activity.aiResponse}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            </div>
          </aside>
        </main>

        {/* ── Footer Command Bar ── */}
        <footer className="shrink-0 w-full lg:max-w-4xl mx-auto mb-2 relative z-[200]">
          <VibeCommandBar onSubmit={handleVibeSubmit} theme="light" />
        </footer>
      </div>
    </div>
  );
}

export default App;
