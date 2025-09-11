import { useEffect, useState } from "react";
import { useCheckYourMateStore } from "./store";
import "./style.css";

// Motivational messages based on usage patterns
const getMotivationalMessage = (usagePercent: number, partnerMode: boolean, partnerName?: string) => {
  if (usagePercent < 25) {
    return partnerMode && partnerName 
      ? `Great balance today! ${partnerName} would be proud 🥰`
      : "Perfect balance today! Keep it up! 🎯";
  } else if (usagePercent < 50) {
    return partnerMode && partnerName
      ? `Good progress! Time for a break with ${partnerName}? ☕`
      : "Good self-control! Maybe time for a real-world activity? 🌟";
  } else if (usagePercent < 75) {
    return partnerMode && partnerName
      ? `${partnerName} misses you more than you miss those pawns 💝`
      : "You spend more time than Magnus but rating is not same 🤡";
  } else if (usagePercent < 90) {
    return "Even Hikaru takes breaks... just saying 😅";
  } else {
    return "Time to checkmate your addiction before it checkmates your relationship 💔";
  }
};

const formatTime = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return `${mins}m`;
};

function IndexNewtab() {
  const { 
    todayUsage, 
    settings, 
    isActive,
    currentSession 
  } = useCheckYourMateStore();
  
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const dailyLimit = settings.user.dailyLimit;
  const usedMinutes = todayUsage.totalMinutes;
  const usagePercent = (usedMinutes / dailyLimit) * 100;
  const remainingMinutes = Math.max(0, dailyLimit - usedMinutes);
  
  const isPartnerMode = settings.user.relationshipMode;
  const partnerName = settings.user.partnerName;

  // Status color based on usage
  const getStatusColor = () => {
    if (usagePercent < 50) return "#10B981"; // Green
    if (usagePercent < 75) return "#F59E0B"; // Yellow
    return "#EF4444"; // Red
  };

  return (
    <div className="new-tab-dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="brand">
          <span className="brand-icon">♟️</span>
          <h1 className="brand-title">CheckYourMate</h1>
          {isPartnerMode && partnerName && (
            <span className="partner-badge">
              👫 with {partnerName}
            </span>
          )}
        </div>
        <div className="current-time">
          {currentTime.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
          <br />
          <span className="time">{currentTime.toLocaleTimeString()}</span>
        </div>
      </header>

      {/* Main Stats */}
      <main className="dashboard-main">
        {/* Usage Progress Circle */}
        <div className="usage-section">
          <div className="usage-circle" style={{ ['--progress' as any]: `${Math.min(100, usagePercent)}%` }}>
            <div className="usage-content">
              <div className="usage-time">{formatTime(usedMinutes)}</div>
              <div className="usage-label">of {formatTime(dailyLimit)}</div>
              <div className="usage-percent">{Math.round(usagePercent)}%</div>
            </div>
          </div>
          
          {/* Current Session */}
          {isActive && currentSession && (
            <div className="current-session">
              <div className="session-indicator">🔴 Playing now</div>
              <div className="session-duration">
                Session: {formatTime(Math.floor(currentSession.duration / (1000 * 60)))}
              </div>
            </div>
          )}
        </div>

        {/* Motivational Message */}
        <div className="motivation-card" style={{ borderLeftColor: getStatusColor() }}>
          <div className="motivation-icon">
            {usagePercent < 50 ? "🌟" : usagePercent < 75 ? "⚡" : "🚨"}
          </div>
          <div className="motivation-text">
            {getMotivationalMessage(usagePercent, isPartnerMode, partnerName)}
          </div>
        </div>

        {/* Daily Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{todayUsage.sessions.length}</div>
            <div className="stat-label">Games Today</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{formatTime(remainingMinutes)}</div>
            <div className="stat-label">Time Left</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {todayUsage.sessions.length > 0 
                ? formatTime(Math.round(usedMinutes / todayUsage.sessions.length))
                : "0m"
              }
            </div>
            <div className="stat-label">Avg Session</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="actions-section">
          <button 
            className="action-btn primary"
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            ⚙️ Settings
          </button>
          <button 
            className="action-btn secondary"
            onClick={() => window.open('https://chess.com', '_blank')}
          >
            ♟️ Play Chess
          </button>
          {isPartnerMode && (
            <button 
              className="action-btn tertiary"
              onClick={() => {
                // Could implement partner communication features
                alert(`Send a sweet message to ${partnerName}? 💝`);
              }}
            >
              💌 Message {partnerName}
            </button>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="dashboard-footer">
        <div className="footer-text">
          Built with 💝 for chess players and their partners
        </div>
        <div className="footer-links">
          <span>Relationship-first time management</span>
        </div>
      </footer>
    </div>
  );
}

export default IndexNewtab;
