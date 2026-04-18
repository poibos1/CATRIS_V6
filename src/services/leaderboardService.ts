import { LeaderboardEntry } from "../types";

export interface MaintenanceConfig {
  enabled: boolean;
  message?: string;
  estimatedEndTime?: string;
  type: 'full' | 'read-only' | 'scheduled';
  updatedAt?: any;
  updatedBy?: string;
}

const LOCAL_STORAGE_KEY = 'catris_local_leaderboard';

// Local Storage based Leaderboard Service (No Server Required)
export const leaderboardService = {
  // Mock health check for local mode
  async checkHealth() {
    return {
      success: true,
      status: 'online' as const,
      latency: 0,
      timestamp: new Date().toISOString(),
      firebase: {
        initialized: true,
        db: true,
        auth: true,
        admin: true
      }
    };
  },

  async addGlobal(name: string, score: number, level: number) {
    try {
      const entries = await this.fetchGlobal(10); // Strictly top 10
      const newEntry: LeaderboardEntry = {
        id: Math.random().toString(36).substr(2, 9),
        name,
        score,
        level,
        created_at: new Date().toISOString()
      };
      
      const updatedEntries = [...entries, newEntry]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10); // Strictly top 10
        
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedEntries));
      
      // Trigger a storage event for other tabs/components
      window.dispatchEvent(new Event('storage'));
      
      return newEntry.id;
    } catch (e) {
      console.error("Local Add Error:", e);
      throw e;
    }
  },

  async fetchGlobal(limitCount: number = 10) {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      const entries: LeaderboardEntry[] = stored ? JSON.parse(stored) : [];
      return entries.slice(0, limitCount);
    } catch (e) {
      console.error("Local Fetch Error:", e);
      return [];
    }
  },

  // Real-time updates via storage event listener
  subscribeGlobal(callback: (lb: LeaderboardEntry[]) => void, limitCount: number = 10) {
    const update = async () => {
      const entries = await this.fetchGlobal(limitCount);
      callback(entries);
    };

    update(); // Initial load
    
    const handleStorage = (e: Event) => {
      // Listen for local changes or cross-tab changes
      update();
    };

    window.addEventListener('storage', handleStorage);
    // Also poll occasionally as a fallback
    const interval = setInterval(update, 5000);
    
    return () => {
      window.removeEventListener('storage', handleStorage);
      clearInterval(interval);
    };
  },

  async fetchMaintenance() {
    return { enabled: false, type: 'full' } as MaintenanceConfig;
  },

  subscribeMaintenance(callback: (config: MaintenanceConfig) => void) {
    callback({ enabled: false, type: 'full' });
    return () => {};
  },

  async testConnection() {
    return this.checkHealth();
  },

  getRankAndMessage(score: number, lb: LeaderboardEntry[]) {
    if (score === 0) return { rank: -1, msg: '' };
    let rank = 1;
    for (let i = 0; i < lb.length; i++) {
      if (score > lb[i].score) break;
      rank++;
    }
    if (rank > 10) return { rank: -1, msg: '' };
    const msgs = ['신기록!', '조금만 더', '그래도 메달', '아깝..', '분발해', '나쁘지 않음', '괜찮아', '노력중', '거의다옴', '턱걸이'];
    return { rank, msg: msgs[Math.min(rank - 1, msgs.length - 1)] };
  },

  // Admin methods (Now managing local data)
  async clearGlobal() {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    window.dispatchEvent(new Event('storage'));
  },

  async deleteEntry(id: string) {
    const entries = await this.fetchGlobal(10);
    const filtered = entries.filter(e => e.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filtered));
    window.dispatchEvent(new Event('storage'));
  },

  async updateEntry(id: string, data: Partial<LeaderboardEntry>) {
    const entries = await this.fetchGlobal(10);
    const updated = entries.map(e => e.id === id ? { ...e, ...data } : e);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
  },

  async setMaintenanceMode(config: MaintenanceConfig) {
    console.log("Maintenance mode not supported in local-only mode.");
  }
};
