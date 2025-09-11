// CheckYourMate Anti-Circumvention System
// Implements healthy friction to prevent impulsive limit changes
import type { 
  TypedParagraph, 
  CircumventionAttempt, 
  UserProfile, 
  AntiCircumventionChallenge, 
  TypingMetrics, 
  ValidationResult 
} from '../types';

// Sentences that users must type to change settings - designed to create reflection
const reflectionParagraphs: Record<string, TypedParagraph[]> = {
  'increase-limit': [
    {
      id: 'limit-1',
      text: "I understand that changing my chess time limits might affect my relationships and personal goals. I commit to being mindful of my time and honest about whether this change serves my overall well-being.",
      requiredForAction: 'increase-limit',
      language: 'en',
      difficultyLevel: 1
    },
    {
      id: 'limit-2', 
      text: "I acknowledge that my partner and loved ones value quality time with me. Increasing my chess time limit means I am choosing to potentially reduce time available for other important aspects of my life. I will monitor this decision carefully.",
      requiredForAction: 'increase-limit',
      language: 'en',
      difficultyLevel: 2
    },
    {
      id: 'limit-3',
      text: "I recognize that my current chess rating has not significantly improved despite extensive play time. Increasing my time limit is unlikely to dramatically improve my skills, but it may impact my relationships, sleep, work, and personal development. I understand this trade-off and commit to honest self-evaluation.",
      requiredForAction: 'increase-limit',
      language: 'en',
      difficultyLevel: 3
    }
  ],
  
  'disable-warnings': [
    {
      id: 'warn-1',
      text: "I am choosing to disable warnings that help me stay aware of my chess playing time. I understand these warnings were designed to help me maintain balance and I will take personal responsibility for monitoring my usage.",
      requiredForAction: 'disable-warnings',
      language: 'en',
      difficultyLevel: 1
    },
    {
      id: 'warn-2',
      text: "By disabling these warnings, I acknowledge that I may lose track of time while playing chess and this could negatively impact my relationships, work productivity, sleep schedule, and personal well-being. I commit to finding alternative ways to stay mindful of my chess time.",
      requiredForAction: 'disable-warnings',
      language: 'en',
      difficultyLevel: 2
    }
  ],
  
  'emergency-disable': [
    {
      id: 'emergency-1',
      text: "I am completely disabling CheckYourMate. I understand this extension was created to help me maintain healthy chess habits and protect my relationships. I take full responsibility for managing my chess time without assistance and commit to honest self-reflection about my usage patterns.",
      requiredForAction: 'emergency-disable',
      language: 'en',
      difficultyLevel: 1
    }
  ]
};

// Chinese versions for international users
const chineseParagraphs: Record<string, TypedParagraph[]> = {
  'increase-limit': [
    {
      id: 'limit-zh-1',
      text: "我理解改变我的国际象棋时间限制可能会影响我的人际关系和个人目标。我承诺要注意我的时间，并诚实地考虑这种改变是否有利于我的整体福祉。",
      requiredForAction: 'increase-limit',
      language: 'zh',
      difficultyLevel: 1
    }
  ]
};

export class AntiCircumventionManager {
  private attemptCount: number = 0;
  private lastAttemptTime: number = 0;
  private cooldownPeriod: number = 24 * 60 * 60 * 1000; // 24 hours
  
  constructor(private userProfile: UserProfile) {}
  
  // Get the appropriate paragraph based on action and attempt count
  getParagraphForAction(action: TypedParagraph['requiredForAction']): TypedParagraph {
    const language = this.userProfile.language === 'zh' ? 'zh' : 'en';
    const paragraphs = language === 'zh' && chineseParagraphs[action] 
      ? chineseParagraphs[action]
      : reflectionParagraphs[action];
    
    if (!paragraphs || paragraphs.length === 0) {
      throw new Error(`No paragraphs found for action: ${action}`);
    }
    
    // Progressive difficulty based on attempt count
    const difficultyLevel = Math.min(3, Math.max(1, this.attemptCount + 1)) as 1 | 2 | 3;
    const appropriateParagraphs = paragraphs.filter(p => p.difficultyLevel <= difficultyLevel);
    
    return appropriateParagraphs[appropriateParagraphs.length - 1]; // Use highest difficulty available
  }
  
  // Check if user needs to type a paragraph
  requiresParagraphTyping(action: TypedParagraph['requiredForAction']): boolean {
    // Always require for sensitive actions
    if (action === 'emergency-disable') return true;
    
    // Require based on attempt count
    return this.attemptCount >= 1;
  }
  
  // Check if user is in cooldown period
  isInCooldown(): boolean {
    // Only apply cooldown after multiple attempts (3+)
    if (this.attemptCount < 3) return false;
    
    const now = Date.now();
    return (now - this.lastAttemptTime) < this.cooldownPeriod;
  }
  
  // Get remaining cooldown time in hours
  getRemainingCooldown(): number {
    if (!this.isInCooldown()) return 0;
    const remaining = this.cooldownPeriod - (Date.now() - this.lastAttemptTime);
    return Math.ceil(remaining / (60 * 60 * 1000)); // Convert to hours
  }
  
  // Record a circumvention attempt
  recordAttempt(attempt: CircumventionAttempt): void {
    this.attemptCount++;
    this.lastAttemptTime = Date.now();
    
    // Increase cooldown for repeated attempts
    if (this.attemptCount > 3) {
      this.cooldownPeriod = 48 * 60 * 60 * 1000; // 48 hours for frequent attempts
    }
  }
  
  // Validate typed text against required paragraph
  validateTypedText(text: string, expectedText: string, timingData?: TypingMetrics): ValidationResult {
    const similarity = this.calculateSimilarity(text.trim(), expectedText.trim());
    const errors: string[] = [];

    // Check minimum length (at least 80% of expected)
    if (text.length < expectedText.length * 0.8) {
      errors.push('Text is too short. Please type the complete text.');
    }

    // Check similarity threshold
    if (similarity < 85) {
      errors.push(`Text accuracy is ${similarity}%. Please type more carefully.`);
    }

    // Timing-based detection (when available)
    if (timingData) {
      const avgSpeed = text.length / (timingData.totalTime / 1000);
      if (avgSpeed > 15) { // More than 15 chars per second is suspicious
        errors.push('Copy-paste detected. Please type the text manually.');
      }

      // Check for uniform timing (sign of paste)
      const timingVariance = this.calculateTimingVariance(timingData.keystrokes);
      if (timingVariance < 50) { // Very uniform timing
        errors.push('Copy-paste detected. Please type the text manually.');
      }
    }
    
    // Note: Primary copy-paste prevention is now handled at the UI level
    // This validation is for additional verification only

    return {
      isValid: errors.length === 0,
      similarity,
      errors
    };
  }  // Detect copy-paste by analyzing typing patterns
  private detectCopyPaste(input: string): boolean {
    // This would be implemented with keystroke timing in a real browser extension
    // For now, we check for common paste indicators
    
    // Check for perfect formatting (unlikely when typing manually)
    const hasPerfectPunctuation = /[""'']/g.test(input);
    const hasUnusualSpacing = /\s{2,}/g.test(input);
    
    return hasPerfectPunctuation || hasUnusualSpacing;
  }
  
  // Detect autocomplete assistance
  private detectAutocomplete(input: string, required: string): boolean {
    // Check if input contains sequences that are unlikely to be typed manually
    const inputWords = input.split(' ');
    const requiredWords = required.split(' ');
    
    // If user typed significantly fewer characters but got many words right,
    // they might have used autocomplete
    if (inputWords.length > 10 && input.length < required.length * 0.7) {
      return true;
    }
    
    return false;
  }
  
  // Calculate text similarity using Levenshtein distance
  private calculateTimingVariance(keystrokes: number[]): number {
    if (keystrokes.length < 2) return 100; // Default high variance for short input
    
    const mean = keystrokes.reduce((sum, time) => sum + time, 0) / keystrokes.length;
    const variance = keystrokes.reduce((sum, time) => sum + Math.pow(time - mean, 2), 0) / keystrokes.length;
    
    return Math.sqrt(variance);
  }

  private calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 100;
    
    const distance = this.levenshteinDistance(longer, shorter);
    return ((longer.length - distance) / longer.length) * 100;
  }
  
  // Levenshtein distance algorithm
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
    
    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
    
    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,     // deletion
          matrix[j - 1][i] + 1,     // insertion
          matrix[j - 1][i - 1] + indicator // substitution
        );
      }
    }
    
    return matrix[str2.length][str1.length];
  }
  
  // Reset attempt counter (used when user demonstrates good behavior)
  resetAttempts(): void {
    this.attemptCount = 0;
    this.lastAttemptTime = 0;
    this.cooldownPeriod = 24 * 60 * 60 * 1000;
  }
  
  // Get status message for UI
  getStatusMessage(): string {
    if (this.isInCooldown()) {
      const hours = this.getRemainingCooldown();
      return `Settings changes are locked for ${hours} more hour${hours > 1 ? 's' : ''}. This cooldown helps prevent impulsive decisions.`;
    }
    
    if (this.attemptCount === 0) {
      return "Settings can be changed freely.";
    }
    
    if (this.attemptCount === 1) {
      return "Recent setting change detected. Additional changes will require reflection paragraphs.";
    }
    
    return `${this.attemptCount} recent changes detected. Setting changes now require extra reflection and may have cooldown periods.`;
  }
}
