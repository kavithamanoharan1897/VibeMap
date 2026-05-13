import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { Brain, Zap, Moon, Users, Target, X, Plus, Minus, Maximize, Activity as ActivityIcon } from 'lucide-react';

const CATEGORY_CONFIG = {
  PHYSICAL: { icon: ActivityIcon, gradient: 'from-emerald-400 to-teal-500', label: 'Physical' },
  MENTAL: { icon: Brain, gradient: 'from-blue-500 to-indigo-600', label: 'Cognitive' },
  SOCIAL: { icon: Users, gradient: 'from-purple-500 to-pink-600', label: 'Social' },
  PRODUCTIVITY: { icon: Target, gradient: 'from-orange-400 to-red-500', label: 'Work' },
  REST: { icon: Moon, gradient: 'from-slate-600 to-slate-800', label: 'Recover' }
};

export default function VibeBubbleMap({ activities, onHover, selectedVibe, setSelectedVibe, isLight = false }) {
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 1000, height: 800 });
  const [hoveredVibeId, setHoveredVibeId] = useState(null);

  // Spatial State
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver(entries => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDimensions({ width, height });
        }
      }
    });

    observer.observe(containerRef.current);

    // Trackpad / Wheel Zoom Handler - Precision Calibrated
    const handleWheel = (e) => {
      e.preventDefault();
      const sensitivity = e.ctrlKey ? 0.02 : 0.002;
      const delta = -e.deltaY * sensitivity;
      setScale(s => Math.min(3, Math.max(0.4, s + delta)));
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false });
    }

    return () => {
      observer.disconnect();
      if (container) container.removeEventListener('wheel', handleWheel);
    };
  }, []);

  const handleZoom = (delta) => {
    setScale(prev => Math.min(3, Math.max(0.4, prev + delta)));
  };

  const handleReset = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  // Seeded random for stable positioning
  const seededRandom = (seed) => {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  };

  const nodes = useMemo(() => {
    // Spatial safety: Don't calculate if container isn't ready
    if (dimensions.width < 100 || dimensions.height < 100) return [];

    const arrangedNodes = [];
    const isMobile = dimensions.width < 500;
    const baseSize = isMobile ? 65 : 90;
    const maxScale = isMobile ? 110 : 150;
    const minPadding = isMobile ? 20 : 60;

    activities.forEach((activity, idx) => {
      const energy = Math.abs(activity.energyImpact ?? activity.intensity ?? 3);
      const size = Math.min(maxScale, Math.max(baseSize, (energy * (isMobile ? 12 : 18)) + (activity.duration || 15) * 0.5));

      let x, y, attempts = 0;
      let foundSpot = false;

      while (!foundSpot && attempts < 100) {
        // High-entropy seed for better distribution (Type-safe String conversion)
        const idBase = activity.id ? String(activity.id) : String(idx);
        const seedValue = idBase.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) + attempts;
        x = minPadding + seededRandom(seedValue) * (dimensions.width - size - minPadding * 2);
        y = minPadding + seededRandom(seedValue + 7) * (dimensions.height - size - minPadding * 2);

        const collision = arrangedNodes.some(other => {
          const dx = x - other.x;
          const dy = y - other.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          return distance < (size / 2 + other.size / 2 + (isMobile ? 40 : 80));
        });

        if (!collision) foundSpot = true;
        attempts++;
      }

      arrangedNodes.push({
        ...activity,
        size,
        x,
        y,
        config: CATEGORY_CONFIG[activity.category] || CATEGORY_CONFIG.REST
      });
    });

    return arrangedNodes;
  }, [activities, dimensions]);

  return (
    <div className="w-full h-full relative overflow-hidden bg-transparent select-none bg-gray-50/20" ref={containerRef} onClick={() => setSelectedVibe(null)}>
      {/* Zoom Controls - Integrated for Mobile */}
      <div className="absolute left-5 bottom-24 md:bottom-10 z-[300] flex flex-col gap-3">
        <button onClick={(e) => { e.stopPropagation(); handleZoom(0.15); }} className="w-11 h-11 md:w-10 md:h-10 bg-white/95 backdrop-blur-md border border-gray-100 rounded-2xl shadow-xl flex items-center justify-center hover:bg-gray-50 active:scale-95 transition-all text-gray-500">
          <Plus className="w-5 h-5 md:w-4 md:h-4" />
        </button>
        <button onClick={(e) => { e.stopPropagation(); handleZoom(-0.15); }} className="w-11 h-11 md:w-10 md:h-10 bg-white/95 backdrop-blur-md border border-gray-100 rounded-2xl shadow-xl flex items-center justify-center hover:bg-gray-50 active:scale-95 transition-all text-gray-500">
          <Minus className="w-5 h-5 md:w-4 md:h-4" />
        </button>
        <button onClick={(e) => { e.stopPropagation(); handleReset(); }} className="w-11 h-11 md:w-10 md:h-10 bg-white/95 backdrop-blur-md border border-gray-100 rounded-2xl shadow-xl flex items-center justify-center hover:bg-gray-50 active:scale-95 transition-all text-gray-500">
          <Maximize className="w-5 h-5 md:w-4 md:h-4" />
        </button>
      </div>

      <motion.div
        className="w-full h-full relative"
        drag
        dragConstraints={containerRef}
        dragElastic={0.05}
        animate={{ scale, x: offset.x, y: offset.y }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        {/* Neural Vectors */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
          {nodes.map((node, i) => {
            if (i === 0) return null;
            const prev = nodes[i - 1];
            return (
              <motion.path
                key={`line-${i}`}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                d={`M ${prev.x + prev.size / 2} ${prev.y + prev.size / 2} L ${node.x + node.size / 2} ${node.y + node.size / 2}`}
                stroke="#4f46e5"
                strokeWidth="2"
                fill="none"
                strokeDasharray="6 6"
                style={{ opacity: 0.4 }}
              />
            );
          })}
        </svg>

        {/* Nodes */}
        {nodes.map((node) => {
          const Icon = node.config.icon;
          const isHovered = hoveredVibeId === node.id;

          return (
            <motion.div
              key={node.id}
              className="absolute cursor-pointer flex flex-col items-center"
              style={{ width: node.size, height: node.size, left: node.x, top: node.y }}
              onHoverStart={() => { setHoveredVibeId(node.id); if (onHover) onHover(node.id); }}
              onHoverEnd={() => { setHoveredVibeId(null); if (onHover) onHover(null); }}
              onClick={(e) => { e.stopPropagation(); setSelectedVibe(node); }}
              whileHover={{ scale: 1.15, zIndex: 100 }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
            >
              <div className={`w-full h-full rounded-full bg-gradient-to-br ${node.config.gradient} border-4 border-white shadow-2xl flex items-center justify-center relative overflow-hidden transition-all duration-500 ${isHovered ? 'ring-[12px] ring-purple-100 shadow-purple-200' : ''}`}>
                <Icon className="text-white w-1/2 h-1/2 drop-shadow-lg" />

                {/* Internal Glow */}
                <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>

              {(isHovered || (selectedVibe && selectedVibe.id === node.id)) && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="absolute -top-12 bg-white/95 backdrop-blur-md text-gray-900 px-4 py-1.5 rounded-2xl text-sm font-black italic tracking-tight shadow-2xl border border-gray-100 z-[110] whitespace-nowrap">
                  "{node.action}"
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      {/* Empty State Overlay */}
      {nodes.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10 px-6 text-center">
          <div className="w-20 h-20 bg-white/60 backdrop-blur-xl rounded-[32px] border border-gray-100 shadow-xl shadow-purple-500/5 flex items-center justify-center mb-6">
            <div className="w-10 h-10 border-[3px] border-dashed border-gray-300 rounded-full animate-[spin_10s_linear_infinite]" />
          </div>
          <h3 className="text-xl font-black text-gray-900 tracking-tight mb-2">Ready When You Are</h3>
          <p className="text-sm font-medium text-gray-500 max-w-[260px]">
            Your day is a blank slate! Tell me what you're up to right now to start mapping your vibes.
          </p>
        </div>
      )}

      {/* Slide-in Detail Drawer */}
      <AnimatePresence>
        {selectedVibe && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="absolute right-0 top-0 bottom-0 w-80 md:w-96 bg-white/95 backdrop-blur-3xl border-l border-gray-100 p-8 shadow-2xl z-[200] flex flex-col"
          >
            <div className="flex justify-between items-center mb-6 shrink-0">
              {(() => {
                const config = selectedVibe.config || CATEGORY_CONFIG[selectedVibe.category] || CATEGORY_CONFIG['PRODUCTIVITY'];
                const Icon = config.icon;
                return (
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${config.gradient} flex items-center justify-center shadow-xl shadow-purple-500/20`}>
                    <Icon className="text-white w-6 h-6" />
                  </div>
                );
              })()}
              <button onClick={() => setSelectedVibe(null)} className="p-3 hover:bg-gray-100 rounded-2xl transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Scrollable middle section with min-h-0 to prevent flex blowout */}
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar flex flex-col gap-5 min-h-0">
              <div className="shrink-0">
                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] mb-2">Neural Synapse</h4>
                <p className="text-xl font-black text-gray-900 italic leading-tight tracking-tight">"{selectedVibe.action}"</p>
              </div>

              <div className="shrink-0 p-5 bg-gray-50/80 rounded-[32px] border border-gray-100 italic text-sm text-gray-600 leading-relaxed font-medium shadow-inner min-h-[5.5rem] flex items-center">
                <p>{selectedVibe.aiResponse}</p>
              </div>

              <div className="shrink-0 grid grid-cols-2 gap-4 pb-2">
                <div className="bg-white p-5 rounded-[32px] border border-gray-100 text-center shadow-sm flex flex-col items-center justify-center min-h-[110px]">
                  <span className="text-[10px] font-black text-gray-400 uppercase block mb-1.5 tracking-widest">Energy</span>
                  {(() => {
                    const val = selectedVibe.energyImpact ?? selectedVibe.intensity ?? null;
                    if (val === null || val === undefined) return <span className="text-xl font-black text-gray-300">N/A</span>;
                    return (
                      <span className={`text-xl font-black ${val > 0 ? 'text-emerald-500' : val < 0 ? 'text-orange-500' : 'text-gray-400'}`}>
                        {val > 0 ? '+' : ''}{val}
                      </span>
                    );
                  })()}
                  <span className="text-[9px] text-gray-400 block mt-1">impact score</span>
                </div>
                <div className="bg-white p-5 rounded-[32px] border border-gray-100 text-center shadow-sm flex flex-col items-center justify-center min-h-[110px]">
                  <span className="text-[10px] font-black text-gray-400 uppercase block mb-1.5 tracking-widest">Focus</span>
                  {(() => {
                    const val = selectedVibe.focusDepth ?? selectedVibe.latency ?? null;
                    if (val === null || val === undefined) return <span className="text-xl font-black text-gray-300">N/A</span>;
                    return <span className="text-xl font-black text-blue-600">{val}<span className="text-sm text-gray-400 font-bold">/10</span></span>;
                  })()}
                  <span className="text-[9px] text-gray-400 block mt-1">depth score</span>
                </div>
              </div>
            </div>

            <button onClick={() => setSelectedVibe(null)} className="shrink-0 mt-6 w-full py-4 bg-black text-white font-black uppercase text-xs tracking-[0.4em] rounded-2xl active:scale-95 transition-all shadow-xl">
              Close Sync
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
