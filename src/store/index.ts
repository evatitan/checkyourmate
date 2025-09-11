// CheckYourMate State Store - Zustand with relationship-aware logic
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { partnerNotifications } from '../lib/partner-notifications';
import type { 
  ExtensionState, 
  SessionTime, 
  DailyUsage, 
  AppSettings, 
  UserProfile, 
  PartnerSettings,
  WarningMessage,
  CircumventionAttempt
} from '../types';

// Default settings based on research of what actually works
const defaultUserProfile: UserProfile = {
  currentRating: 1200,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  language: 'en',
  relationshipMode: false,
  dailyLimit: 120, // 2 hours - reasonable starting point
  weeklyLimit: 600, // 10 hours per week
  preferredWarningStyle: 'humorous'
};

const defaultPartnerSettings: PartnerSettings = {
  enabled: false,
  shareStats: false,
  notifyOnExcess: false,
  allowLimitApproval: false,
  weeklyReports: false,
  warnings: {
    enabled: true,
    frequency: "daily",
  },
  privacy: {
    localStorageOnly: true,
    analyticsEnabled: false,
  },
  notifications: {
    enabled: false,
    webhookUrl: '',
    service: 'custom',
    format: 'json',
  },
};

const defaultSettings: AppSettings = {
  user: defaultUserProfile,
  partner: defaultPartnerSettings,
  warnings: {
    enabled: true,
    frequency: 'progressive',
    customMessages: []
  },
  blocks: {
    hardBlock: true,
    gracePeriod: 5,
    antiCircumvention: true,
    bypassRequiresParagraph: true
  },
  privacy: {
    localStorageOnly: true,
    analyticsEnabled: false,
    shareAnonymousUsage: false
  }
};

const defaultDailyUsage: DailyUsage = {
  date: new Date().toISOString().split('T')[0],
  sessions: [],
  totalMinutes: 0,
  gamesPlayed: 0,
  longestSession: 0
};

interface CheckYourMateStore extends ExtensionState {
  // Core session management
  startSession: (url: string, gameType: SessionTime['gameType']) => void;
  endSession: () => void;
  updateCurrentSession: (updates: Partial<SessionTime>) => void;
  
  // Usage tracking
  getTodayUsage: () => DailyUsage;
  updateDailyUsage: (usage: Partial<DailyUsage>) => void;
  
  // Settings management
  updateUserProfile: (updates: Partial<UserProfile>) => void;
  updatePartnerSettings: (updates: Partial<PartnerSettings>) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  
  // Warning system
  addWarning: (warning: WarningMessage) => void;
  clearWarnings: () => void;
  getRecentWarnings: () => WarningMessage[];
  
  // Anti-circumvention
  recordCircumventionAttempt: (attempt: CircumventionAttempt) => void;
  getCircumventionCount: () => number;
  resetCircumventionCounter: () => void;
  
  // Relationship features
  enablePartnerMode: (partnerName: string) => void;
  disablePartnerMode: () => void;
  requestLimitChange: (newLimit: number, type: 'daily' | 'weekly') => Promise<boolean>;
  
  // Data management
  exportData: () => ExtensionState;
  importData: (data: Partial<ExtensionState>) => void;
  resetToDefaults: () => void;
}

export const useCheckYourMateStore = create<CheckYourMateStore>()(
  persist(
    (set, get) => ({
      // Initial state
      isActive: true,
      currentSession: undefined,
      todayUsage: defaultDailyUsage,
      settings: defaultSettings,
      warningHistory: [],
      lastWarningTime: 0,
      circumventionAttempts: 0,

      // Session management
      startSession: (url: string, gameType: SessionTime['gameType']) => {
        const now = Date.now();
        const newSession: SessionTime = {
          startTime: now,
          duration: 0,
          url,
          gameType
        };
        
        set((state) => ({
          currentSession: newSession,
          todayUsage: {
            ...state.todayUsage,
            sessions: [...state.todayUsage.sessions, newSession]
          }
        }));
      },

      endSession: () => {
        const state = get();
        if (!state.currentSession) return;

        const now = Date.now();
        const duration = Math.round((now - state.currentSession.startTime) / (1000 * 60));
        const newTotalMinutes = state.todayUsage.totalMinutes + duration;
        
        set((prevState) => ({
          currentSession: undefined,
          todayUsage: {
            ...prevState.todayUsage,
            totalMinutes: newTotalMinutes,
            longestSession: Math.max(prevState.todayUsage.longestSession, duration),
            sessions: prevState.todayUsage.sessions.map((session, index) => 
              index === prevState.todayUsage.sessions.length - 1
                ? { ...session, endTime: now, duration }
                : session
            )
          }
        }));

        // Check for limit exceeded and send notification if enabled
        const updatedState = get();
        const dailyLimit = updatedState.settings.user.dailyLimit;
        const weeklyLimit = updatedState.settings.user.weeklyLimit;
        
        if (updatedState.settings.partner.enabled && updatedState.settings.partner.notifications?.enabled) {
          // Check daily limit
          if (newTotalMinutes > dailyLimit && (newTotalMinutes - duration) <= dailyLimit) {
            // Just exceeded daily limit
            partnerNotifications.notifyLimitExceeded(
              updatedState.settings.partner,
              updatedState.settings.user,
              updatedState.todayUsage,
              'daily'
            );
          }
          
          // TODO: Add weekly limit check (would need to track weekly usage)
        }
      },

      updateCurrentSession: (updates: Partial<SessionTime>) => {
        set((state) => ({
          currentSession: state.currentSession 
            ? { ...state.currentSession, ...updates }
            : undefined
        }));
      },

      // Usage tracking
      getTodayUsage: () => {
        const state = get();
        const today = new Date().toISOString().split('T')[0];
        
        if (state.todayUsage.date !== today) {
          // New day, reset usage
          const newDailyUsage: DailyUsage = {
            date: today,
            sessions: [],
            totalMinutes: 0,
            gamesPlayed: 0,
            longestSession: 0
          };
          
          set({ todayUsage: newDailyUsage });
          return newDailyUsage;
        }
        
        return state.todayUsage;
      },

      updateDailyUsage: (updates: Partial<DailyUsage>) => {
        set((state) => ({
          todayUsage: { ...state.todayUsage, ...updates }
        }));
      },

      // Settings management
      updateUserProfile: (updates: Partial<UserProfile>) => {
        set((state) => ({
          settings: {
            ...state.settings,
            user: { ...state.settings.user, ...updates }
          }
        }));
      },

      updatePartnerSettings: (updates: Partial<PartnerSettings>) => {
        set((state) => ({
          settings: {
            ...state.settings,
            partner: { ...state.settings.partner, ...updates }
          }
        }));
      },

      updateSettings: (updates: Partial<AppSettings>) => {
        set((state) => ({
          settings: { ...state.settings, ...updates }
        }));
      },

      // Warning system
      addWarning: (warning: WarningMessage) => {
        const now = Date.now();
        set((state) => ({
          warningHistory: [...state.warningHistory, warning],
          lastWarningTime: now
        }));
      },

      clearWarnings: () => {
        set({ warningHistory: [], lastWarningTime: 0 });
      },

      getRecentWarnings: () => {
        const state = get();
        const oneHourAgo = Date.now() - (60 * 60 * 1000);
        return state.warningHistory.filter(w => 
          parseInt(w.id) > oneHourAgo
        );
      },

      // Anti-circumvention
      recordCircumventionAttempt: (attempt: CircumventionAttempt) => {
        set((state) => ({
          circumventionAttempts: state.circumventionAttempts + 1
        }));
      },

      getCircumventionCount: () => {
        return get().circumventionAttempts;
      },

      resetCircumventionCounter: () => {
        set({ circumventionAttempts: 0 });
      },

      // Relationship features
      enablePartnerMode: (partnerName: string) => {
        set((state) => ({
          settings: {
            ...state.settings,
            user: { ...state.settings.user, partnerName, relationshipMode: true },
            partner: { ...state.settings.partner, enabled: true }
          }
        }));
      },

      disablePartnerMode: () => {
        set((state) => ({
          settings: {
            ...state.settings,
            user: { ...state.settings.user, relationshipMode: false },
            partner: { ...defaultPartnerSettings }
          }
        }));
      },

      requestLimitChange: async (newLimit: number, type: 'daily' | 'weekly') => {
        const state = get();
        const circumventionCount = state.circumventionAttempts;
        
        // Send notification about setting change request if enabled
        if (state.settings.partner.enabled && state.settings.partner.notifications?.enabled) {
          await partnerNotifications.notifySettingChange(
            state.settings.partner,
            state.settings.user,
            type,
            newLimit
          );
        }
        
        // Implement progressive friction
        if (circumventionCount > 2 && state.settings.partner.enabled) {
          // Require partner approval for frequent changes
          return false;
        }
        
        // Update the limit
        const limitKey = type === 'daily' ? 'dailyLimit' : 'weeklyLimit';
        set((prevState) => ({
          settings: {
            ...prevState.settings,
            user: {
              ...prevState.settings.user,
              [limitKey]: newLimit
            }
          }
        }));
        
        return true;
      },

      // Data management
      exportData: () => {
        return get();
      },

      importData: (data: Partial<ExtensionState>) => {
        set((state) => ({ ...state, ...data }));
      },

      resetToDefaults: () => {
        set({
          isActive: true,
          currentSession: undefined,
          todayUsage: defaultDailyUsage,
          settings: defaultSettings,
          warningHistory: [],
          lastWarningTime: 0,
          circumventionAttempts: 0
        });
      }
    }),
    {
      name: 'checkyourmate-storage',
      storage: createJSONStorage(() => ({
        getItem: async (name: string) => {
          const result = await chrome.storage.local.get(name);
          return result[name] || null;
        },
        setItem: async (name: string, value: string) => {
          await chrome.storage.local.set({ [name]: value });
        },
        removeItem: async (name: string) => {
          await chrome.storage.local.remove(name);
        }
      })),
      partialize: (state) => ({
        settings: state.settings,
        todayUsage: state.todayUsage,
        warningHistory: state.warningHistory.slice(-50), // Keep last 50 warnings
        circumventionAttempts: state.circumventionAttempts
      })
    }
  )
);
