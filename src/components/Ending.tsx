import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { audioService } from '../services/audioService';
import { cn } from '../lib/utils';

interface EndingProps {
  onComplete: () => void;
}

const Ending: React.FC<EndingProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'black' | 'typing' | 'image' | 'flash' | 'dance'>('black');
  const [danceStage, setDanceStage] = useState(0);
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  
  const messages = [
    "축하합니다!",
    "10단계를 넘었군요",
    "대단해...",
    "잠이 확 달아나죠?",
    "ㅎㅎㅎ",
    "당신은 진정한 캣트리스의 영웅입니다!!"
  ];

  useEffect(() => {
    // Add retro Korean font
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Nanum+Gothic+Coding:wght@400;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
    return () => {
      document.head.removeChild(link);
    };
  }, []);

  useEffect(() => {
    const sequence = async () => {
      setPhase('black');
      await audioService.init();
      audioService.stopBGM(); // Stop any looping game BGM
      audioService.playFanfare();
      await new Promise(r => setTimeout(r, 2000));
      
      setPhase('typing');
      
      for (let m = 0; m < messages.length; m++) {
        setCurrentMessageIndex(m);
        const msg = messages[m];
        setDisplayedText('');
        
        for (let i = 0; i <= msg.length; i++) {
          setDisplayedText(msg.slice(0, i));
          if (i > 0) audioService.playTypewriter();
          await new Promise(r => setTimeout(r, 100));
        }
        
        // Wait longer on the last message
        await new Promise(r => setTimeout(r, m === messages.length - 1 ? 3000 : 1500));
      }
      
      setPhase('image');
      audioService.playEndingBGM();
      await new Promise(r => setTimeout(r, 10000)); // Wait for image to rise and stay a bit
      
      // Phase 4: Flash
      setPhase('flash');
      await new Promise(r => setTimeout(r, 300));
      
      // Phase 5: Dance
      setPhase('dance');
      setDanceStage(1); // Middle one
      await new Promise(r => setTimeout(r, 2500));
      setDanceStage(2); // Two on sides
      await new Promise(r => setTimeout(r, 2500));
      setDanceStage(3); // Three in a row
    };

    sequence();
  }, []);

  const renderStyledText = (text: string, index: number) => {
    if (index === 0) {
      // "축하합니다!" - 1.5x size, Yellow color
      return (
        <span className="text-[#ffd700] text-7xl md:text-9xl drop-shadow-[0_0_40px_rgba(255,215,0,0.6)]">
          {text}
        </span>
      );
    }
    if (index === 1) {
      // "10단계를 넘었군요" - "10단계" Red, "를 넘었군요" White
      const target = "10단계";
      if (text.startsWith(target)) {
        return (
          <>
            <span className="text-red-500 drop-shadow-[0_0_25px_rgba(239,68,68,0.6)]">{target}</span>
            <span className="text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">{text.slice(target.length)}</span>
          </>
        );
      } else {
        return <span className="text-red-500 drop-shadow-[0_0_25px_rgba(239,68,68,0.6)]">{text}</span>;
      }
    }
    if (index === messages.length - 1) {
      // Final message - 1.7x size, brilliant shimmer
      return (
        <span className="bg-gradient-to-r from-[#00d4ff] via-white to-[#ffd700] bg-clip-text text-transparent text-5xl md:text-7xl drop-shadow-[0_0_50px_rgba(255,255,255,0.5)] bg-[length:200%_auto] animate-[shimmer_2s_linear_infinite]">
          {text}
        </span>
      );
    }
    // Default for others
    return (
      <span className="bg-gradient-to-r from-white via-white to-gray-400 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(255,255,255,0.3)]">
        {text}
      </span>
    );
  };

  const handleComplete = () => {
    audioService.stopEndingBGM();
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#050510] flex flex-col items-center justify-center overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] bg-[radial-gradient(circle_at_center,rgba(0,212,255,0.1)_0%,transparent_70%)] animate-pulse" />
        {Array.from({ length: 50 }).map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: Math.random(), scale: Math.random() }}
            animate={{ opacity: [0.2, 0.8, 0.2], scale: [1, 1.2, 1] }}
            transition={{ duration: 2 + Math.random() * 3, repeat: Infinity }}
            className="absolute w-1 h-1 bg-white rounded-full"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
            }}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {phase === 'typing' && (
          <motion.div 
            key={currentMessageIndex}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="text-center z-10 px-6 max-w-4xl"
          >
            <div className="relative">
              <h1 
                className={cn(
                  "font-black tracking-tight",
                  currentMessageIndex === 0 || currentMessageIndex === messages.length - 1 
                    ? "mb-12" 
                    : "text-3xl md:text-5xl"
                )}
                style={{ fontFamily: "'Nanum Gothic Coding', monospace", lineHeight: '1.2' }}
              >
                {renderStyledText(displayedText, currentMessageIndex)}
              </h1>
              
              {currentMessageIndex === messages.length - 1 && displayedText === messages[messages.length - 1] && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0], x: ['-100%', '200%'] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12 pointer-events-none"
                />
              )}
            </div>
          </motion.div>
        )}

        {phase === 'image' && (
          <motion.div 
            initial={{ y: '100vh', opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            transition={{ 
              y: { duration: 8, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 2 },
              scale: { duration: 8, ease: "easeOut" }
            }}
            className="relative z-20 w-full max-w-2xl px-6 flex items-center justify-center"
          >
            <div className="relative group">
              {/* Enhanced Glow/Backlight Effect */}
              <div className="absolute -inset-4 bg-gradient-to-r from-[#00d4ff] via-[#ffd700] to-[#00d4ff] rounded-[2.5rem] blur-2xl opacity-20 animate-pulse"></div>
              <div className="absolute -inset-1 bg-gradient-to-r from-[#00d4ff] to-[#ffd700] rounded-[2.5rem] blur opacity-30 group-hover:opacity-60 transition duration-1000"></div>
              
              <img 
                src="/end_no_01.png" 
                alt="Ending" 
                className="relative w-full h-auto rounded-[2rem] shadow-[0_0_50px_rgba(0,0,0,0.8)] border border-white/20"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=1000";
                }}
                referrerPolicy="no-referrer"
              />
              
              {/* Decorative Corner Accents */}
              <div className="absolute -top-2 -left-2 w-8 h-8 border-t-2 border-l-2 border-[#00d4ff] rounded-tl-lg" />
              <div className="absolute -bottom-2 -right-2 w-8 h-8 border-b-2 border-r-2 border-[#ffd700] rounded-br-lg" />
            </div>
          </motion.div>
        )}
        {phase === 'flash' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 z-[100] bg-white"
          />
        )}

        {phase === 'dance' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative z-30 flex flex-col items-center justify-center w-full"
          >
            <div className="flex items-center justify-center gap-4 md:gap-12 h-64 md:h-96 w-full px-4">
              <AnimatePresence mode="popLayout">
                {/* Left Cat */}
                {(danceStage === 2 || danceStage === 3) && (
                  <motion.div 
                    key="left-cat"
                    initial={{ opacity: 0, x: -100, scale: 0.3 }}
                    animate={{ opacity: 1, x: 0, scale: 0.8 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    className="relative"
                  >
                    <div className="absolute -inset-6 bg-gradient-to-r from-[#ff00de] via-[#ffd700] to-[#00d4ff] rounded-full blur-2xl opacity-20 animate-pulse"></div>
                    <img 
                      src="/end_cat_dance.gif" 
                      alt="Cat Dance" 
                      className="relative w-32 h-32 md:w-64 md:h-64 object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJqZ3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/GeimqsH0TLDt4tScGw/giphy.gif";
                      }}
                      referrerPolicy="no-referrer"
                    />
                  </motion.div>
                )}

                {/* Center Cat */}
                {(danceStage === 1 || danceStage === 3) && (
                  <motion.div 
                    key="center-cat"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="relative z-10"
                  >
                    <div className="absolute -inset-8 bg-gradient-to-r from-[#ff00de] via-[#ffd700] to-[#00d4ff] rounded-full blur-3xl opacity-30 animate-pulse"></div>
                    <img 
                      src="/end_cat_dance.gif" 
                      alt="Cat Dance" 
                      className="relative w-48 h-48 md:w-96 md:h-96 object-contain rounded-3xl"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJqZ3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/GeimqsH0TLDt4tScGw/giphy.gif";
                      }}
                      referrerPolicy="no-referrer"
                    />
                  </motion.div>
                )}

                {/* Right Cat */}
                {(danceStage === 2 || danceStage === 3) && (
                  <motion.div 
                    key="right-cat"
                    initial={{ opacity: 0, x: 100, scale: 0.3 }}
                    animate={{ opacity: 1, x: 0, scale: 0.8 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    className="relative"
                  >
                    <div className="absolute -inset-6 bg-gradient-to-r from-[#ff00de] via-[#ffd700] to-[#00d4ff] rounded-full blur-2xl opacity-20 animate-pulse"></div>
                    <img 
                      src="/end_cat_dance.gif" 
                      alt="Cat Dance" 
                      className="relative w-32 h-32 md:w-64 md:h-64 object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJqZ3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4Z3R4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/GeimqsH0TLDt4tScGw/giphy.gif";
                      }}
                      referrerPolicy="no-referrer"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: danceStage === 3 ? 1 : 0 }}
              transition={{ duration: 0.5 }}
              className="mt-8 text-4xl md:text-6xl font-black drop-shadow-[0_0_20px_rgba(255,255,255,0.3)] bg-gradient-to-r from-[#ff0000] via-[#00ff00] via-[#0000ff] to-[#ff0000] bg-clip-text text-transparent bg-[length:200%_auto] animate-[rainbow_3s_linear_infinite]"
              style={{ fontFamily: "'Nanum Gothic Coding', monospace" }}
            >
              HAPPY CATRIS TIME!
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {(phase === 'dance' || phase === 'image') && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleComplete}
          className="absolute bottom-12 px-10 py-4 bg-gradient-to-r from-[#00d4ff]/20 to-[#ffd700]/20 hover:from-[#00d4ff]/30 hover:to-[#ffd700]/30 text-white rounded-2xl font-black text-lg tracking-widest border border-white/20 backdrop-blur-md transition-all shadow-[0_0_30px_rgba(0,0,0,0.5)] z-50"
        >
          메인으로 돌아가기
        </motion.button>
      )}

      <style>{`
        @keyframes shimmer {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        @keyframes rainbow {
          0% { background-position: 0% 50%; filter: hue-rotate(0deg); }
          100% { background-position: 200% 50%; filter: hue-rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default Ending;
