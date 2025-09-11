// CheckYourMate Chess.com Detection and Time Tracking
import type { SessionTime, ChessGameState } from '../types';

export class ChessDetector {
  private currentGameState: ChessGameState | null = null;
  private observers: MutationObserver[] = [];
  private intervalId: number | null = null;
  
  constructor(
    private onGameStart: (gameType: SessionTime['gameType']) => void,
    private onGameEnd: () => void,
    private onGameStateChange: (state: ChessGameState) => void
  ) {}
  
  // Initialize detection on chess.com
  init(): void {
    console.log('CheckYourMate: Initializing chess detector on:', window.location.href);
    
    if (!this.isChessComSite()) {
      console.log('CheckYourMate: Not a chess.com site, skipping initialization');
      return;
    }
    
    console.log('CheckYourMate: Setting up detection...');
    this.detectInitialState();
    this.setupMutationObserver();
    this.startPeriodicChecks();
    
    console.log('CheckYourMate: Chess detector fully initialized');
  }
  
  // Clean up observers and intervals
  destroy(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
  
  private isChessComSite(): boolean {
    return window.location.hostname.includes('chess.com');
  }
  
  private detectInitialState(): void {
    const gameState = this.getCurrentGameState();
    if (gameState && gameState.isPlaying) {
      this.currentGameState = gameState;
      this.onGameStart(gameState.gameType);
      this.onGameStateChange(gameState);
    }
  }
  
  private setupMutationObserver(): void {
    // Watch for game board changes
    const boardObserver = new MutationObserver(() => {
      this.checkForGameStateChanges();
    });
    
    const gameContainer = document.querySelector('#game-embed, .board-layout-main, .board');
    if (gameContainer) {
      boardObserver.observe(gameContainer, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'data-game-id']
      });
      this.observers.push(boardObserver);
    }
    
    // Watch for navigation changes (SPA routing)
    const navigationObserver = new MutationObserver(() => {
      setTimeout(() => this.checkForGameStateChanges(), 1000);
    });
    
    navigationObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
    this.observers.push(navigationObserver);
  }
  
  private startPeriodicChecks(): void {
    // Check every 5 seconds for faster detection during debugging
    this.intervalId = window.setInterval(() => {
      console.log('CheckYourMate: Periodic check triggered');
      this.checkForGameStateChanges();
    }, 5000);
  }
  
  private checkForGameStateChanges(): void {
    console.log('CheckYourMate: Checking for game state changes...');
    
    const newGameState = this.getCurrentGameState();
    const wasPlaying = this.currentGameState?.isPlaying || false;
    const isNowPlaying = newGameState?.isPlaying || false;
    
    console.log('CheckYourMate: Game state check:', {
      wasPlaying,
      isNowPlaying,
      newGameState,
      currentGameState: this.currentGameState
    });
    
    // Game started
    if (!wasPlaying && isNowPlaying && newGameState) {
      console.log('CheckYourMate: 🎮 GAME STARTED!', newGameState);
      this.currentGameState = newGameState;
      this.onGameStart(newGameState.gameType);
      this.onGameStateChange(newGameState);
    }
    
    // Game ended
    if (wasPlaying && !isNowPlaying) {
      console.log('CheckYourMate: 🏁 GAME ENDED!');
      this.currentGameState = null;
      this.onGameEnd();
    }
    
    // Game state changed (but still playing)
    if (isNowPlaying && newGameState && this.hasGameStateChanged(newGameState)) {
      console.log('CheckYourMate: 🔄 GAME STATE CHANGED!', newGameState);
      this.currentGameState = newGameState;
      this.onGameStateChange(newGameState);
    }
  }
  
  private getCurrentGameState(): ChessGameState | null {
    try {
      // Detect if actively in a game
      const isPlaying = this.detectActiveGame();
      if (!isPlaying) return null;
      
      const gameType = this.detectGameType();
      const opponent = this.detectOpponent();
      const timeControl = this.detectTimeControl();
      const isRated = this.detectRatedGame();
      
      return {
        isPlaying,
        gameType,
        opponent,
        timeControl,
        isRated
      };
    } catch (error) {
      console.warn('CheckYourMate: Error detecting game state:', error);
      return null;
    }
  }
  
  private detectActiveGame(): boolean {
    console.log('CheckYourMate: Detecting active game...');
    console.log('Current URL:', window.location.href);
    
    // Multiple detection methods for reliability
    const selectors = [
      '.board.playing',           // Active game board
      '.game-time-clock',         // Clock indicating active game
      '[data-chess-board]',       // Chess board with active state
      '.move-list-wrapper',       // Move list suggests active game
      '.board-layout-main.playing', // Main playing interface
      '.capture-hint',            // Active game hints
      '.clock-component',         // Game clock
      '.game-clock',              // Alternative clock
      '.live-game-component',     // Live game wrapper
      '[class*="board"]',         // Any board element
      '[class*="game"]',          // Any game element
      '[class*="clock"]'          // Any clock element
    ];
    
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        console.log(`CheckYourMate: Found active game element:`, selector, element);
        return true;
      }
    }
    
    console.log('CheckYourMate: No active game elements found');
    
    // Check URL patterns
    const url = window.location.pathname;
    console.log('CheckYourMate: Checking URL patterns for:', url);
    
    const gameUrlPatterns = [
      /\/game\/live\/\d+/,    // Live game
      /\/game\/daily\/\d+/,   // Daily game
      /\/puzzles\/\d+/,       // Puzzle
      /\/analysis/,           // Analysis board
      /\/live/,               // Live section
      /\/play\/online/        // Play online
    ];
    
    for (const pattern of gameUrlPatterns) {
      if (pattern.test(url)) {
        console.log(`CheckYourMate: URL pattern matched:`, pattern, url);
        return true;
      }
    }
    
    console.log('CheckYourMate: No URL patterns matched');
    
    // Let's also check what elements are actually on the page
    const allElements = document.querySelectorAll('[class*="board"], [class*="game"], [class*="clock"], [class*="chess"]');
    console.log('CheckYourMate: Found chess-related elements:', Array.from(allElements).map(el => ({
      tagName: el.tagName,
      className: el.className,
      id: el.id
    })));
    
    return false;
  }
  
  private detectGameType(): SessionTime['gameType'] {
    const url = window.location.pathname;
    
    if (url.includes('puzzles')) return 'puzzle';
    if (url.includes('analysis')) return 'analysis';
    if (url.includes('daily')) return 'daily';
    
    // For live games, check time control
    const timeControl = this.detectTimeControl();
    if (timeControl) {
      const minutes = this.parseTimeControl(timeControl);
      if (minutes <= 3) return 'bullet';
      if (minutes <= 10) return 'blitz';
      return 'rapid';
    }
    
    // Fallback detection via UI elements
    const gameTypeElements = document.querySelectorAll('[class*="time-control"], [class*="game-type"]');
    for (const element of gameTypeElements) {
      const text = element.textContent?.toLowerCase() || '';
      if (text.includes('bullet')) return 'bullet';
      if (text.includes('blitz')) return 'blitz';
      if (text.includes('rapid')) return 'rapid';
      if (text.includes('daily')) return 'daily';
    }
    
    return 'blitz'; // Default assumption
  }
  
  private detectOpponent(): string | undefined {
    const selectors = [
      '.user-username',
      '.player-info .username',
      '.game-players .username',
      '[data-username]'
    ];
    
    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      if (elements.length >= 2) {
        // Return the opponent (not the current user)
        return elements[1].textContent?.trim();
      }
    }
    
    return undefined;
  }
  
  private detectTimeControl(): string {
    const selectors = [
      '.time-control',
      '.game-clock',
      '[class*="time"]',
      '.clock-component'
    ];
    
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent?.trim();
        if (text && /\d+[\+\|]\d+|\d+\s*min/.test(text)) {
          return text;
        }
      }
    }
    
    // Check URL for time control
    const urlMatch = window.location.pathname.match(/(\d+)[\+\|](\d+)/);
    if (urlMatch) {
      return `${urlMatch[1]}+${urlMatch[2]}`;
    }
    
    return '';
  }
  
  private parseTimeControl(timeControl: string): number {
    // Parse time control like "5+3" or "10 min" into minutes
    const match = timeControl.match(/(\d+)(?:[\+\|]\d+|\s*min)/);
    return match ? parseInt(match[1]) : 5; // Default to 5 minutes
  }
  
  private detectRatedGame(): boolean {
    const ratedIndicators = [
      '.rated-game',
      '[data-rated="true"]',
      '.game-rated'
    ];
    
    for (const selector of ratedIndicators) {
      if (document.querySelector(selector)) {
        return true;
      }
    }
    
    // Check for "Rated" text in UI
    const gameInfoElements = document.querySelectorAll('.game-info, .game-type, .game-details');
    for (const element of gameInfoElements) {
      if (element.textContent?.toLowerCase().includes('rated')) {
        return true;
      }
    }
    
    return false; // Assume unrated if unclear
  }
  
  private hasGameStateChanged(newState: ChessGameState): boolean {
    if (!this.currentGameState) return true;
    
    return (
      this.currentGameState.gameType !== newState.gameType ||
      this.currentGameState.opponent !== newState.opponent ||
      this.currentGameState.timeControl !== newState.timeControl ||
      this.currentGameState.isRated !== newState.isRated
    );
  }
  
  // Get current activity for more detailed tracking
  getCurrentActivity(): {
    type: 'playing' | 'analyzing' | 'puzzles' | 'browsing';
    details: string;
  } {
    const url = window.location.pathname;
    
    if (this.currentGameState?.isPlaying) {
      return {
        type: 'playing',
        details: `${this.currentGameState.gameType} ${this.currentGameState.timeControl || ''}`
      };
    }
    
    if (url.includes('puzzles')) {
      return { type: 'puzzles', details: 'Solving puzzles' };
    }
    
    if (url.includes('analysis')) {
      return { type: 'analyzing', details: 'Game analysis' };
    }
    
    return { type: 'browsing', details: 'Browsing chess.com' };
  }
}

// Utility functions for time tracking
export const formatSessionTime = (session: SessionTime): string => {
  const duration = session.endTime 
    ? Math.round((session.endTime - session.startTime) / (1000 * 60))
    : Math.round((Date.now() - session.startTime) / (1000 * 60));
  
  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
};

export const getTodaysSessions = (sessions: SessionTime[]): SessionTime[] => {
  const today = new Date().toDateString();
  return sessions.filter(session => 
    new Date(session.startTime).toDateString() === today
  );
};

export const calculateAverageSessionLength = (sessions: SessionTime[]): number => {
  if (sessions.length === 0) return 0;
  
  const totalDuration = sessions.reduce((sum, session) => {
    const duration = session.endTime 
      ? session.endTime - session.startTime
      : Date.now() - session.startTime;
    return sum + duration;
  }, 0);
  
  return Math.round(totalDuration / sessions.length / (1000 * 60)); // Return in minutes
};
