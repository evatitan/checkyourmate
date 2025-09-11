// CheckYourMate Core Types
// Based on real relationship dynamics and chess addiction patterns

export interface SessionTime {
  startTime: number;
  endTime?: number;
  duration: number; // in minutes
  url: string;
  gameType: 'blitz' | 'rapid' | 'bullet' | 'daily' | 'puzzle' | 'analysis';
}

export interface DailyUsage {
  date: string; // YYYY-MM-DD
  sessions: SessionTime[];
  totalMinutes: number;
  gamesPlayed: number;
  longestSession: number;
}

export interface WeeklyStats {
  weekStart: string; // YYYY-MM-DD
  dailyUsage: DailyUsage[];
  totalMinutes: number;
  averageDaily: number;
  peakDay: string;
  timePattern: 'morning' | 'afternoon' | 'evening' | 'night' | 'mixed';
}

export type WarningLevel = "normal" | "gentle-nudge" | "relationship-reminder" | "final-warning" | "blocked";

export interface WarningMessage {
  id: string;
  level: WarningLevel;
  title: string;
  message: string;
  emoji: string;
  culturalContext?: 'international' | 'chinese' | 'european';
  relationshipFocus: boolean;
}

export interface UserProfile {
  name?: string;
  partnerName?: string;
  currentRating: number;
  timeZone: string;
  language: 'en' | 'zh' | 'es' | 'fr' | 'de';
  relationshipMode: boolean; // Partner accountability enabled
  dailyLimit: number; // in minutes
  weeklyLimit: number; // in minutes
  preferredWarningStyle: 'humorous' | 'direct' | 'empathetic';
}

export interface PartnerSettings {
  enabled: boolean;
  shareStats: boolean;
  notifyOnExcess: boolean;
  allowLimitApproval: boolean;
  weeklyReports: boolean;
  warnings: {
    enabled: boolean;
    frequency: "immediate" | "daily" | "weekly";
  };
  privacy: {
    localStorageOnly: boolean;
    analyticsEnabled: boolean;
  };
  notifications: {
    enabled: boolean;
    webhookUrl: string;
    service: 'discord' | 'slack' | 'telegram' | 'custom' | 'email';
    format: 'json' | 'text';
  };
}

export interface AppSettings {
  user: UserProfile;
  partner: PartnerSettings;
  warnings: {
    enabled: boolean;
    frequency: 'every-hour' | 'at-limits' | 'progressive';
    customMessages: WarningMessage[];
  };
  blocks: {
    hardBlock: boolean;
    gracePeriod: number; // minutes after limit
    antiCircumvention: boolean;
    bypassRequiresParagraph: boolean;
  };
  privacy: {
    localStorageOnly: boolean;
    analyticsEnabled: boolean;
    shareAnonymousUsage: boolean;
  };
}

export interface ExtensionState {
  isActive: boolean;
  currentSession?: SessionTime;
  todayUsage: DailyUsage;
  settings: AppSettings;
  warningHistory: WarningMessage[];
  lastWarningTime: number;
  circumventionAttempts: number;
}

// Anti-circumvention types
export interface CircumventionAttempt {
  timestamp: number;
  type: 'settings-change' | 'limit-increase' | 'disable-extension' | 'clear-data';
  prevented: boolean;
  requiredAction: 'type-paragraph' | 'wait-cooldown' | 'partner-approval';
}

export interface TypedParagraph {
  id: string;
  text: string;
  requiredForAction: 'increase-limit' | 'disable-warnings' | 'emergency-disable';
  language: 'en' | 'zh';
  difficultyLevel: 1 | 2 | 3; // Increases with circumvention attempts
}

// Chess.com specific types
export interface ChessGameState {
  isPlaying: boolean;
  gameType: SessionTime['gameType'];
  opponent?: string;
  timeControl: string;
  isRated: boolean;
}

// Relationship-focused analytics
export interface RelationshipImpact {
  score: number; // 0-100
  level: "low" | "medium" | "high" | "critical";
  message: string;
  suggestions: string[];
}

export interface AntiCircumventionChallenge {
  type: "typing" | "reflection" | "cooldown";
  text: string;
  difficulty: "easy" | "medium" | "hard";
  timeLimit?: number;
  requiredSimilarity: number;
}

export interface TypingMetrics {
  totalTime: number;
  keystrokes: number[];
  pauses: number[];
}

export interface ValidationResult {
  isValid: boolean;
  similarity: number;
  errors: string[];
}
