import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, Trash2, ArrowLeft, Loader2, Users, ShieldCheck, 
  Search, LayoutDashboard, Database, 
  CheckCircle2, XCircle, Edit3, Save, X,
  Activity, Server, Lock, RefreshCw, Zap, Terminal
} from 'lucide-react';
import { leaderboardService } from '../services/leaderboardService';
import { auth } from '../firebase';
import { LeaderboardEntry } from '../types';
import { cn } from '../lib/utils';

interface AdminDashboardProps {
  onBack: () => void;
  onShowEnding?: () => void;
}

type Tab = 'dashboard' | 'leaderboard';

interface HealthStatus {
  status: 'online' | 'offline' | 'warning';
  latency: number;
  timestamp: string;
  error?: string;
}

interface SystemLog {
  id: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  source: string;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onBack, onShowEnding }) => {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<{ name: string; score: number }>({ name: '', score: 0 });
  const [logs, setLogs] = useState<SystemLog[]>([
    { id: '1', timestamp: new Date().toISOString(), type: 'info', message: 'Admin session initialized.', source: 'Auth' },
    { id: '2', timestamp: new Date().toISOString(), type: 'success', message: 'Local database verified.', source: 'LocalStorage' },
  ]);
  
  // Health State
  const [health, setHealth] = useState<HealthStatus>({
    status: 'online',
    latency: 0,
    timestamp: new Date().toISOString()
  });
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);

  const addLog = useCallback((type: SystemLog['type'], message: string, source: string) => {
    setLogs(prev => [{
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      type,
      message,
      source
    }, ...prev].slice(0, 50));
  }, []);

  const runHealthCheck = useCallback(async () => {
    setIsCheckingHealth(true);
    const result = await leaderboardService.checkHealth();
    setHealth(result);
    setIsCheckingHealth(false);
    addLog(result.status === 'online' ? 'success' : 'error', `Health check completed: ${result.status}`, 'System');
  }, [addLog]);

  useEffect(() => {
    const unsubscribeLB = leaderboardService.subscribeGlobal((lb) => {
      setLeaderboard(lb);
      setLoading(false);
    }, 200);

    runHealthCheck();
    const healthInterval = setInterval(runHealthCheck, 30000); // Check every 30s

    return () => {
      unsubscribeLB();
      clearInterval(healthInterval);
    };
  }, [runHealthCheck]);

  const filteredLeaderboard = useMemo(() => {
    return leaderboard.filter(entry => 
      entry.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [leaderboard, searchQuery]);

  const handleReset = async () => {
    setIsResetting(true);
    addLog('info', 'Starting global leaderboard reset...', 'Admin');
    try {
      await leaderboardService.clearGlobal();
      setShowConfirmReset(false);
      addLog('success', 'Leaderboard cleared successfully.', 'Admin');
      alert('모든 랭킹 데이터가 초기화되었습니다.');
    } catch (e) {
      console.error(e);
      addLog('error', `Reset failed: ${e}`, 'Admin');
      alert(`초기화 실패: ${e}`);
    } finally {
      setIsResetting(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!window.confirm('이 기록을 삭제하시겠습니까?')) return;
    try {
      await leaderboardService.deleteEntry(id);
      addLog('warning', `Deleted entry ${id}`, 'Admin');
    } catch (e) {
      console.error(e);
    }
  };

  const startEditing = (entry: LeaderboardEntry) => {
    if (!entry.id) return;
    setEditingId(entry.id);
    setEditValue({ name: entry.name, score: entry.score });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    try {
      await leaderboardService.updateEntry(editingId, editValue);
      setEditingId(null);
      addLog('success', `Updated entry ${editingId}`, 'Admin');
    } catch (e) {
      console.error(e);
    }
  };

  const stats = useMemo(() => {
    const totalScore = leaderboard.reduce((sum, e) => sum + e.score, 0);
    const avgScore = leaderboard.length > 0 ? Math.round(totalScore / leaderboard.length) : 0;
    return {
      totalPlayers: leaderboard.length,
      topScore: leaderboard[0]?.score || 0,
      avgScore
    };
  }, [leaderboard]);

  return (
    <div className="min-h-screen bg-[#0a0a1a] flex text-white font-sans overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 bg-[#16213e] border-r border-white/5 flex flex-col p-6 gap-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#00d4ff]/20 rounded-xl">
            <ShieldCheck size={24} className="text-[#00d4ff]" />
          </div>
          <h1 className="text-xl font-black tracking-tighter">ADMIN</h1>
        </div>

        <nav className="flex flex-col gap-2">
          <SidebarItem 
            icon={<LayoutDashboard size={18} />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={<Database size={18} />} 
            label="Leaderboard" 
            active={activeTab === 'leaderboard'} 
            onClick={() => setActiveTab('leaderboard')} 
          />
        </nav>

        <div className="mt-auto space-y-4">
          <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase font-bold text-gray-500">System Health</span>
              <div className={cn("w-2 h-2 rounded-full", health.status === 'online' ? 'bg-green-500' : 'bg-red-500')} />
            </div>
            <p className="text-xs font-mono text-[#00d4ff]">{health.latency}ms latency</p>
          </div>
          <button 
            onClick={onShowEnding}
            className="w-full flex items-center gap-3 p-4 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl font-black text-sm transition-all active:scale-95 shadow-lg shadow-purple-500/20"
          >
            <Zap size={18} /> VIEW ENDING
          </button>
          <button 
            onClick={onBack}
            className="w-full flex items-center gap-3 p-4 bg-[#00d4ff] hover:bg-[#00b8e6] text-black rounded-2xl font-black text-sm transition-all active:scale-95 shadow-lg shadow-[#00d4ff]/20"
          >
            <ArrowLeft size={18} /> RETURN TO GAME
          </button>
          <button 
            onClick={onBack}
            className="w-full flex items-center gap-3 p-4 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 transition-all active:scale-95 text-sm font-bold"
          >
            <XCircle size={18} /> Exit Admin
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-10">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <header className="flex items-center justify-between">
                <div>
                  <h2 className="text-4xl font-black tracking-tighter mb-2 uppercase">System Overview</h2>
                  <p className="text-gray-500 text-sm font-medium uppercase tracking-widest">Local performance metrics</p>
                </div>
                <button 
                  onClick={runHealthCheck}
                  disabled={isCheckingHealth}
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 text-xs font-bold transition-all"
                >
                  <RefreshCw size={14} className={cn(isCheckingHealth && "animate-spin")} />
                  Refresh Status
                </button>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <StatCard icon={<Users />} label="Total Players" value={stats.totalPlayers} color="text-blue-400" />
                <StatCard icon={<Trophy />} label="Top Score" value={stats.topScore.toLocaleString()} color="text-yellow-400" />
                <StatCard icon={<Activity />} label="Avg Score" value={stats.avgScore.toLocaleString()} color="text-green-400" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#16213e] p-8 rounded-[2.5rem] border border-white/5">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-black flex items-center gap-2">
                      <Server size={20} className="text-[#00d4ff]" /> LOCAL STORAGE MONITOR
                    </h3>
                    <span className="text-[10px] text-gray-500 font-mono">Last Check: {new Date(health.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="space-y-4">
                    <StatusItem 
                      label="Local Storage" 
                      status="online" 
                      message="Available" 
                      icon={<Database size={14} />}
                    />
                    <StatusItem 
                      label="Ranking System" 
                      status="online" 
                      message="Local Only" 
                      icon={<ShieldCheck size={14} />}
                    />
                    <StatusItem 
                      label="Auth Provider" 
                      status={auth.currentUser ? 'online' : 'offline'} 
                      message={auth.currentUser ? 'Logged In' : 'Guest'} 
                      icon={<Lock size={14} />}
                    />
                  </div>
                </div>

                <div className="bg-[#16213e] p-8 rounded-[2.5rem] border border-white/5 flex flex-col">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-black flex items-center gap-2">
                      <Terminal size={20} className="text-purple-400" /> SYSTEM LOGS
                    </h3>
                    <button 
                      onClick={() => setLogs([])}
                      className="text-[10px] text-gray-500 hover:text-white uppercase tracking-widest font-bold"
                    >
                      Clear Logs
                    </button>
                  </div>
                  <div className="flex-1 bg-black/30 rounded-2xl p-4 font-mono text-[10px] space-y-2 overflow-y-auto max-h-[300px] scrollbar-thin scrollbar-thumb-white/10">
                    {logs.length === 0 ? (
                      <p className="text-gray-600 italic">No logs recorded in this session.</p>
                    ) : (
                      logs.map(log => (
                        <LogEntry key={log.id} log={log} />
                      ))
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'leaderboard' && (
            <motion.div 
              key="leaderboard"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <header className="flex items-center justify-between">
                <div>
                  <h2 className="text-4xl font-black tracking-tighter mb-2 uppercase">Leaderboard Management</h2>
                  <p className="text-gray-500 text-sm font-medium uppercase tracking-widest">Edit or remove player records (Local Storage)</p>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setShowConfirmReset(true)}
                    className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl text-xs font-bold transition-all"
                  >
                    Purge All Data
                  </button>
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                    <input 
                      type="text" 
                      placeholder="Search players..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-12 pr-6 py-3 bg-[#16213e] border border-white/10 rounded-2xl focus:outline-none focus:border-[#00d4ff] transition-all w-64"
                    />
                  </div>
                </div>
              </header>

              {showConfirmReset && (
                <motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-6 bg-red-500/5 border border-red-500/20 rounded-3xl flex items-center justify-between"
                >
                  <p className="text-sm text-red-400 font-bold">
                    정말로 모든 랭킹 데이터를 초기화하시겠습니까? 이 작업은 복구가 불가능합니다.
                  </p>
                  <div className="flex gap-3">
                    <button 
                      onClick={handleReset}
                      disabled={isResetting}
                      className="px-6 py-2 bg-red-600 hover:bg-red-700 rounded-xl font-black text-xs transition-all"
                    >
                      {isResetting ? 'RESETTING...' : 'CONFIRM RESET'}
                    </button>
                    <button 
                      onClick={() => setShowConfirmReset(false)}
                      className="px-6 py-2 bg-white/5 hover:bg-white/10 rounded-xl font-bold text-xs transition-all"
                    >
                      CANCEL
                    </button>
                  </div>
                </motion.div>
              )}

              <div className="bg-[#16213e] rounded-[2.5rem] border border-white/5 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-white/5 text-[10px] uppercase tracking-[0.2em] font-black text-gray-500">
                        <th className="p-6">Rank</th>
                        <th className="p-6">Player</th>
                        <th className="p-6">Score</th>
                        <th className="p-6">Level</th>
                        <th className="p-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {loading ? (
                        <tr>
                          <td colSpan={5} className="p-20 text-center">
                            <Loader2 className="animate-spin mx-auto mb-4 text-[#00d4ff]" size={32} />
                            <p className="text-xs text-gray-500 uppercase tracking-widest">Syncing Data...</p>
                          </td>
                        </tr>
                      ) : filteredLeaderboard.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-20 text-center text-gray-500 italic">
                            No records found matching your search.
                          </td>
                        </tr>
                      ) : (
                        filteredLeaderboard.map((entry, idx) => (
                          <tr key={entry.id || idx} className="hover:bg-white/5 transition-colors group">
                            <td className="p-6">
                              <span className={cn(
                                "w-8 h-8 flex items-center justify-center rounded-lg font-black text-xs",
                                idx === 0 ? "bg-[#ffd700] text-black" : 
                                idx === 1 ? "bg-[#c0c0c0] text-black" :
                                idx === 2 ? "bg-[#cd7f32] text-black" : "bg-white/10 text-gray-400"
                              )}>
                                {idx + 1}
                              </span>
                            </td>
                            <td className="p-6">
                              {editingId === entry.id ? (
                                <input 
                                  type="text" 
                                  value={editValue.name}
                                  onChange={(e) => setEditValue({ ...editValue, name: e.target.value })}
                                  className="bg-black/30 border border-white/20 rounded-lg px-2 py-1 text-sm focus:outline-none focus:border-[#00d4ff]"
                                />
                              ) : (
                                <p className="font-bold">{entry.name}</p>
                              )}
                            </td>
                            <td className="p-6">
                              {editingId === entry.id ? (
                                <input 
                                  type="number" 
                                  value={editValue.score}
                                  onChange={(e) => setEditValue({ ...editValue, score: parseInt(e.target.value) || 0 })}
                                  className="bg-black/30 border border-white/20 rounded-lg px-2 py-1 text-sm focus:outline-none focus:border-[#00d4ff]"
                                />
                              ) : (
                                <p className="font-black text-[#00d4ff]">{entry.score.toLocaleString()}</p>
                              )}
                            </td>
                            <td className="p-6 text-gray-500 font-medium">Level {entry.level || 1}</td>
                            <td className="p-6 text-right">
                              <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                {editingId === entry.id ? (
                                  <>
                                    <button onClick={saveEdit} className="p-2 bg-green-500/20 text-green-500 rounded-lg hover:bg-green-500/30">
                                      <Save size={16} />
                                    </button>
                                    <button onClick={() => setEditingId(null)} className="p-2 bg-gray-500/20 text-gray-500 rounded-lg hover:bg-gray-500/30">
                                      <X size={16} />
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button onClick={() => startEditing(entry)} className="p-2 bg-blue-500/20 text-blue-500 rounded-lg hover:bg-blue-500/30">
                                      <Edit3 size={16} />
                                    </button>
                                    <button onClick={() => entry.id && handleDeleteEntry(entry.id)} className="p-2 bg-red-500/20 text-red-500 rounded-lg hover:bg-red-500/30">
                                      <Trash2 size={16} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const SidebarItem: React.FC<{ icon: React.ReactNode; label: string; active: boolean; onClick: () => void }> = ({ 
  icon, label, active, onClick 
}) => (
  <button 
    onClick={onClick}
    className={cn(
      "flex items-center gap-4 p-4 rounded-2xl transition-all font-bold text-sm",
      active ? "bg-[#00d4ff] text-black shadow-[0_0_20px_rgba(0,212,255,0.3)]" : "text-gray-400 hover:bg-white/5"
    )}
  >
    {icon}
    {label}
  </button>
);

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: string | number; color: string }> = ({ 
  icon, label, value, color 
}) => (
  <div className="bg-[#16213e] p-6 rounded-[2rem] border border-white/5">
    <div className="flex items-center gap-3 mb-4">
      <div className={cn("p-2 bg-white/5 rounded-lg", color)}>
        {icon}
      </div>
      <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{label}</h3>
    </div>
    <p className="text-3xl font-black tracking-tighter">{value}</p>
  </div>
);

const StatusItem: React.FC<{ label: string; status: 'online' | 'offline' | 'warning'; message?: string; icon: React.ReactNode }> = ({ 
  label, status, message, icon 
}) => (
  <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
    <div className="flex items-center gap-3">
      <div className={cn("p-2 rounded-lg", 
        status === 'online' ? 'bg-green-500/10 text-green-500' : 
        status === 'warning' ? 'bg-yellow-500/10 text-yellow-500' : 'bg-red-500/10 text-red-500'
      )}>
        {icon}
      </div>
      <span className="text-sm font-bold text-gray-400">{label}</span>
    </div>
    <div className="flex items-center gap-2">
      <span className={cn("text-xs font-black uppercase tracking-widest",
        status === 'online' ? 'text-green-500' : 
        status === 'warning' ? 'text-yellow-500' : 'text-red-500'
      )}>
        {message || status}
      </span>
      {status === 'online' && <CheckCircle2 size={16} className="text-green-500" />}
      {status === 'offline' && <XCircle size={16} className="text-red-500" />}
    </div>
  </div>
);

const LogEntry: React.FC<{ log: SystemLog }> = ({ log }) => (
  <div className="flex gap-3 py-1 border-b border-white/5 last:border-0">
    <span className="text-gray-600 shrink-0">{new Date(log.timestamp).toLocaleTimeString()}</span>
    <span className={cn(
      "font-bold shrink-0 w-16",
      log.type === 'info' ? 'text-blue-400' : 
      log.type === 'success' ? 'text-green-400' : 
      log.type === 'warning' ? 'text-yellow-400' : 'text-red-400'
    )}>
      [{log.type.toUpperCase()}]
    </span>
    <span className="text-gray-500 shrink-0 w-20">[{log.source}]</span>
    <span className="text-gray-300">{log.message}</span>
  </div>
);

export default AdminDashboard;
