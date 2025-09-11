// CheckYourMate Warning System - Authentic relationship-aware messages
import type { 
  WarningLevel, 
  WarningMessage, 
  DailyUsage, 
  UserProfile,
  SessionTime 
} from '../types';

export const calculateWarningLevel = (usage: number, limit: number): WarningLevel => {
  const percentage = usage / limit;
  
  if (usage >= limit) return 'blocked';
  if (percentage >= 0.95) return 'final-warning';
  if (percentage >= 0.75) return 'relationship-reminder';
  if (percentage >= 0.50) return 'gentle-nudge';
  return 'normal';
};

export const formatTime = (minutes: number): string => {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
};

// Authentic messages based on real relationship dynamics
const warningMessages = {
  'gentle-nudge': [
    {
      title: "Magnus Alert 🎅🏻",
      message: "You spend more time than Magnus but rating is not same 🤡",
      emoji: "🎅🏻",
      relationshipFocus: false
    },
    {
      title: "Hikaru Break",
      message: "Even Hikaru takes breaks... just saying 🤔",
      emoji: "⏰",
      relationshipFocus: false
    },
    {
      title: "Rating Reality Check",
      message: "Your elo isn't rising, but your screen time is 📈",
      emoji: "📊",
      relationshipFocus: false
    },
    {
      title: "Chess vs Life",
      message: "Bobby Fischer studied 12h/day but he was single 💭",
      emoji: "🤵",
      relationshipFocus: true
    }
  ],
  
  'relationship-reminder': [
    {
      title: "Missing You",
      message: "Your partner misses you more than you miss those pawns 💝",
      emoji: "❤️",
      relationshipFocus: true
    },
    {
      title: "Time Comparison",
      message: "Time with chess today: {usage}. Time with loved ones: ? 🤷‍♀️",
      emoji: "⚖️",
      relationshipFocus: true
    },
    {
      title: "Real vs Virtual",
      message: "Remember: chess is a game, relationships are real 💑",
      emoji: "👫",
      relationshipFocus: true
    },
    {
      title: "Partner's Turn",
      message: "When was the last time you gave your partner this much attention? 🤗",
      emoji: "🤗",
      relationshipFocus: true
    },
    {
      title: "Quality Time",
      message: "Your partner is waiting for quality time, not just checkmate time ⏳",
      emoji: "💞",
      relationshipFocus: true
    }
  ],
  
  'final-warning': [
    {
      title: "Relationship Checkmate",
      message: "Every minute here is a minute not building your real life 🏗️",
      emoji: "⚠️",
      relationshipFocus: true
    },
    {
      title: "Future Self Speaking",
      message: "Your future self will thank you for stopping now 🙏",
      emoji: "🔮",
      relationshipFocus: false
    },
    {
      title: "Love vs Chess",
      message: "Checkmate your addiction before it checkmates your relationship 💔",
      emoji: "💔",
      relationshipFocus: true
    },
    {
      title: "Reality Check",
      message: "You've played enough today. Your rating won't magically jump in the next game 🎯",
      emoji: "🛑",
      relationshipFocus: false
    },
    {
      title: "Partner's Perspective",
      message: "How would you feel if your partner ignored you for chess all day? 💭",
      emoji: "🤷‍♂️",
      relationshipFocus: true
    }
  ],
  
  'blocked': [
    {
      title: "Checkmate! Time's Up",
      message: "Today's chess time limit reached. Time to check on your mate instead! 👫",
      emoji: "🚫",
      relationshipFocus: true
    },
    {
      title: "Game Over",
      message: "Chess.com will still be here tomorrow. Your relationships need attention today 💝",
      emoji: "🔚",
      relationshipFocus: true
    },
    {
      title: "Limit Reached",
      message: "You've used your daily chess time. How about using this energy for something (or someone) else? 🌟",
      emoji: "⏰",
      relationshipFocus: true
    }
  ]
};

// Cultural variations
const chineseMessages = {
  'gentle-nudge': [
    {
      title: "国际象棋时间提醒",
      message: "你的下棋时间比世界冠军还多，但水平却没有提升呢 😅",
      emoji: "⚠️",
      relationshipFocus: false,
      culturalContext: 'chinese' as const
    }
  ],
  'relationship-reminder': [
    {
      title: "陪伴时间",
      message: "今天陪棋盘的时间：{usage}，陪伴爱人的时间：？🤔",
      emoji: "❤️",
      relationshipFocus: true,
      culturalContext: 'chinese' as const
    }
  ]
};

export const selectWarningMessage = (
  level: WarningLevel, 
  userProfile: UserProfile, 
  currentUsage: DailyUsage
): WarningMessage => {
  if (level === 'normal') {
    throw new Error('No warning needed for normal usage level');
  }
  
  const messages = userProfile.language === 'zh' && chineseMessages[level] 
    ? chineseMessages[level] 
    : warningMessages[level];
  
  if (!messages || messages.length === 0) {
    // Fallback message
    return {
      id: Date.now().toString(),
      level,
      title: "Time Check",
      message: "Consider taking a break from chess",
      emoji: "⏰",
      relationshipFocus: false
    };
  }
  
  // Filter by relationship mode preference
  const filteredMessages = userProfile.relationshipMode 
    ? messages 
    : messages.filter(msg => !msg.relationshipFocus);
  
  const selectedMessage = filteredMessages[Math.floor(Math.random() * filteredMessages.length)];
  
  // Replace placeholders
  const processedMessage = selectedMessage.message.replace(
    '{usage}', 
    formatTime(currentUsage.totalMinutes)
  );
  
  return {
    id: Date.now().toString(),
    level,
    title: selectedMessage.title,
    message: processedMessage,
    emoji: selectedMessage.emoji,
    culturalContext: selectedMessage.culturalContext,
    relationshipFocus: selectedMessage.relationshipFocus
  };
};

// Context-aware message selection
export const getContextualMessage = (
  level: WarningLevel,
  userProfile: UserProfile,
  currentUsage: DailyUsage,
  context: {
    timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    isWeekend: boolean;
    consecutiveDays: number; // Days of excessive usage
    currentSession: SessionTime | undefined;
  }
): WarningMessage => {
  // Add contextual modifiers
  const baseMessage = selectWarningMessage(level, userProfile, currentUsage);
  
  // Night-time specific messages
  if (context.timeOfDay === 'night' && level !== 'normal') {
    const nightMessages = [
      "It's getting late... your partner might be waiting 🌙",
      "Night chess hits different, but so does a good night's sleep 😴",
      "Your rating won't improve much when you're tired 🥱"
    ];
    
    if (userProfile.relationshipMode) {
      baseMessage.message += ` ${nightMessages[0]}`;
    } else {
      baseMessage.message += ` ${nightMessages[Math.floor(Math.random() * nightMessages.length)]}`;
    }
  }
  
  // Weekend awareness
  if (context.isWeekend && userProfile.relationshipMode) {
    if (level === 'relationship-reminder' || level === 'final-warning') {
      baseMessage.message += " It's the weekend - perfect time for quality time together! 🌈";
    }
  }
  
  // Consecutive days pattern
  if (context.consecutiveDays >= 3 && level !== 'normal') {
    baseMessage.message += ` (Day ${context.consecutiveDays} of heavy usage 📅)`;
  }
  
  return baseMessage;
};

// Progressive warning frequency - space out warnings to avoid annoyance
export const shouldShowWarning = (
  lastWarningTime: number,
  warningLevel: WarningLevel,
  currentUsage: number
): boolean => {
  const now = Date.now();
  const timeSinceLastWarning = now - lastWarningTime;
  
  // Block level always shows warning immediately
  if (warningLevel === 'blocked') return true;
  
  // Never show warnings more than once every 10 minutes
  if (timeSinceLastWarning < 10 * 60 * 1000) return false;
  
  switch (warningLevel) {
    case 'gentle-nudge':
      return timeSinceLastWarning > 30 * 60 * 1000; // 30 minutes
    case 'relationship-reminder':
      return timeSinceLastWarning > 20 * 60 * 1000; // 20 minutes
    case 'final-warning':
      return timeSinceLastWarning > 10 * 60 * 1000; // 10 minutes
    default:
      return false;
  }
};

// Relationship impact calculator
export const calculateRelationshipImpact = (
  weeklyUsage: number,
  userProfile: UserProfile
): {
  score: number; // 0-100, higher is worse
  message: string;
  suggestions: string[];
} => {
  const weeklyHours = weeklyUsage / 60;
  let score = Math.min(100, (weeklyHours / 35) * 100); // 35h/week = 100% impact (5h/day)
  
  let message = '';
  const suggestions: string[] = [];
  
  if (score < 25) {
    message = "Healthy chess habits! Your relationship is probably loving this balance 💚";
  } else if (score < 50) {
    message = "Moderate usage. Consider checking in with your partner about balance ⚖️";
    suggestions.push("Schedule specific chess times");
    suggestions.push("Ask your partner how they feel about your chess time");
  } else if (score < 75) {
    message = "High usage detected. This might be affecting your relationships 🔶";
    suggestions.push("Set stricter daily limits");
    suggestions.push("Plan non-chess activities with your partner");
    suggestions.push("Consider the 'chess sabbath' - one day per week chess-free");
  } else {
    message = "Very high usage. Your relationships may be suffering 🚨";
    suggestions.push("Immediate intervention recommended");
    suggestions.push("Talk openly with your partner about this");
    suggestions.push("Consider professional help if you can't control usage");
    suggestions.push("Enable partner accountability features");
  }
  
  return { score, message, suggestions };
};
