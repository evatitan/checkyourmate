// CheckYourMate Content Script - Chess.com Integration
import type { PlasmoCSConfig } from "plasmo";
import { ChessDetector } from "../lib/chess-detector";
import type { SessionTime, ChessGameState, WarningMessage } from "../types";

export const config: PlasmoCSConfig = {
  matches: ["https://chess.com/*", "https://www.chess.com/*"],
  run_at: "document_end"
};

class CheckYourMateContent {
  private detector: ChessDetector | null = null;
  private warningOverlay: HTMLElement | null = null;
  private blockOverlay: HTMLElement | null = null;
  
  constructor() {
    this.init();
  }
  
  private init(): void {
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setupDetector());
    } else {
      this.setupDetector();
    }
    
    // Set up message listener
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
    });
  }
  
  private setupDetector(): void {
    this.detector = new ChessDetector(
      (gameType) => this.onGameStart(gameType),
      () => this.onGameEnd(),
      (gameState) => this.onGameStateChange(gameState)
    );
    
    this.detector.init();
    
    console.log('CheckYourMate: Content script initialized on chess.com');
  }
  
  private onGameStart(gameType: SessionTime['gameType']): void {
    chrome.runtime.sendMessage({
      type: 'GAME_STARTED',
      gameType
    });
  }
  
  private onGameEnd(): void {
    chrome.runtime.sendMessage({
      type: 'GAME_ENDED'
    });
  }
  
  private onGameStateChange(gameState: ChessGameState): void {
    chrome.runtime.sendMessage({
      type: 'GAME_STATE_CHANGED',
      gameState
    });
  }
  
  private handleMessage(message: any, sender: any, sendResponse: (response?: any) => void): void {
    switch (message.type) {
      case 'SHOW_WARNING':
        this.showWarning(message.warning);
        break;
      case 'SHOW_BLOCKED':
        this.showBlocked(message.usage, message.limit);
        break;
      case 'HIDE_WARNING':
        this.hideWarning();
        break;
      case 'GET_CURRENT_ACTIVITY':
        sendResponse(this.detector?.getCurrentActivity());
        break;
    }
  }
  
  private showWarning(warning: WarningMessage): void {
    // Remove existing warning
    this.hideWarning();
    
    // Create warning overlay
    this.warningOverlay = this.createWarningElement(warning);
    document.body.appendChild(this.warningOverlay);
    
    // Auto-hide after 8 seconds for non-critical warnings
    if (warning.level !== 'final-warning' && warning.level !== 'blocked') {
      setTimeout(() => this.hideWarning(), 8000);
    }
  }
  
  private createWarningElement(warning: WarningMessage): HTMLElement {
    const overlay = document.createElement('div');
    overlay.id = 'checkyourmate-warning';
    overlay.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      max-width: 400px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      border-radius: 12px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      line-height: 1.4;
      border: 2px solid rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(10px);
      animation: slideIn 0.3s ease-out;
    `;
    
    // Add CSS animation
    if (!document.querySelector('#checkyourmate-styles')) {
      const styles = document.createElement('style');
      styles.id = 'checkyourmate-styles';
      styles.textContent = `
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        .checkyourmate-pulse {
          animation: pulse 2s infinite;
        }
      `;
      document.head.appendChild(styles);
    }
    
    // Warning icon and title
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex;
      align-items: center;
      margin-bottom: 12px;
      font-weight: 600;
      font-size: 16px;
    `;
    
    const icon = document.createElement('span');
    icon.textContent = warning.emoji;
    icon.style.cssText = `
      font-size: 24px;
      margin-right: 10px;
    `;
    
    const title = document.createElement('span');
    title.textContent = warning.title;
    
    header.appendChild(icon);
    header.appendChild(title);
    
    // Warning message
    const message = document.createElement('div');
    message.textContent = warning.message;
    message.style.cssText = `
      margin-bottom: 15px;
      opacity: 0.95;
    `;
    
    // Action buttons
    const actions = document.createElement('div');
    actions.style.cssText = `
      display: flex;
      gap: 10px;
      justify-content: flex-end;
    `;
    
    // Dismiss button
    const dismissBtn = document.createElement('button');
    dismissBtn.textContent = 'Got it';
    dismissBtn.style.cssText = `
      background: rgba(255, 255, 255, 0.2);
      border: 1px solid rgba(255, 255, 255, 0.3);
      color: white;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
      transition: all 0.2s;
    `;
    dismissBtn.onmouseover = () => {
      dismissBtn.style.background = 'rgba(255, 255, 255, 0.3)';
    };
    dismissBtn.onmouseout = () => {
      dismissBtn.style.background = 'rgba(255, 255, 255, 0.2)';
    };
    dismissBtn.onclick = () => this.hideWarning();
    
    // Settings button for final warnings
    if (warning.level === 'final-warning' || warning.level === 'blocked') {
      const settingsBtn = document.createElement('button');
      settingsBtn.textContent = 'Settings';
      settingsBtn.style.cssText = dismissBtn.style.cssText;
      settingsBtn.style.background = 'rgba(255, 255, 255, 0.9)';
      settingsBtn.style.color = '#333';
      settingsBtn.onmouseover = () => {
        settingsBtn.style.background = 'white';
      };
      settingsBtn.onmouseout = () => {
        settingsBtn.style.background = 'rgba(255, 255, 255, 0.9)';
      };
      settingsBtn.onclick = () => {
        chrome.runtime.openOptionsPage();
      };
      
      actions.appendChild(settingsBtn);
    }
    
    actions.appendChild(dismissBtn);
    
    overlay.appendChild(header);
    overlay.appendChild(message);
    overlay.appendChild(actions);
    
    // Add pulse animation for urgent warnings
    if (warning.level === 'final-warning') {
      overlay.classList.add('checkyourmate-pulse');
    }
    
    return overlay;
  }
  
  private showBlocked(usage: number, limit: number): void {
    // Remove any existing overlays
    this.hideWarning();
    this.hideBlocked();
    
    // Create block overlay
    this.blockOverlay = this.createBlockElement(usage, limit);
    document.body.appendChild(this.blockOverlay);
    
    // Also blur the chess board
    this.blurChessBoard();
  }
  
  private createBlockElement(usage: number, limit: number): HTMLElement {
    const overlay = document.createElement('div');
    overlay.id = 'checkyourmate-block';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.85);
      z-index: 9999999;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
      background: white;
      padding: 40px;
      border-radius: 16px;
      max-width: 500px;
      text-align: center;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
    `;
    
    const icon = document.createElement('div');
    icon.textContent = '♟️';
    icon.style.cssText = `
      font-size: 64px;
      margin-bottom: 20px;
    `;
    
    const title = document.createElement('h2');
    title.textContent = 'Checkmate! Time\'s Up';
    title.style.cssText = `
      color: #333;
      margin: 0 0 15px 0;
      font-size: 28px;
      font-weight: 600;
    `;
    
    const message = document.createElement('p');
    message.innerHTML = `
      You've used <strong>${Math.round(usage)} minutes</strong> of your 
      <strong>${limit} minute</strong> daily limit.<br><br>
      Time to check on your mate instead! 👫
    `;
    message.style.cssText = `
      color: #666;
      font-size: 16px;
      line-height: 1.5;
      margin-bottom: 30px;
    `;
    
    const actions = document.createElement('div');
    actions.style.cssText = `
      display: flex;
      gap: 15px;
      justify-content: center;
    `;
    
    const settingsBtn = document.createElement('button');
    settingsBtn.textContent = 'Adjust Settings';
    settingsBtn.style.cssText = `
      background: #667eea;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: background 0.2s;
    `;
    settingsBtn.onmouseover = () => {
      settingsBtn.style.background = '#5a6fd8';
    };
    settingsBtn.onmouseout = () => {
      settingsBtn.style.background = '#667eea';
    };
    settingsBtn.onclick = () => {
      chrome.runtime.openOptionsPage();
    };
    
    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'Close Tab';
    closeBtn.style.cssText = `
      background: #f5f5f5;
      color: #333;
      border: none;
      padding: 12px 24px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: background 0.2s;
    `;
    closeBtn.onmouseover = () => {
      closeBtn.style.background = '#e5e5e5';
    };
    closeBtn.onmouseout = () => {
      closeBtn.style.background = '#f5f5f5';
    };
    closeBtn.onclick = () => {
      window.close();
    };
    
    actions.appendChild(settingsBtn);
    actions.appendChild(closeBtn);
    
    modal.appendChild(icon);
    modal.appendChild(title);
    modal.appendChild(message);
    modal.appendChild(actions);
    
    overlay.appendChild(modal);
    
    return overlay;
  }
  
  private blurChessBoard(): void {
    const board = document.querySelector('.board, #game-embed, .board-layout-main');
    if (board) {
      (board as HTMLElement).style.filter = 'blur(5px)';
      (board as HTMLElement).style.pointerEvents = 'none';
    }
  }
  
  private unblurChessBoard(): void {
    const board = document.querySelector('.board, #game-embed, .board-layout-main');
    if (board) {
      (board as HTMLElement).style.filter = '';
      (board as HTMLElement).style.pointerEvents = '';
    }
  }
  
  private hideWarning(): void {
    if (this.warningOverlay) {
      this.warningOverlay.remove();
      this.warningOverlay = null;
    }
  }
  
  private hideBlocked(): void {
    if (this.blockOverlay) {
      this.blockOverlay.remove();
      this.blockOverlay = null;
      this.unblurChessBoard();
    }
  }
}

// Initialize content script
new CheckYourMateContent();
