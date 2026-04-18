/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import Tetris from './components/Tetris';
import LoginScreen from './components/LoginScreen';
import AdminDashboard from './components/AdminDashboard';
import Ending from './components/Ending';
import { motion, AnimatePresence } from 'motion/react';
import { User, Gamepad2, ShieldCheck, LogOut } from 'lucide-react';
import { auth, isUsingFallbackConfig, refreshFirebaseConfig } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';

export default function App() {
  const [mode, setMode] = useState<'login' | 'menu' | 'single' | 'admin' | 'ending'>('login');
  const [user, setUser] = useState<{ uid: string; nickname: string; email?: string | null } | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isLocalMode, setIsLocalMode] = useState(true);

  useEffect(() => {
    // If we're using fallback, try to get real config from server (Preview/Dev mode)
    if (isUsingFallbackConfig) {
      refreshFirebaseConfig().then(updated => {
        if (updated) {
          console.log("Firebase: Config updated from server. Reloading to apply...");
          // Small delay to ensure sessionStorage is written
          setTimeout(() => window.location.reload(), 500);
        }
      });
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      const storedNickname = localStorage.getItem('catris_nickname');
      
      if (firebaseUser) {
        // If user is authenticated (Google or Anonymous), use their info
        const nickname = storedNickname || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Player';
        setUser({ uid: firebaseUser.uid, nickname, email: firebaseUser.email });
        // If they were in login mode and just authenticated, move to menu
        setMode(prev => prev === 'login' ? 'menu' : prev);
      } else {
        // Don't force logout if they have a local nickname and are in a game/menu
        if (!storedNickname) {
          setUser(null);
          setMode('login');
        } else if (!user) {
          setUser({ uid: 'guest-' + Math.random().toString(36).substr(2, 9), nickname: storedNickname });
          setMode('menu');
        }
      }
      setIsInitializing(false);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleLoginSuccess = (userData: any, nickname: string, localMode: boolean = true) => {
    localStorage.setItem('catris_nickname', nickname);
    setUser({ uid: userData.uid, nickname, email: userData.email });
    setIsLocalMode(localMode);
    setMode('menu');
  };

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-white font-sans selection:bg-[#00d4ff]/30">
      {/* Global Connection Status Indicator */}
      <div className="fixed bottom-4 right-4 z-[9999] flex items-center gap-3 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-[10px] font-bold uppercase tracking-widest">
        <div className="flex items-center gap-1.5">
          <div className={`w-1.5 h-1.5 rounded-full ${isUsingFallbackConfig ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`} />
          <span className={isUsingFallbackConfig ? 'text-yellow-500/80' : 'text-green-500/80'}>
            FB: {isUsingFallbackConfig ? 'FALLBACK' : 'OK'}
          </span>
        </div>
      </div>

      {isInitializing ? (
        <div className="min-h-screen flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-[#00d4ff] border-t-transparent rounded-full animate-spin" />
            <p className="text-[#00d4ff] font-bold animate-pulse">LOADING CATRIS...</p>
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {mode === 'login' && (
            <motion.div key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <LoginScreen onLoginSuccess={handleLoginSuccess} />
            </motion.div>
          )}

          {mode === 'menu' && (
            <motion.div 
              key="menu"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden"
            >
              {/* Background Hero Image */}
              <div className="absolute top-0 left-0 w-full h-64 overflow-hidden -z-10">
                <img 
                  src="/catris-hero.png" 
                  alt="Catris Background"
                  className="w-full h-full object-cover opacity-20 blur-sm"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=1000";
                  }}
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0a0a1a] to-[#0a0a1a]" />
                
                {/* Floating Tetris Pieces in Menu Background */}
                <motion.div 
                  animate={{ y: [0, -40, 0], rotate: [0, 360, 0], x: [0, 20, 0] }}
                  transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
                  className="absolute top-10 left-10 opacity-10"
                >
                  <svg width="60" height="40" viewBox="0 0 30 20">
                    <rect x="0" y="0" width="10" height="10" fill="#A000F0" />
                    <rect x="10" y="0" width="10" height="10" fill="#A000F0" />
                    <rect x="20" y="0" width="10" height="10" fill="#A000F0" />
                    <rect x="10" y="10" width="10" height="10" fill="#A000F0" />
                  </svg>
                </motion.div>
                <motion.div 
                  animate={{ y: [0, 50, 0], rotate: [0, -180, 0], x: [0, -30, 0] }}
                  transition={{ repeat: Infinity, duration: 25, ease: "linear", delay: 5 }}
                  className="absolute top-20 right-20 opacity-10"
                >
                  <svg width="40" height="60" viewBox="0 0 20 30">
                    <rect x="0" y="0" width="10" height="10" fill="#F0A000" />
                    <rect x="0" y="10" width="10" height="10" fill="#F0A000" />
                    <rect x="0" y="20" width="10" height="10" fill="#F0A000" />
                    <rect x="10" y="20" width="10" height="10" fill="#F0A000" />
                  </svg>
                </motion.div>
              </div>

              {/* User Badge - Fixed Top Right */}
              <div className="fixed top-8 right-8 z-50">
                <div className="flex items-center gap-3 bg-white/5 backdrop-blur-xl px-4 py-2 rounded-2xl border border-white/10 shadow-2xl group hover:bg-white/10 transition-all">
                  <div className="flex flex-col items-end">
                    <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.2em] leading-none mb-1">Player</span>
                    <span className="text-sm font-black text-white tracking-tight leading-none">{user?.nickname}</span>
                  </div>
                  <div className="w-px h-8 bg-white/10 mx-1" />
                  <button 
                    onClick={() => {
                      localStorage.removeItem('catris_nickname');
                      signOut(auth);
                      setUser(null);
                      setMode('login');
                    }}
                    className="p-2 hover:bg-red-500/20 rounded-xl transition-colors"
                    title="Logout"
                  >
                    <LogOut size={18} className="text-gray-400 group-hover:text-red-400 transition-colors" />
                  </button>
                </div>
              </div>

              <div className="text-center mb-12 relative">
                <motion.div 
                  initial={{ y: -20 }}
                  animate={{ y: 0 }}
                  transition={{ repeat: Infinity, duration: 2, repeatType: 'reverse' }}
                  className="inline-block p-4 bg-gradient-to-br from-[#00d4ff]/20 to-[#0078d4]/20 rounded-3xl border-2 border-[#00d4ff]/30 mb-6"
                >
                  <Gamepad2 size={64} className="text-[#00d4ff]" />
                </motion.div>
                <h1 className="text-7xl font-black tracking-tighter mb-2 bg-gradient-to-b from-white to-gray-500 bg-clip-text text-transparent drop-shadow-2xl">CATRIS</h1>
                <p className="text-gray-400 uppercase tracking-[0.3em] text-xs font-extrabold">The Ultimate Feline Puzzle</p>
              </div>

              <div className="flex flex-col gap-6 max-w-md w-full">
                <button 
                  onClick={() => setMode('single')}
                  className="group relative flex flex-col items-center gap-4 p-10 bg-[#16213e] hover:bg-[#1a2a4e] border-2 border-white/5 hover:border-[#00d4ff]/50 rounded-3xl transition-all hover:shadow-[0_0_40px_rgba(0,212,255,0.15)] overflow-hidden"
                >
                  <div className="p-4 bg-white/5 rounded-2xl group-hover:scale-110 transition-transform">
                    <User size={48} className="text-gray-300 group-hover:text-white transition-colors" />
                  </div>
                  <div className="text-center">
                    <h2 className="text-2xl font-black mb-1">싱글 플레이</h2>
                    <p className="text-sm text-gray-500">혼자서 기록에 도전하세요</p>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#00d4ff]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>

                {user?.email === 'poibos1@gmail.com' && (
                  <button 
                    onClick={() => setMode('admin')}
                    className="group relative flex items-center justify-center gap-4 p-6 bg-gradient-to-r from-[#16213e] to-[#1a2a4e] hover:from-[#1a2a4e] hover:to-[#243b6b] border-2 border-[#00d4ff]/20 hover:border-[#00d4ff]/50 rounded-3xl transition-all shadow-lg overflow-hidden"
                  >
                    <div className="p-3 bg-[#00d4ff]/10 rounded-xl group-hover:scale-110 transition-transform">
                      <ShieldCheck size={24} className="text-[#00d4ff]" />
                    </div>
                    <div className="text-left">
                      <h2 className="text-lg font-black text-white tracking-tight">ADMIN DASHBOARD</h2>
                      <p className="text-[10px] text-[#00d4ff] uppercase tracking-widest font-bold">System Management & Records</p>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-r from-[#00d4ff]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                )}
              </div>

              <div className="mt-16 text-gray-600 text-[10px] uppercase tracking-widest font-bold">
                Copyright 2026. 싱싱핏트 All right reserved.
              </div>
            </motion.div>
          )}

          {mode === 'admin' && (
            <motion.div key="admin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <AdminDashboard onBack={() => setMode('menu')} onShowEnding={() => setMode('ending')} />
            </motion.div>
          )}

          {mode === 'single' && (
            <motion.div key="single" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Tetris 
                playerName={user?.nickname} 
                userEmail={user?.email}
                isLocalMode={isLocalMode}
                onBack={() => setMode('menu')} 
                onShowEnding={() => setMode('ending')}
              />
            </motion.div>
          )}

          {mode === 'ending' && (
            <motion.div key="ending" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Ending onComplete={() => setMode('menu')} />
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Admin Quick Entry */}
      {user?.email === 'poibos1@gmail.com' && (
        <div className="fixed bottom-4 left-4 z-[9999]">
          <button 
            onClick={() => setMode('admin')}
            className="bg-black/80 backdrop-blur-md border border-[#00d4ff]/30 rounded-lg px-3 py-2 shadow-2xl hover:bg-[#00d4ff]/10 transition-all text-left"
          >
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#00d4ff] animate-pulse" />
              <span className="text-[10px] font-bold text-[#00d4ff] uppercase tracking-tighter">Admin Mode</span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
