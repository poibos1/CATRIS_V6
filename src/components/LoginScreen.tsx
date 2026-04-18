import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Loader2, Sparkles, ShieldCheck } from 'lucide-react';
import { auth, app } from '../firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged } from 'firebase/auth';
import { cn } from '../lib/utils';

interface LoginScreenProps {
  onLoginSuccess: (user: any, nickname: string, isLocalMode?: boolean) => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'user' | 'admin'>('user');
  const [adminUser, setAdminUser] = useState<any>(null);

  useEffect(() => {
    // Pre-fill nickname from localStorage
    const storedNickname = localStorage.getItem('catris_nickname');
    if (storedNickname) {
      setNickname(storedNickname);
    }

    // Check for existing session
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAdminUser(user);
    });

    return () => unsubscribe();
  }, []);

  const handleAdminLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Login Error:", err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError('로그인 팝업이 닫혔습니다. 다시 시도해주세요.');
      } else {
        setError(err.message || '로그인에 실패했습니다.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStartGame = () => {
    const trimmed = nickname.trim();
    
    // 별명 유효성 검사 (한글, 영문, 숫자 허용)
    const isValidNickname = /^[가-힣a-zA-Z0-9]+$/.test(trimmed);
    if (!isValidNickname) {
      setError('별명은 한글, 영문, 숫자만 사용 가능합니다.');
      return;
    }
    if (trimmed.length === 0 || trimmed.length > 5) {
      setError('별명은 1자 이상 5자 이하로 입력해주세요.');
      return;
    }

    setLoading(true);
    setError(null);

    if (view === 'admin' && adminUser) {
      // 관리자 모드 시작
      if (adminUser.email !== 'poibos1@gmail.com') {
        setError('관리자 권한이 없습니다.');
        setLoading(false);
        return;
      }
      onLoginSuccess({ uid: adminUser.uid, email: adminUser.email }, trimmed, true);
    } else {
      // 일반 유저는 인증 없이 바로 시작 (로컬 모드)
      const guestUid = 'guest-' + Math.random().toString(36).substr(2, 9);
      onLoginSuccess({ uid: guestUid, email: null }, trimmed, true);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#0a0a1a] flex items-center justify-center p-4 overflow-hidden relative">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00d4ff]/10 blur-[120px] rounded-full animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#ff0088]/10 blur-[120px] rounded-full animate-pulse delay-1000" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-[#16213e]/80 backdrop-blur-xl p-10 rounded-[2.5rem] border-2 border-white/10 shadow-[0_0_80px_rgba(0,0,0,0.5)] max-w-md w-full relative z-10 overflow-hidden"
      >
        {/* Hero Image */}
        <div className="absolute top-0 left-0 w-full h-56 overflow-hidden border-b border-white/10">
          <img 
            src="/catris-hero.png" 
            alt="Catris Hero"
            className="w-full h-full object-cover opacity-90 hover:opacity-100 transition-opacity duration-700"
            onError={(e) => {
              // Fallback if the uploaded image is not found or empty
              (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1573865668131-97427cc29026?auto=format&fit=crop&q=80&w=1000";
            }}
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16213e] via-transparent to-transparent" />
          
          {/* Floating Tetris Pieces */}
          <motion.div 
            animate={{ y: [0, -20, 0], rotate: [0, 90, 0], x: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
            className="absolute top-6 right-10 opacity-40"
          >
            {/* T-Piece */}
            <svg width="40" height="30" viewBox="0 0 30 20">
              <rect x="0" y="0" width="10" height="10" fill="#A000F0" stroke="#000" strokeWidth="0.5" />
              <rect x="10" y="0" width="10" height="10" fill="#A000F0" stroke="#000" strokeWidth="0.5" />
              <rect x="20" y="0" width="10" height="10" fill="#A000F0" stroke="#000" strokeWidth="0.5" />
              <rect x="10" y="10" width="10" height="10" fill="#A000F0" stroke="#000" strokeWidth="0.5" />
            </svg>
          </motion.div>

          <motion.div 
            animate={{ y: [0, 30, 0], rotate: [0, -45, 0], x: [0, -15, 0] }}
            transition={{ repeat: Infinity, duration: 10, ease: "easeInOut", delay: 1 }}
            className="absolute top-24 left-12 opacity-40"
          >
            {/* L-Piece */}
            <svg width="30" height="40" viewBox="0 0 20 30">
              <rect x="0" y="0" width="10" height="10" fill="#F0A000" stroke="#000" strokeWidth="0.5" />
              <rect x="0" y="10" width="10" height="10" fill="#F0A000" stroke="#000" strokeWidth="0.5" />
              <rect x="0" y="20" width="10" height="10" fill="#F0A000" stroke="#000" strokeWidth="0.5" />
              <rect x="10" y="20" width="10" height="10" fill="#F0A000" stroke="#000" strokeWidth="0.5" />
            </svg>
          </motion.div>

          <motion.div 
            animate={{ y: [0, 15, 0], rotate: [0, 180, 0] }}
            transition={{ repeat: Infinity, duration: 12, ease: "linear", delay: 2 }}
            className="absolute top-10 left-1/2 opacity-30"
          >
            {/* O-Piece */}
            <svg width="30" height="30" viewBox="0 0 20 20">
              <rect x="0" y="0" width="10" height="10" fill="#F0F000" stroke="#000" strokeWidth="0.5" />
              <rect x="10" y="0" width="10" height="10" fill="#F0F000" stroke="#000" strokeWidth="0.5" />
              <rect x="0" y="10" width="10" height="10" fill="#F0F000" stroke="#000" strokeWidth="0.5" />
              <rect x="10" y="10" width="10" height="10" fill="#F0F000" stroke="#000" strokeWidth="0.5" />
            </svg>
          </motion.div>

          <motion.div 
            animate={{ y: [0, -25, 0], rotate: [0, -90, 0], x: [0, 20, 0] }}
            transition={{ repeat: Infinity, duration: 15, ease: "easeInOut", delay: 3 }}
            className="absolute bottom-10 right-20 opacity-30"
          >
            {/* I-Piece */}
            <svg width="10" height="40" viewBox="0 0 10 40">
              <rect x="0" y="0" width="10" height="10" fill="#00F0F0" stroke="#000" strokeWidth="0.5" />
              <rect x="0" y="10" width="10" height="10" fill="#00F0F0" stroke="#000" strokeWidth="0.5" />
              <rect x="0" y="20" width="10" height="10" fill="#00F0F0" stroke="#000" strokeWidth="0.5" />
              <rect x="0" y="30" width="10" height="10" fill="#00F0F0" stroke="#000" strokeWidth="0.5" />
            </svg>
          </motion.div>
        </div>

        <div className="text-center mb-10 mt-48 relative">
          <h1 className="text-6xl font-black tracking-tighter mb-2 bg-gradient-to-b from-white to-gray-500 bg-clip-text text-transparent drop-shadow-2xl">CATRIS</h1>
          <p className="text-gray-400 uppercase tracking-[0.3em] text-xs font-extrabold leading-relaxed">
            The Ultimate Feline Puzzle
          </p>
          {view === 'admin' && (
            <p className="text-[#00d4ff] text-[10px] font-bold mt-2 uppercase tracking-widest">Administrator Mode</p>
          )}
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] text-gray-400 uppercase tracking-widest ml-1">
              {view === 'admin' ? '관리자 별명 입력' : '별명 입력 (한글 5자 이내)'}
            </label>
            <input 
              type="text" 
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={view === 'admin' ? '관리자 닉네임' : '한글 별명을 입력하세요'}
              maxLength={5}
              autoFocus
              disabled={loading}
              className="w-full bg-[#0a0a1a] border-2 border-white/5 rounded-2xl px-5 py-4 text-white focus:border-[#00d4ff] outline-none transition-all placeholder:text-gray-700 text-center text-xl font-bold disabled:opacity-50"
            />
          </div>

          {view === 'admin' ? (
            <div className="space-y-4">
              {adminUser ? (
                <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-2xl text-center">
                  <p className="text-xs text-green-500 font-bold mb-2">인증 완료: {adminUser.email}</p>
                  <button 
                    onClick={handleStartGame}
                    className="w-full py-4 bg-gradient-to-r from-[#00d4ff] to-[#0078d4] text-white rounded-2xl font-black text-lg tracking-widest transition-all active:scale-95"
                  >
                    관리자 모드 시작
                  </button>
                </div>
              ) : (
                <button 
                  onClick={handleAdminLogin}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-3 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-sm font-bold border border-white/10 transition-all active:scale-95"
                >
                  {loading ? <Loader2 className="animate-spin" /> : (
                    <>
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path
                          fill="currentColor"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="currentColor"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="currentColor"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                        />
                        <path
                          fill="currentColor"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      Google 관리자 인증
                    </>
                  )}
                </button>
              )}
            </div>
          ) : (
            <button 
              onClick={handleStartGame}
              disabled={loading || !nickname.trim()}
              className="w-full py-4 bg-gradient-to-r from-[#00d4ff] to-[#0078d4] text-white rounded-2xl font-black text-lg tracking-widest hover:shadow-[0_0_30px_rgba(0,212,255,0.3)] disabled:opacity-50 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" /> : '게임 시작'}
            </button>
          )}

          <div className="pt-4 flex justify-center">
            {view === 'user' ? (
              <button 
                onClick={() => setView('admin')}
                className="text-[9px] text-gray-600 hover:text-gray-400 uppercase tracking-widest transition-colors flex items-center gap-1"
              >
                <ShieldCheck size={10} /> Admin Mode
              </button>
            ) : (
              <button 
                onClick={() => setView('user')}
                className="text-[9px] text-gray-600 hover:text-gray-400 uppercase tracking-widest transition-colors"
              >
                일반 모드로 돌아가기
              </button>
            )}
          </div>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-6 p-4 rounded-xl border bg-red-500/10 border-red-500/20"
          >
            <p className="text-[10px] font-bold text-center leading-relaxed text-red-500">
              {error}
            </p>
          </motion.div>
        )}

        <div className="mt-8 text-center text-gray-600 text-[9px] font-bold uppercase tracking-widest">
          Copyright 2026. 싱싱핏트 All right reserved.
        </div>
      </motion.div>
    </div>
  );
};

export default LoginScreen;
