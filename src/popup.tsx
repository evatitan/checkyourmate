// CheckYourMate Popup - Quick Status and Actions
import React, { useState, useEffect } from 'react';
import { useCheckYourMateStore } from './store';
import { formatTime } from './lib/warnings';
import type { DailyUsage } from './types';

function CheckYourMatePopup() {
  const {
    todayUsage,
    settings,
    currentSession,
    isActive,
    updateUserProfile,
    getTodayUsage
  } = useCheckYourMateStore();

  const [currentUsage, setCurrentUsage] = useState<DailyUsage>(todayUsage);
  const [backgroundState, setBackgroundState] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load fresh data from background script
    const loadBackgroundState = async () => {
      try {
        const state = await chrome.runtime.sendMessage({ type: 'GET_CURRENT_STATE' });
        if (state) {
          setBackgroundState(state);
          if (state.todayUsage) {
            setCurrentUsage(state.todayUsage);
          }
        }
      } catch (error) {
        console.warn('Failed to get background state:', error);
        // Fallback to store data
        const usage = getTodayUsage();
        setCurrentUsage(usage);
      }
      setIsLoading(false);
    };

    loadBackgroundState();

    // Update every 10 seconds to sync with background
    const interval = setInterval(loadBackgroundState, 10000);

    return () => clearInterval(interval);
  }, [getTodayUsage]);

  // Use background state if available, fallback to store state
  const activeSession = backgroundState?.currentSession || currentSession;
  const activeUsage = backgroundState?.todayUsage || currentUsage;
  const isExtensionActive = backgroundState?.isActive !== undefined ? backgroundState.isActive : isActive;

  const dailyLimit = settings.user.dailyLimit;
  const currentMinutes = activeUsage.totalMinutes + (activeSession ? 
    Math.round((Date.now() - activeSession.startTime) / (1000 * 60)) : 0);
  
  const percentage = (currentMinutes / dailyLimit) * 100;
  const timeRemaining = Math.max(0, dailyLimit - currentMinutes);
  
  const getStatusColor = () => {
    if (percentage >= 100) return '#e53e3e'; // Red - blocked
    if (percentage >= 90) return '#ff6b35';  // Orange - final warning
    if (percentage >= 70) return '#ffd23f';  // Yellow - warning
    return '#38a169'; // Green - good
  };

  const getStatusMessage = () => {
    if (currentMinutes >= dailyLimit) {
      return "Daily limit reached! Time to check on your mate 👫";
    }
    if (percentage >= 90) {
      return "Almost at your limit! Consider wrapping up 🎯";
    }
    if (percentage >= 70) {
      return settings.user.relationshipMode 
        ? "Getting close to limit. Partner time? ❤️"
        : "You're in the warning zone ⚠️";
    }
    return activeSession 
      ? `Playing ${activeSession.gameType} - enjoying yourself! 😊`
      : "Chess time under control 🎉";
  };

  if (isLoading) {
    return (
      <div style={{ width: '320px', padding: '24px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
        <div style={{ textAlign: 'center' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={{ 
      width: '320px', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
      color: 'white',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Header */}
      <div style={{ padding: '24px', paddingBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: '24px', marginRight: '8px' }}>♟️</span>
            <h1 style={{ fontSize: '18px', fontWeight: 'bold', margin: 0 }}>CheckYourMate</h1>
          </div>
          <div style={{ fontSize: '12px', opacity: 0.75 }}>
            {activeSession ? '🟢 Playing' : isExtensionActive ? '🟡 On chess.com' : '⚪ Idle'}
          </div>
        </div>

        {/* Progress Ring */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
          <svg style={{ width: '96px', height: '96px', transform: 'rotate(-90deg)' }} viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="8"
              fill="none"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke={getStatusColor()}
              strokeWidth="8"
              fill="none"
              strokeDasharray={`${Math.min(100, percentage * 2.51)} 251`}
              strokeLinecap="round"
              style={{ transition: 'all 0.5s' }}
            />
          </svg>
          <div style={{ position: 'absolute', textAlign: 'center' }}>
            <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{formatTime(currentMinutes)}</div>
            <div style={{ fontSize: '12px', opacity: 0.75 }}>of {formatTime(dailyLimit)}</div>
          </div>
        </div>

        {/* Status Message */}
        <p style={{ fontSize: '14px', textAlign: 'center', opacity: 0.9, marginBottom: '16px', margin: '0 0 16px 0' }}>
          {getStatusMessage()}
        </p>
      </div>

      {/* Stats */}
      <div style={{ padding: '0 24px 16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{activeUsage.gamesPlayed}</div>
            <div style={{ fontSize: '12px', opacity: 0.75 }}>Games</div>
          </div>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{formatTime(timeRemaining)}</div>
            <div style={{ fontSize: '12px', opacity: 0.75 }}>Remaining</div>
          </div>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{currentUsage.sessions.length}</div>
            <div style={{ fontSize: '12px', opacity: 0.75 }}>Sessions</div>
          </div>
        </div>
      </div>

      {/* Relationship Mode Indicator */}
      {settings.user.relationshipMode && (
        <div style={{ margin: '0 24px 16px', padding: '12px', background: 'rgba(255,255,255,0.2)', borderRadius: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ marginRight: '8px' }}>💕</span>
              <span style={{ fontSize: '14px' }}>Partner Mode</span>
            </div>
            <div style={{ fontSize: '12px', opacity: 0.75 }}>
              {settings.user.partnerName || 'Partner'} can see stats
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div style={{ padding: '0 24px 24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {currentMinutes >= dailyLimit ? (
            <button
              onClick={() => chrome.runtime.openOptionsPage()}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.2)',
                border: 'none',
                color: 'white',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => (e.target as HTMLButtonElement).style.background = 'rgba(255,255,255,0.3)'}
              onMouseOut={(e) => (e.target as HTMLButtonElement).style.background = 'rgba(255,255,255,0.2)'}
            >
              Adjust Limits (Requires Reflection)
            </button>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <button
                onClick={() => {
                  updateUserProfile({ dailyLimit: dailyLimit + 30 });
                }}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '500',
                  transition: 'all 0.2s'
                }}
              >
                +30min
              </button>
              <button
                onClick={() => chrome.runtime.openOptionsPage()}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '500',
                  transition: 'all 0.2s'
                }}
              >
                Settings
              </button>
            </div>
          )}

          {/* Partner Integration Button */}
          {!settings.user.relationshipMode && (
            <button
              onClick={() => chrome.runtime.openOptionsPage()}
              style={{
                width: '100%',
                background: 'linear-gradient(90deg, #ec4899 0%, #ef4444 100%)',
                border: 'none',
                color: 'white',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                transition: 'all 0.2s'
              }}
            >
              🤝 Enable Partner Accountability
            </button>
          )}
        </div>
      </div>

      {/* Today's Longest Session Alert */}
      {currentUsage.longestSession > 120 && (
        <div style={{ margin: '0 24px 16px', padding: '12px', background: 'rgba(251, 191, 36, 0.2)', borderRadius: '8px', border: '1px solid rgba(251, 191, 36, 0.3)' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ marginRight: '8px' }}>⏱️</span>
            <div style={{ fontSize: '12px' }}>
              <div style={{ fontWeight: '500' }}>Long session alert!</div>
              <div style={{ opacity: 0.75 }}>
                Longest today: {formatTime(currentUsage.longestSession)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Humor Footer */}
      <div style={{ padding: '0 24px 24px' }}>
        <div style={{ textAlign: 'center', fontSize: '12px', opacity: 0.6 }}>
          {percentage < 50 ? (
            "You're doing great! Magnus would be proud 🎅🏻"
          ) : percentage < 80 ? (
            "Still reasonable... but your partner might have opinions 😉"
          ) : (
            "Chess addiction level: Concerning 🤔"
          )}
        </div>
      </div>
    </div>
  );
}

export default CheckYourMatePopup;
