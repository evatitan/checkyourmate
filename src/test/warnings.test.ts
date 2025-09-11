// Tests for CheckYourMate Warning System
import { describe, it, expect } from 'vitest';
import { 
  calculateWarningLevel, 
  selectWarningMessage, 
  shouldShowWarning,
  formatTime,
  calculateRelationshipImpact
} from '../lib/warnings';
import type { UserProfile, DailyUsage } from '../types';

describe('Warning System', () => {
  const mockUserProfile: UserProfile = {
    currentRating: 1500,
    timeZone: 'Europe/Madrid',
    language: 'en',
    relationshipMode: true,
    dailyLimit: 120,
    weeklyLimit: 600,
    preferredWarningStyle: 'humorous',
    partnerName: 'Maria'
  };

  const mockDailyUsage: DailyUsage = {
    date: '2025-08-29',
    sessions: [],
    totalMinutes: 90,
    gamesPlayed: 5,
    longestSession: 45
  };

  describe('calculateWarningLevel', () => {
    it('should return normal for low usage', () => {
      expect(calculateWarningLevel(30, 120)).toBe('normal');
    });

    it('should return gentle-nudge for 50% usage', () => {
      expect(calculateWarningLevel(60, 120)).toBe('gentle-nudge');
    });

    it('should return relationship-reminder for 75% usage', () => {
      expect(calculateWarningLevel(90, 120)).toBe('relationship-reminder');
    });

    it('should return final-warning for 95% usage', () => {
      expect(calculateWarningLevel(114, 120)).toBe('final-warning');
    });

    it('should return blocked for over limit', () => {
      expect(calculateWarningLevel(125, 120)).toBe('blocked');
    });
  });

  describe('selectWarningMessage', () => {
    it('should return humorous message for gentle nudge', () => {
      const message = selectWarningMessage('gentle-nudge', mockUserProfile, mockDailyUsage);
      expect(message.level).toBe('gentle-nudge');
      // Should contain chess-related humor (Magnus, Bobby Fischer, Hikaru, etc.)
      expect(message.message.length).toBeGreaterThan(10);
      expect(message.title.length).toBeGreaterThan(0);
    });

    it('should return relationship-focused message when partner mode enabled', () => {
      const message = selectWarningMessage('relationship-reminder', mockUserProfile, mockDailyUsage);
      expect(message.level).toBe('relationship-reminder');
      expect(message.relationshipFocus).toBe(true);
    });

    it('should throw error for normal level', () => {
      expect(() => selectWarningMessage('normal', mockUserProfile, mockDailyUsage))
        .toThrow('No warning needed for normal usage level');
    });
  });

  describe('shouldShowWarning', () => {
    it('should not show warning if less than 10 minutes since last', () => {
      const lastWarning = Date.now() - (5 * 60 * 1000); // 5 minutes ago
      expect(shouldShowWarning(lastWarning, 'gentle-nudge', 60)).toBe(false);
    });

    it('should show warning for blocked level regardless of timing', () => {
      const lastWarning = Date.now() - (5 * 60 * 1000); // 5 minutes ago
      expect(shouldShowWarning(lastWarning, 'blocked', 130)).toBe(true);
    });

    it('should show gentle nudge after 30 minutes', () => {
      const lastWarning = Date.now() - (35 * 60 * 1000); // 35 minutes ago
      expect(shouldShowWarning(lastWarning, 'gentle-nudge', 60)).toBe(true);
    });
  });

  describe('formatTime', () => {
    it('should format minutes only for less than hour', () => {
      expect(formatTime(45)).toBe('45m');
    });

    it('should format hours and minutes', () => {
      expect(formatTime(90)).toBe('1h 30m');
    });

    it('should format hours only when no remaining minutes', () => {
      expect(formatTime(120)).toBe('2h');
    });
  });

  describe('calculateRelationshipImpact', () => {
    it('should return low impact for healthy usage', () => {
      const impact = calculateRelationshipImpact(300, mockUserProfile); // 5 hours/week
      expect(impact.score).toBeLessThan(25);
      expect(impact.message).toContain('Healthy');
    });

    it('should return high impact for excessive usage', () => {
      const impact = calculateRelationshipImpact(1800, mockUserProfile); // 30 hours/week
      expect(impact.score).toBeGreaterThan(75);
      expect(impact.message).toContain('Very high usage');
      expect(impact.suggestions.length).toBeGreaterThan(0);
    });

    it('should provide relationship-focused suggestions', () => {
      const impact = calculateRelationshipImpact(1200, mockUserProfile); // 20 hours/week
      expect(impact.suggestions.some(s => s.includes('partner'))).toBe(true);
    });
  });
});
