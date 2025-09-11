// CheckYourMate Background Script - Relationship-First Chess Time Management
import browser from 'webextension-polyfill';
import type { 
  SessionTime, 
  DailyUsage, 
  WarningLevel, 
  ExtensionState,
  ChessGameState 
} from './types';
import { 
  calculateWarningLevel, 
  selectWarningMessage, 
  shouldShowWarning,
  getContextualMessage,
  formatTime
} from './lib/warnings';

// Helper to get store state in service worker context
async function getStoreState(): Promise<any> {
  try {
    const stored = await browser.storage.local.get('checkyourmate-storage');
    const storedData = stored['checkyourmate-storage'];
    return storedData && typeof storedData === 'string' ? JSON.parse(storedData).state : null;
  } catch (error) {
    console.error('Failed to get store state:', error);
    return null;
  }
}

// Helper to update store state
async function updateStoreState(updates: any): Promise<void> {
  try {
    const current = await getStoreState();
    if (current) {
      const updated = { ...current, ...updates };
      await browser.storage.local.set({
        'checkyourmate-storage': JSON.stringify({ state: updated, version: 0 })
      });
    }
  } catch (error) {
    console.error('Failed to update store state:', error);
  }
}

class CheckYourMateBackground {
  private activeTabId: number | null = null;
  private currentSession: SessionTime | null = null;
  private warningTimeouts: Map<number, number> = new Map();
  private dailyUsage: DailyUsage | null = null;
  private settings: any = null;
  
  constructor() {
    this.init();
  }
  
  private async init(): Promise<void> {
    // Load stored data
    await this.loadStoredData();
    
    // Set up listeners
    this.setupTabListeners();
    this.setupAlarmListeners();
    this.setupStorageListeners();
    this.setupMessageListeners();
    
    // Create daily reset alarm
    this.createDailyResetAlarm();
    
    console.log('CheckYourMate: Background script initialized');
  }
  
  private async loadStoredData(): Promise<void> {
    try {
      const data = await browser.storage.local.get([
        'checkyourmate-storage',
        'currentSession',
        'dailyUsage'
      ]);
      
      if (data['checkyourmate-storage'] && typeof data['checkyourmate-storage'] === 'string') {
        const parsed = JSON.parse(data['checkyourmate-storage']);
        this.settings = parsed.state?.settings;
        this.dailyUsage = parsed.state?.todayUsage;
      }
      
      if (data.currentSession && typeof data.currentSession === 'object') {
        this.currentSession = data.currentSession as SessionTime;
      }
      
      // Check if we need to reset daily usage
      const today = new Date().toISOString().split('T')[0];
      if (!this.dailyUsage || this.dailyUsage.date !== today) {
        this.dailyUsage = {
          date: today,
          sessions: [],
          totalMinutes: 0,
          gamesPlayed: 0,
          longestSession: 0
        };
        await this.saveDailyUsage();
      }
    } catch (error) {
      console.warn('CheckYourMate: Error loading stored data:', error);
      this.initializeDefaults();
    }
  }
  
  private initializeDefaults(): void {
    this.dailyUsage = {
      date: new Date().toISOString().split('T')[0],
      sessions: [],
      totalMinutes: 0,
      gamesPlayed: 0,
      longestSession: 0
    };
    
    this.settings = {
      user: {
        dailyLimit: 120,
        weeklyLimit: 600,
        relationshipMode: false,
        preferredWarningStyle: 'humorous'
      },
      warnings: {
        enabled: true,
        frequency: 'progressive'
      },
      blocks: {
        hardBlock: true,
        gracePeriod: 5
      }
    };
  }
  
  private setupTabListeners(): void {
    // Monitor tab activation
    browser.tabs.onActivated.addListener(async (activeInfo) => {
      await this.handleTabChange(activeInfo.tabId);
    });
    
    // Monitor tab updates (URL changes)
    browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
      if (changeInfo.status === 'complete' && tab.url) {
        await this.handleTabChange(tabId);
      }
    });
    
    // Monitor tab removal
    browser.tabs.onRemoved.addListener(async (tabId) => {
      if (tabId === this.activeTabId) {
        await this.endCurrentSession();
      }
    });
  }
  
  private setupAlarmListeners(): void {
    browser.alarms.onAlarm.addListener(async (alarm) => {
      switch (alarm.name) {
        case 'daily-reset':
          await this.handleDailyReset();
          break;
        case 'usage-check':
          await this.checkUsageAndWarn();
          break;
        case 'session-update':
          await this.updateCurrentSession();
          break;
      }
    });
  }
  
  private setupStorageListeners(): void {
    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes['checkyourmate-storage']) {
        // Reload settings when they change
        this.loadStoredData();
      }
    });
  }
  
  private setupMessageListeners(): void {
    browser.runtime.onMessage.addListener(async (message, sender) => {
      switch (message.type) {
        case 'GAME_STARTED':
          await this.handleGameStart(sender.tab?.id, message.gameType);
          break;
        case 'GAME_ENDED':
          await this.handleGameEnd(sender.tab?.id);
          break;
        case 'GAME_STATE_CHANGED':
          await this.handleGameStateChange(sender.tab?.id, message.gameState);
          break;
        case 'GET_USAGE_STATUS':
          return this.getUsageStatus();
        case 'GET_CURRENT_STATE':
          return this.getCurrentState();
        case 'REQUEST_LIMIT_CHANGE':
          return this.handleLimitChangeRequest(message.newLimit, message.type);
      }
    });
  }
  
  private async handleTabChange(tabId: number): Promise<void> {
    const tab = await browser.tabs.get(tabId);
    const isChessTab = tab.url?.includes('chess.com');
    
    if (isChessTab && tabId !== this.activeTabId) {
      // Switching to chess.com
      if (this.activeTabId && this.currentSession) {
        await this.endCurrentSession();
      }
      
      this.activeTabId = tabId;
      
      // Inject content script if needed
      try {
        if (chrome?.scripting?.executeScript) {
          await chrome.scripting.executeScript({
            target: { tabId },
            files: ['contents/index.js']
          });
        } else if (browser?.scripting?.executeScript) {
          await browser.scripting.executeScript({
            target: { tabId },
            files: ['contents/index.js']
          });
        } else {
          console.warn('CheckYourMate: Scripting API not available');
        }
      } catch (error) {
        console.warn('CheckYourMate: Error injecting content script:', error);
      }
      
    } else if (!isChessTab && tabId === this.activeTabId) {
      // Switching away from chess.com
      await this.endCurrentSession();
      this.activeTabId = null;
    }
  }
  
  private async handleGameStart(tabId: number | undefined, gameType: SessionTime['gameType']): Promise<void> {
    if (!tabId || !this.isChessTab(tabId)) return;
    
    // End any existing session
    if (this.currentSession) {
      await this.endCurrentSession();
    }
    
    // Check if blocked before starting
    if (await this.isCurrentlyBlocked()) {
      await this.showBlockedMessage(tabId);
      return;
    }
    
    // Start new session
    const now = Date.now();
    this.currentSession = {
      startTime: now,
      duration: 0,
      url: await this.getTabUrl(tabId),
      gameType
    };
    
    await this.saveCurrentSession();
    await this.syncWithStore();
    
    // Set up session tracking
    this.scheduleSessionUpdates();
    this.scheduleUsageChecks();
    
    console.log(`CheckYourMate: Started ${gameType} session`);
  }
  
  private async handleGameEnd(tabId: number | undefined): Promise<void> {
    if (!this.currentSession) return;
    
    await this.endCurrentSession();
    console.log('CheckYourMate: Ended game session');
  }
  
  private async handleGameStateChange(tabId: number | undefined, gameState: ChessGameState): Promise<void> {
    if (!this.currentSession) return;
    
    // Update session with new game type if it changed
    if (this.currentSession.gameType !== gameState.gameType) {
      this.currentSession.gameType = gameState.gameType;
      await this.saveCurrentSession();
    }
  }
  
  private async endCurrentSession(): Promise<void> {
    if (!this.currentSession || !this.dailyUsage) return;
    
    const now = Date.now();
    const duration = Math.round((now - this.currentSession.startTime) / (1000 * 60));
    
    // Update session
    this.currentSession.endTime = now;
    this.currentSession.duration = duration;
    
    // Update daily usage
    this.dailyUsage.sessions.push({ ...this.currentSession });
    this.dailyUsage.totalMinutes += duration;
    this.dailyUsage.longestSession = Math.max(this.dailyUsage.longestSession, duration);
    
    if (this.currentSession.gameType !== 'analysis' && this.currentSession.gameType !== 'puzzle') {
      this.dailyUsage.gamesPlayed++;
    }
    
    await this.saveDailyUsage();
    await this.syncWithStore();
    
    // Clear session tracking
    this.currentSession = null;
    await browser.storage.local.remove('currentSession');
    
    // Clear scheduled alarms
    browser.alarms.clear('session-update');
    browser.alarms.clear('usage-check');
  }
  
  private async checkUsageAndWarn(): Promise<void> {
    if (!this.dailyUsage || !this.settings) return;
    
    const currentUsage = this.getCurrentUsageMinutes();
    const dailyLimit = this.settings.user?.dailyLimit || 120;
    const warningLevel = calculateWarningLevel(currentUsage, dailyLimit);
    
    if (warningLevel === 'normal') return;
    
    // Check if we should show a warning
    const lastWarningTime = await this.getLastWarningTime();
    if (!shouldShowWarning(lastWarningTime, warningLevel, currentUsage)) {
      return;
    }
    
    // Generate contextual warning
    const context = {
      timeOfDay: this.getTimeOfDay(),
      isWeekend: this.isWeekend(),
      consecutiveDays: await this.getConsecutiveHighUsageDays(),
      currentSession: this.currentSession
    };
    
    const warning = getContextualMessage(
      warningLevel,
      this.settings.user,
      this.dailyUsage,
      context
    );
    
    // Show warning
    if (this.activeTabId) {
      await this.showWarning(this.activeTabId, warning);
      await this.recordWarning(warning);
    }
    
    // If blocked, show block message
    if (warningLevel === 'blocked') {
      await this.showBlockedMessage(this.activeTabId);
    }
  }
  
  private async showWarning(tabId: number, warning: any): Promise<void> {
    try {
      await browser.tabs.sendMessage(tabId, {
        type: 'SHOW_WARNING',
        warning
      });
    } catch (error) {
      console.warn('CheckYourMate: Error showing warning:', error);
    }
  }
  
  private async showBlockedMessage(tabId: number | null): Promise<void> {
    if (!tabId) return;
    
    try {
      await browser.tabs.sendMessage(tabId, {
        type: 'SHOW_BLOCKED',
        usage: this.getCurrentUsageMinutes(),
        limit: this.settings?.user?.dailyLimit || 120
      });
    } catch (error) {
      console.warn('CheckYourMate: Error showing blocked message:', error);
    }
  }
  
  private async isCurrentlyBlocked(): Promise<boolean> {
    if (!this.settings?.blocks?.hardBlock) return false;
    
    const currentUsage = this.getCurrentUsageMinutes();
    const dailyLimit = this.settings.user?.dailyLimit || 120;
    const gracePeriod = this.settings.blocks?.gracePeriod || 5;
    
    return currentUsage >= (dailyLimit + gracePeriod);
  }
  
  private getCurrentUsageMinutes(): number {
    if (!this.dailyUsage) return 0;
    
    let totalMinutes = this.dailyUsage.totalMinutes;
    
    // Add current session time if active
    if (this.currentSession) {
      const currentSessionMinutes = Math.round((Date.now() - this.currentSession.startTime) / (1000 * 60));
      totalMinutes += currentSessionMinutes;
    }
    
    return totalMinutes;
  }

  private getCurrentState(): any {
    return {
      isActive: this.activeTabId !== null,
      currentSession: this.currentSession,
      todayUsage: this.dailyUsage ? {
        ...this.dailyUsage,
        totalMinutes: this.getCurrentUsageMinutes()
      } : null,
      settings: this.settings
    };
  }

  private async syncWithStore(): Promise<void> {
    try {
      // Update the Zustand store with current background state
      await updateStoreState({
        todayUsage: this.dailyUsage,
        currentSession: this.currentSession,
        isActive: this.activeTabId !== null
      });
    } catch (error) {
      console.warn('Failed to sync with store:', error);
    }
  }
  
  private scheduleSessionUpdates(): void {
    // Update session every 5 minutes
    browser.alarms.create('session-update', { periodInMinutes: 5 });
  }
  
  private scheduleUsageChecks(): void {
    // Check usage every 10 minutes
    browser.alarms.create('usage-check', { periodInMinutes: 10 });
  }
  
  private async updateCurrentSession(): Promise<void> {
    if (!this.currentSession) return;
    
    const now = Date.now();
    this.currentSession.duration = Math.round((now - this.currentSession.startTime) / (1000 * 60));
    await this.saveCurrentSession();
  }
  
  private createDailyResetAlarm(): void {
    // Create alarm for midnight to reset daily usage
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    browser.alarms.create('daily-reset', { when: tomorrow.getTime() });
  }
  
  private async handleDailyReset(): Promise<void> {
    // Reset daily usage
    this.dailyUsage = {
      date: new Date().toISOString().split('T')[0],
      sessions: [],
      totalMinutes: 0,
      gamesPlayed: 0,
      longestSession: 0
    };
    
    await this.saveDailyUsage();
    
    // Schedule next reset
    this.createDailyResetAlarm();
    
    console.log('CheckYourMate: Daily usage reset');
  }
  
  private async saveCurrentSession(): Promise<void> {
    await browser.storage.local.set({ currentSession: this.currentSession });
  }
  
  private async saveDailyUsage(): Promise<void> {
    // Update the Zustand store
    const storeData = await browser.storage.local.get('checkyourmate-storage');
    if (storeData['checkyourmate-storage'] && typeof storeData['checkyourmate-storage'] === 'string') {
      const parsed = JSON.parse(storeData['checkyourmate-storage']);
      if (parsed.state) {
        parsed.state.todayUsage = this.dailyUsage;
        await browser.storage.local.set({ 'checkyourmate-storage': JSON.stringify(parsed) });
      }
    }
  }
  
  private async getLastWarningTime(): Promise<number> {
    const data = await browser.storage.local.get('lastWarningTime');
    return (typeof data.lastWarningTime === 'number') ? data.lastWarningTime : 0;
  }
  
  private async recordWarning(warning: any): Promise<void> {
    await browser.storage.local.set({ lastWarningTime: Date.now() });
  }
  
  private async isChessTab(tabId: number): Promise<boolean> {
    try {
      const tab = await browser.tabs.get(tabId);
      return tab.url?.includes('chess.com') || false;
    } catch {
      return false;
    }
  }
  
  private async getTabUrl(tabId: number): Promise<string> {
    try {
      const tab = await browser.tabs.get(tabId);
      return tab.url || '';
    } catch {
      return '';
    }
  }
  
  private getTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'night' {
    const hour = new Date().getHours();
    if (hour < 6) return 'night';
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    if (hour < 22) return 'evening';
    return 'night';
  }
  
  private isWeekend(): boolean {
    const day = new Date().getDay();
    return day === 0 || day === 6; // Sunday or Saturday
  }
  
  private async getConsecutiveHighUsageDays(): Promise<number> {
    // This would require storing historical data
    // For now, return 0 as placeholder
    return 0;
  }
  
  private getUsageStatus() {
    return {
      currentUsage: this.getCurrentUsageMinutes(),
      dailyLimit: this.settings?.user?.dailyLimit || 120,
      isActive: !!this.currentSession,
      isBlocked: this.isCurrentlyBlocked()
    };
  }
  
  private async handleLimitChangeRequest(newLimit: number, type: 'daily' | 'weekly'): Promise<boolean> {
    // This would integrate with the anti-circumvention system
    // For now, just update the limit
    if (type === 'daily') {
      this.settings.user.dailyLimit = newLimit;
    } else {
      this.settings.user.weeklyLimit = newLimit;
    }
    
    // Save to storage
    const storeData = await browser.storage.local.get('checkyourmate-storage');
    if (storeData['checkyourmate-storage'] && typeof storeData['checkyourmate-storage'] === 'string') {
      const parsed = JSON.parse(storeData['checkyourmate-storage']);
      if (parsed.state) {
        parsed.state.settings = this.settings;
        await browser.storage.local.set({ 'checkyourmate-storage': JSON.stringify(parsed) });
      }
    }
    
    return true;
  }
}

// Initialize background script
new CheckYourMateBackground();
console.log("HELLO WORLD FROM BGSCRIPTS")
