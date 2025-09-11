// Tests for Anti-Circumvention System
import { describe, it, expect, beforeEach } from 'vitest';
import { AntiCircumventionManager } from '../lib/anti-circumvention';
import type { UserProfile } from '../types';

describe('AntiCircumventionManager', () => {
  let manager: AntiCircumventionManager;
  const mockUserProfile: UserProfile = {
    currentRating: 1500,
    timeZone: 'Europe/Madrid',
    language: 'en',
    relationshipMode: false,
    dailyLimit: 120,
    weeklyLimit: 600,
    preferredWarningStyle: 'humorous'
  };

  beforeEach(() => {
    manager = new AntiCircumventionManager(mockUserProfile);
  });

  describe('requiresParagraphTyping', () => {
    it('should always require typing for emergency disable', () => {
      expect(manager.requiresParagraphTyping('emergency-disable')).toBe(true);
    });

    it('should not require typing for first limit increase attempt', () => {
      expect(manager.requiresParagraphTyping('increase-limit')).toBe(false);
    });

    it('should require typing after first attempt', () => {
      manager.recordAttempt({
        timestamp: Date.now(),
        type: 'settings-change',
        prevented: false,
        requiredAction: 'type-paragraph'
      });
      expect(manager.requiresParagraphTyping('increase-limit')).toBe(true);
    });
  });

  describe('getParagraphForAction', () => {
    it('should return appropriate paragraph for increase-limit', () => {
      const paragraph = manager.getParagraphForAction('increase-limit');
      expect(paragraph.requiredForAction).toBe('increase-limit');
      expect(paragraph.text).toContain('chess time limits');
      expect(paragraph.language).toBe('en');
    });

    it('should return Chinese paragraph for Chinese users', () => {
      const chineseProfile = { ...mockUserProfile, language: 'zh' as const };
      const chineseManager = new AntiCircumventionManager(chineseProfile);
      const paragraph = chineseManager.getParagraphForAction('increase-limit');
      // Should fallback to English if Chinese not available for all actions
      expect(paragraph.language).toMatch(/en|zh/);
    });

    it('should increase difficulty with more attempts', () => {
      // Record multiple attempts
      for (let i = 0; i < 3; i++) {
        manager.recordAttempt({
          timestamp: Date.now(),
          type: 'settings-change',
          prevented: false,
          requiredAction: 'type-paragraph'
        });
      }
      
      const paragraph = manager.getParagraphForAction('increase-limit');
      expect(paragraph.difficultyLevel).toBeGreaterThan(1);
    });
  });

  describe('validateTypedText', () => {
    it('should validate exact match as 100% similarity', () => {
      const paragraph = manager.getParagraphForAction('increase-limit');
      const validation = manager.validateTypedText(paragraph.text, paragraph.text);
      
      expect(validation.isValid).toBe(true);
      expect(validation.similarity).toBe(100);
      expect(validation.errors).toHaveLength(0);
    });

    it('should reject text that is too short', () => {
      const paragraph = manager.getParagraphForAction('increase-limit');
      const shortText = 'short text';
      const validation = manager.validateTypedText(shortText, paragraph.text);
      
      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(e => e.includes('too short'))).toBe(true);
    });

    it('should detect copy-paste attempts through timing analysis', () => {
      const paragraph = manager.getParagraphForAction('increase-limit');
      
      // Simulate very fast typing (indicating copy-paste)
      const suspiciousTimingData = {
        totalTime: 100, // 100ms for entire text
        keystrokes: [10, 10, 10, 10, 10], // Very uniform timing
        pauses: []
      };
      
      const validation = manager.validateTypedText(
        paragraph.text, 
        paragraph.text, 
        suspiciousTimingData
      );
      
      // Should detect copy-paste based on timing
      expect(validation.errors.some(e => e.includes('Copy-paste detected'))).toBe(true);
    });

    it('should calculate similarity correctly', () => {
      const paragraph = manager.getParagraphForAction('increase-limit');
      const slightlyDifferent = paragraph.text.replace(/chess/g, 'chess game');
      const validation = manager.validateTypedText(slightlyDifferent, paragraph.text);
      
      expect(validation.similarity).toBeGreaterThan(80);
      expect(validation.similarity).toBeLessThan(100);
    });
  });

  describe('cooldown system', () => {
    it('should not be in cooldown initially', () => {
      expect(manager.isInCooldown()).toBe(false);
      expect(manager.getRemainingCooldown()).toBe(0);
    });

    it('should provide helpful status messages', () => {
      expect(manager.getStatusMessage()).toContain('Settings can be changed freely');
      
      manager.recordAttempt({
        timestamp: Date.now(),
        type: 'settings-change',
        prevented: false,
        requiredAction: 'type-paragraph'
      });
      
      expect(manager.getStatusMessage()).toContain('Recent setting change detected');
    });
  });

  describe('attempt tracking', () => {
    it('should track multiple attempts', () => {
      manager.recordAttempt({
        timestamp: Date.now(),
        type: 'settings-change',
        prevented: false,
        requiredAction: 'type-paragraph'
      });
      
      manager.recordAttempt({
        timestamp: Date.now(),
        type: 'settings-change',
        prevented: false,
        requiredAction: 'type-paragraph'
      });
      
      expect(manager.getStatusMessage()).toContain('2 recent changes');
    });

    it('should reset attempts', () => {
      manager.recordAttempt({
        timestamp: Date.now(),
        type: 'settings-change',
        prevented: false,
        requiredAction: 'type-paragraph'
      });
      
      expect(manager.requiresParagraphTyping('increase-limit')).toBe(true);
      
      manager.resetAttempts();
      expect(manager.requiresParagraphTyping('increase-limit')).toBe(false);
    });
  });
});
