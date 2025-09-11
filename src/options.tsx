// CheckYourMate Options Page - Comprehensive Settings with Anti-Circumvention
import React, { useState, useEffect } from 'react';
import { useCheckYourMateStore } from './store';
import { AntiCircumventionManager } from './lib/anti-circumvention';
import { calculateRelationshipImpact, formatTime } from './lib/warnings';
import { PartnerNotificationService } from './lib/partner-notifications';
import type { UserProfile, PartnerSettings, TypedParagraph } from './types';

function CheckYourMateOptions() {
  const {
    settings,
    updateUserProfile,
    updatePartnerSettings,
    updateSettings,
    enablePartnerMode,
    disablePartnerMode,
    todayUsage,
    circumventionAttempts,
    recordCircumventionAttempt,
    resetCircumventionCounter,
    exportData,
    resetToDefaults
  } = useCheckYourMateStore();

  const [activeTab, setActiveTab] = useState<'limits' | 'partner' | 'warnings' | 'privacy' | 'about'>('limits');
  const [showTypingChallenge, setShowTypingChallenge] = useState(false);
  const [typingText, setTypingText] = useState('');
  const [requiredParagraph, setRequiredParagraph] = useState<TypedParagraph | null>(null);
  const [pendingChange, setPendingChange] = useState<{ type: string; value: any } | null>(null);
  const [partnerName, setPartnerName] = useState(settings.user.partnerName || '');
  const [tempLimits, setTempLimits] = useState({
    daily: settings.user.dailyLimit,
    weekly: settings.user.weeklyLimit
  });

  const antiCircumvention = new AntiCircumventionManager(settings.user);

  useEffect(() => {
    setTempLimits({
      daily: settings.user.dailyLimit,
      weekly: settings.user.weeklyLimit
    });
  }, [settings.user.dailyLimit, settings.user.weeklyLimit]);

  const handleLimitChange = (type: 'daily' | 'weekly', newValue: number) => {
    // Check if anti-circumvention is needed
    if (antiCircumvention.requiresParagraphTyping('increase-limit')) {
      const paragraph = antiCircumvention.getParagraphForAction('increase-limit');
      setRequiredParagraph(paragraph);
      setPendingChange({ type: type + '_limit', value: newValue });
      setShowTypingChallenge(true);
      return;
    }

    // Direct update if no challenge needed
    if (type === 'daily') {
      updateUserProfile({ dailyLimit: newValue });
    } else {
      updateUserProfile({ weeklyLimit: newValue });
    }
  };

  const handleTypingSubmit = () => {
    if (!requiredParagraph || !pendingChange) return;

    const validation = antiCircumvention.validateTypedText(typingText, requiredParagraph.text);
    
    if (validation.isValid) {
      // Apply the pending change
      if (pendingChange.type === 'daily_limit') {
        updateUserProfile({ dailyLimit: pendingChange.value });
      } else if (pendingChange.type === 'weekly_limit') {
        updateUserProfile({ weeklyLimit: pendingChange.value });
      }

      // Reset challenge state
      setShowTypingChallenge(false);
      setTypingText('');
      setPendingChange(null);
      setRequiredParagraph(null);
    } else {
      alert(`Validation failed: ${validation.errors.join(', ')}`);
      recordCircumventionAttempt({
        timestamp: Date.now(),
        type: 'settings-change',
        prevented: true,
        requiredAction: 'type-paragraph'
      });
    }
  };

  const relationshipImpact = calculateRelationshipImpact(
    todayUsage.totalMinutes * 7, // Rough weekly estimate
    settings.user
  );

  const TabButton = ({ id, label, isActive, onClick }: { 
    id: string; label: string; isActive: boolean; onClick: () => void 
  }) => (
    <button
      onClick={onClick}
      style={{
        padding: '16px 24px',
        border: 'none',
        background: 'transparent',
        color: isActive ? '#667eea' : '#64748b',
        borderBottom: isActive ? '3px solid #667eea' : '3px solid transparent',
        cursor: 'pointer',
        fontWeight: isActive ? '600' : '500',
        fontSize: '14px',
        transition: 'all 0.2s ease',
        position: 'relative',
        whiteSpace: 'nowrap'
      }}
      onMouseEnter={(e) => {
        if (!isActive) {
          e.currentTarget.style.color = '#667eea';
          e.currentTarget.style.borderBottomColor = '#e2e8f0';
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive) {
          e.currentTarget.style.color = '#64748b';
          e.currentTarget.style.borderBottomColor = 'transparent';
        }
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Header */}
      <div style={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
        color: 'white', 
        padding: '24px',
        marginBottom: '0'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
            <span style={{ fontSize: '32px', marginRight: '12px' }}>♟️</span>
            <div>
              <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>CheckYourMate Settings</h1>
              <p style={{ margin: '4px 0 0 0', opacity: 0.9, fontSize: '14px' }}>
                Relationship-first chess time management
              </p>
            </div>
          </div>
          
          {/* Status Bar */}
          <div style={{ 
            background: 'rgba(255,255,255,0.1)', 
            borderRadius: '8px', 
            padding: '16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px'
          }}>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                {formatTime(todayUsage.totalMinutes)}
              </div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>Today's Usage</div>
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                {Math.round(relationshipImpact.score)}%
              </div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>Relationship Impact</div>
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                {circumventionAttempts}
              </div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>Recent Changes</div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div style={{ 
        background: 'white', 
        borderBottom: '1px solid #e2e8f0',
        padding: '0 24px',
        marginBottom: '32px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
      }}>
        <div style={{ 
          maxWidth: '1200px', 
          margin: '0 auto',
          display: 'flex',
          gap: '0',
          overflowX: 'auto',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none'
        }} className="tab-container">
          <style>{`
            .tab-container::-webkit-scrollbar { display: none; }
          `}</style>
          <TabButton 
            id="limits" 
            label="⏱️ Time Limits" 
            isActive={activeTab === 'limits'} 
            onClick={() => setActiveTab('limits')} 
          />
          <TabButton 
            id="partner" 
            label="💕 Partner Mode" 
            isActive={activeTab === 'partner'} 
            onClick={() => setActiveTab('partner')} 
          />
          <TabButton 
            id="warnings" 
            label="⚠️ Warnings" 
            isActive={activeTab === 'warnings'} 
            onClick={() => setActiveTab('warnings')} 
          />
          <TabButton 
            id="privacy" 
            label="🔒 Privacy" 
            isActive={activeTab === 'privacy'} 
            onClick={() => setActiveTab('privacy')} 
          />
          <TabButton 
            id="about" 
            label="ℹ️ About" 
            isActive={activeTab === 'about'} 
            onClick={() => setActiveTab('about')} 
          />
        </div>
      </div>

      {/* Content */}
      <div style={{ 
        maxWidth: '1200px', 
        margin: '0 auto', 
        padding: '0 24px 48px 24px',
        minHeight: '60vh'
      }}>
        {/* Typing Challenge Modal */}
        {showTypingChallenge && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'rgba(0,0,0,0.7)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '32px',
              maxWidth: '600px',
              width: '90%'
            }}>
              <h3 style={{ margin: '0 0 16px 0', color: '#333' }}>
                🤔 Reflection Required
              </h3>
              <p style={{ color: '#666', marginBottom: '24px' }}>
                To prevent impulsive changes, please type the following paragraph exactly:
              </p>
              
              <div style={{
                background: '#f8f9fa',
                padding: '16px',
                borderRadius: '8px',
                marginBottom: '16px',
                fontSize: '14px',
                lineHeight: '1.5',
                border: '1px solid #e9ecef'
              }}>
                {requiredParagraph?.text}
              </div>

              <textarea
                value={typingText}
                onChange={(e) => setTypingText(e.target.value)}
                placeholder="Type the paragraph above..."
                style={{
                  width: '100%',
                  height: '120px',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px',
                  resize: 'none',
                  marginBottom: '16px'
                }}
              />

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => {
                    setShowTypingChallenge(false);
                    setTypingText('');
                    setPendingChange(null);
                  }}
                  style={{
                    padding: '8px 16px',
                    border: '1px solid #ddd',
                    background: 'white',
                    borderRadius: '6px',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleTypingSubmit}
                  disabled={typingText.trim().length < 50}
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    background: typingText.trim().length >= 50 ? '#667eea' : '#ccc',
                    color: 'white',
                    borderRadius: '6px',
                    cursor: typingText.trim().length >= 50 ? 'pointer' : 'not-allowed'
                  }}
                >
                  Submit
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content */}
        {activeTab === 'limits' && (
          <div>
            <h2 style={{ color: '#333', marginBottom: '24px' }}>⏱️ Time Limits</h2>
            
            {antiCircumvention.isInCooldown() && (
              <div style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '24px'
              }}>
                <div style={{ color: '#dc2626', fontWeight: '500', marginBottom: '8px' }}>
                  🔒 Settings Locked
                </div>
                <div style={{ color: '#7f1d1d', fontSize: '14px' }}>
                  {antiCircumvention.getStatusMessage()}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
              {/* Daily Limit */}
              <div style={{
                background: 'white',
                borderRadius: '12px',
                padding: '24px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
              }}>
                <h3 style={{ margin: '0 0 16px 0', color: '#333' }}>Daily Limit</h3>
                <div style={{ marginBottom: '16px' }}>
                  <input
                    type="range"
                    min="30"
                    max="480"
                    step="15"
                    value={tempLimits.daily}
                    onChange={(e) => setTempLimits(prev => ({ ...prev, daily: parseInt(e.target.value) }))}
                    style={{ width: '100%', marginBottom: '8px' }}
                  />
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    fontSize: '14px',
                    color: '#666'
                  }}>
                    <span>30m</span>
                    <strong style={{ color: '#333', fontSize: '18px' }}>
                      {formatTime(tempLimits.daily)}
                    </strong>
                    <span>8h</span>
                  </div>
                </div>
                <button
                  onClick={() => handleLimitChange('daily', tempLimits.daily)}
                  disabled={tempLimits.daily === settings.user.dailyLimit || antiCircumvention.isInCooldown()}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: 'none',
                    background: tempLimits.daily !== settings.user.dailyLimit && !antiCircumvention.isInCooldown() 
                      ? '#667eea' : '#e2e8f0',
                    color: tempLimits.daily !== settings.user.dailyLimit && !antiCircumvention.isInCooldown() 
                      ? 'white' : '#9ca3af',
                    borderRadius: '8px',
                    cursor: tempLimits.daily !== settings.user.dailyLimit && !antiCircumvention.isInCooldown() 
                      ? 'pointer' : 'not-allowed',
                    fontWeight: '500'
                  }}
                >
                  {circumventionAttempts > 0 ? 'Update (Requires Reflection)' : 'Update Daily Limit'}
                </button>
              </div>

              {/* Weekly Limit */}
              <div style={{
                background: 'white',
                borderRadius: '12px',
                padding: '24px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
              }}>
                <h3 style={{ margin: '0 0 16px 0', color: '#333' }}>Weekly Limit</h3>
                <div style={{ marginBottom: '16px' }}>
                  <input
                    type="range"
                    min="120"
                    max="2520"
                    step="60"
                    value={tempLimits.weekly}
                    onChange={(e) => setTempLimits(prev => ({ ...prev, weekly: parseInt(e.target.value) }))}
                    style={{ width: '100%', marginBottom: '8px' }}
                  />
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    fontSize: '14px',
                    color: '#666'
                  }}>
                    <span>2h</span>
                    <strong style={{ color: '#333', fontSize: '18px' }}>
                      {formatTime(tempLimits.weekly)}
                    </strong>
                    <span>42h</span>
                  </div>
                </div>
                <button
                  onClick={() => handleLimitChange('weekly', tempLimits.weekly)}
                  disabled={tempLimits.weekly === settings.user.weeklyLimit || antiCircumvention.isInCooldown()}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: 'none',
                    background: tempLimits.weekly !== settings.user.weeklyLimit && !antiCircumvention.isInCooldown() 
                      ? '#667eea' : '#e2e8f0',
                    color: tempLimits.weekly !== settings.user.weeklyLimit && !antiCircumvention.isInCooldown() 
                      ? 'white' : '#9ca3af',
                    borderRadius: '8px',
                    cursor: tempLimits.weekly !== settings.user.weeklyLimit && !antiCircumvention.isInCooldown() 
                      ? 'pointer' : 'not-allowed',
                    fontWeight: '500'
                  }}
                >
                  {circumventionAttempts > 0 ? 'Update (Requires Reflection)' : 'Update Weekly Limit'}
                </button>
              </div>
            </div>

            {/* Relationship Impact */}
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '24px',
              marginTop: '24px',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
            }}>
              <h3 style={{ margin: '0 0 16px 0', color: '#333' }}>📊 Relationship Impact Analysis</h3>
              <div style={{
                background: relationshipImpact.score > 75 ? '#fef2f2' : 
                          relationshipImpact.score > 50 ? '#fefbf2' : '#f0fdf4',
                border: `1px solid ${relationshipImpact.score > 75 ? '#fecaca' : 
                                   relationshipImpact.score > 50 ? '#fed7aa' : '#bbf7d0'}`,
                borderRadius: '8px',
                padding: '16px'
              }}>
                <div style={{ marginBottom: '12px', fontSize: '16px', fontWeight: '500' }}>
                  {relationshipImpact.message}
                </div>
                {relationshipImpact.suggestions.length > 0 && (
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '500', marginBottom: '8px' }}>
                      Suggestions:
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '14px' }}>
                      {relationshipImpact.suggestions.map((suggestion, index) => (
                        <li key={index} style={{ marginBottom: '4px' }}>{suggestion}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'partner' && (
          <div>
            <h2 style={{ color: '#333', marginBottom: '24px' }}>💕 Partner Accountability</h2>
            
            {!settings.user.relationshipMode ? (
              <div style={{
                background: 'white',
                borderRadius: '12px',
                padding: '32px',
                textAlign: 'center',
                boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
              }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>👫</div>
                <h3 style={{ margin: '0 0 16px 0', color: '#333' }}>
                  Enable Partner Accountability
                </h3>
                <p style={{ color: '#666', marginBottom: '24px', maxWidth: '500px', margin: '0 auto 24px' }}>
                  Turn CheckYourMate into a relationship tool. Your partner can see your usage stats 
                  and help you stay accountable to your time limits.
                </p>
                
                <div style={{ marginBottom: '24px' }}>
                  <input
                    type="text"
                    placeholder="Your partner's name"
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    style={{
                      padding: '12px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '16px',
                      width: '200px'
                    }}
                  />
                </div>

                <button
                  onClick={() => {
                    if (partnerName.trim()) {
                      enablePartnerMode(partnerName.trim());
                    }
                  }}
                  disabled={!partnerName.trim()}
                  style={{
                    padding: '12px 24px',
                    border: 'none',
                    background: partnerName.trim() ? 'linear-gradient(90deg, #ec4899 0%, #ef4444 100%)' : '#e2e8f0',
                    color: 'white',
                    borderRadius: '8px',
                    cursor: partnerName.trim() ? 'pointer' : 'not-allowed',
                    fontWeight: '500',
                    fontSize: '16px'
                  }}
                >
                  🤝 Enable Partner Mode
                </button>
              </div>
            ) : (
              <div>
                <div style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '24px',
                  marginBottom: '24px',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <h3 style={{ margin: 0, color: '#333' }}>
                      💕 Partner Mode Active
                    </h3>
                    <button
                      onClick={disablePartnerMode}
                      style={{
                        padding: '6px 12px',
                        border: '1px solid #ddd',
                        background: 'white',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      Disable
                    </button>
                  </div>
                  <p style={{ color: '#666', margin: 0 }}>
                    <strong>{settings.user.partnerName}</strong> can see your chess time statistics and 
                    will be notified about significant changes to your settings.
                  </p>
                </div>

                {/* Partner Settings */}
                <div style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '24px',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
                }}>
                  <h4 style={{ margin: '0 0 16px 0', color: '#333' }}>Sharing Preferences</h4>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={settings.partner?.shareStats ?? false}
                        onChange={(e) => updatePartnerSettings({ shareStats: e.target.checked })}
                        style={{ marginRight: '8px' }}
                      />
                      <span>Share daily and weekly usage statistics</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={settings.partner?.notifyOnExcess ?? false}
                        onChange={(e) => updatePartnerSettings({ notifyOnExcess: e.target.checked })}
                        style={{ marginRight: '8px' }}
                      />
                      <span>Notify partner when limits are exceeded</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={settings.partner?.allowLimitApproval ?? false}
                        onChange={(e) => updatePartnerSettings({ allowLimitApproval: e.target.checked })}
                        style={{ marginRight: '8px' }}
                      />
                      <span>Allow partner to approve limit changes</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={settings.partner?.weeklyReports ?? false}
                        onChange={(e) => updatePartnerSettings({ weeklyReports: e.target.checked })}
                        style={{ marginRight: '8px' }}
                      />
                      <span>Send weekly usage report to partner</span>
                    </label>
                  </div>
                </div>

                {/* Partner Notifications Configuration */}
                <div style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '24px',
                  marginTop: '24px',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
                }}>
                  <h4 style={{ margin: '0 0 16px 0', color: '#333' }}>🔔 Partner Notifications</h4>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={settings.partner?.notifications?.enabled ?? false}
                        onChange={(e) => updatePartnerSettings({ 
                          notifications: { 
                            ...settings.partner?.notifications, 
                            enabled: e.target.checked 
                          } 
                        })}
                        style={{ marginRight: '8px' }}
                      />
                      <span>Enable real partner notifications</span>
                    </label>

                    {settings.partner?.notifications?.enabled && (
                      <>
                        <div>
                          <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                            Notification Service
                          </label>
                          <select
                            value={settings.partner?.notifications?.service ?? 'custom'}
                            onChange={(e) => updatePartnerSettings({ 
                              notifications: { 
                                ...settings.partner?.notifications, 
                                service: e.target.value as any
                              } 
                            })}
                            style={{
                              width: '100%',
                              padding: '8px',
                              border: '1px solid #e2e8f0',
                              borderRadius: '6px',
                              fontSize: '14px'
                            }}
                          >
                            <option value="discord">Discord Webhook</option>
                            <option value="slack">Slack Webhook</option>
                            <option value="telegram">Telegram Bot</option>
                            <option value="custom">Custom Webhook</option>
                          </select>
                        </div>

                        <div>
                          <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                            Webhook URL
                          </label>
                          <input
                            type="url"
                            placeholder={
                              settings.partner?.notifications?.service === 'discord' 
                                ? 'https://discord.com/api/webhooks/...'
                                : settings.partner?.notifications?.service === 'slack'
                                ? 'https://hooks.slack.com/services/...'
                                : settings.partner?.notifications?.service === 'telegram'
                                ? 'https://api.telegram.org/bot.../sendMessage'
                                : 'https://your-webhook-url.com/endpoint'
                            }
                            value={settings.partner?.notifications?.webhookUrl ?? ''}
                            onChange={(e) => updatePartnerSettings({ 
                              notifications: { 
                                ...settings.partner?.notifications, 
                                webhookUrl: e.target.value 
                              } 
                            })}
                            style={{
                              width: '100%',
                              padding: '8px',
                              border: '1px solid #e2e8f0',
                              borderRadius: '6px',
                              fontSize: '14px'
                            }}
                          />
                          <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                            {settings.partner?.notifications?.service === 'discord' && 
                              'Create a webhook in your Discord server settings → Integrations'
                            }
                            {settings.partner?.notifications?.service === 'slack' && 
                              'Create a webhook in your Slack app directory → Incoming Webhooks'
                            }
                            {settings.partner?.notifications?.service === 'telegram' && 
                              'Create a bot with @BotFather and use the bot token + chat ID'
                            }
                            {settings.partner?.notifications?.service === 'custom' && 
                              'Any URL that accepts POST requests with JSON or text data'
                            }
                          </div>
                        </div>

                        <div>
                          <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                            Message Format
                          </label>
                          <select
                            value={settings.partner?.notifications?.format ?? 'json'}
                            onChange={(e) => updatePartnerSettings({ 
                              notifications: { 
                                ...settings.partner?.notifications, 
                                format: e.target.value as any
                              } 
                            })}
                            style={{
                              width: '100%',
                              padding: '8px',
                              border: '1px solid #e2e8f0',
                              borderRadius: '6px',
                              fontSize: '14px'
                            }}
                          >
                            <option value="json">JSON (structured data)</option>
                            <option value="text">Plain Text</option>
                          </select>
                        </div>

                        <button
                          onClick={async () => {
                            try {
                              const testData = {
                                type: 'limit_exceeded' as const,
                                username: 'Test User',
                                partnerName: settings.user.partnerName || 'Partner',
                                timestamp: new Date().toISOString(),
                                data: {
                                  dailyUsage: {
                                    date: new Date().toISOString().split('T')[0],
                                    sessions: [],
                                    totalMinutes: 150,
                                    gamesPlayed: 10,
                                    longestSession: 45
                                  },
                                  limitType: 'daily' as const,
                                  message: 'This is a test notification from CheckYourMate!'
                                }
                              };
                              
                              const success = await PartnerNotificationService.getInstance().sendNotification(
                                settings.partner, 
                                settings.user, 
                                testData
                              );
                              
                              if (success) {
                                alert('✅ Test notification sent successfully!');
                              } else {
                                alert('❌ Failed to send test notification. Check your webhook URL and settings.');
                              }
                            } catch (error) {
                              alert('❌ Error sending test notification: ' + error);
                            }
                          }}
                          style={{
                            padding: '8px 16px',
                            border: '1px solid #667eea',
                            background: '#667eea',
                            color: 'white',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '14px'
                          }}
                        >
                          🧪 Send Test Notification
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'warnings' && (
          <div>
            <h2 style={{ color: '#333', marginBottom: '24px' }}>⚠️ Warning Settings</h2>
            
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
            }}>
              <h3 style={{ margin: '0 0 16px 0', color: '#333' }}>Warning Style</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                {[
                  { value: 'humorous', label: 'Humorous', desc: '"You spend more time than Magnus but rating is not same 🤡"' },
                  { value: 'direct', label: 'Direct', desc: 'Straightforward time limit warnings' },
                  { value: 'empathetic', label: 'Empathetic', desc: 'Gentle, understanding reminders about balance' }
                ].map((style) => (
                  <label key={style.value} style={{ 
                    display: 'flex', 
                    alignItems: 'flex-start', 
                    cursor: 'pointer',
                    padding: '12px',
                    border: settings.user.preferredWarningStyle === style.value ? '2px solid #667eea' : '1px solid #e2e8f0',
                    borderRadius: '8px',
                    background: settings.user.preferredWarningStyle === style.value ? '#f8faff' : 'transparent'
                  }}>
                    <input
                      type="radio"
                      name="warningStyle"
                      value={style.value}
                      checked={settings.user.preferredWarningStyle === style.value}
                      onChange={(e) => updateUserProfile({ preferredWarningStyle: e.target.value as any })}
                      style={{ marginRight: '12px', marginTop: '2px' }}
                    />
                    <div>
                      <div style={{ fontWeight: '500', marginBottom: '4px' }}>{style.label}</div>
                      <div style={{ fontSize: '14px', color: '#666', fontStyle: 'italic' }}>
                        {style.desc}
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={settings.warnings.enabled}
                    onChange={(e) => updatePartnerSettings({ warnings: { ...settings.partner.warnings, enabled: e.target.checked } })}
                    style={{ marginRight: '8px' }}
                  />
                  <span>Enable warning notifications</span>
                </label>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                    Warning Frequency
                  </label>
                  <select
                    value={settings.warnings.frequency}
                    onChange={(e) => updatePartnerSettings({ 
                      warnings: { ...settings.partner.warnings, frequency: e.target.value as any } 
                    })}
                    style={{
                      padding: '8px 12px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      background: 'white'
                    }}
                  >
                    <option value="progressive">Progressive (more frequent as limit approaches)</option>
                    <option value="at-limits">Only at specific limit percentages</option>
                    <option value="every-hour">Every hour when playing</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div>
            <h2 style={{ color: '#333', marginBottom: '24px' }}>🔒 Privacy & Data</h2>
            
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '24px',
              marginBottom: '24px',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
            }}>
              <h3 style={{ margin: '0 0 16px 0', color: '#333' }}>Data Storage</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={settings.privacy?.localStorageOnly ?? false}
                    onChange={(e) => updateSettings({ 
                      privacy: { ...settings.privacy, localStorageOnly: e.target.checked } 
                    })}
                    style={{ marginRight: '8px' }}
                  />
                  <div>
                    <div>Store data locally only</div>
                    <div style={{ fontSize: '12px', color: '#666' }}>
                      All data stays on your device. No cloud sync.
                    </div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={settings.privacy?.analyticsEnabled ?? false}
                    onChange={(e) => updateSettings({ 
                      privacy: { ...settings.privacy, analyticsEnabled: e.target.checked } 
                    })}
                    style={{ marginRight: '8px' }}
                  />
                  <div>
                    <div>Enable usage analytics</div>
                    <div style={{ fontSize: '12px', color: '#666' }}>
                      Help improve CheckYourMate with anonymous usage data.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
            }}>
              <h3 style={{ margin: '0 0 16px 0', color: '#333' }}>Data Management</h3>
              
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => {
                    // Export data functionality
                    const data = exportData();
                    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `checkyourmate-data-${new Date().toISOString().split('T')[0]}.json`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                  }}
                  style={{
                    padding: '8px 16px',
                    border: '1px solid #667eea',
                    background: 'white',
                    color: '#667eea',
                    borderRadius: '6px',
                    cursor: 'pointer'
                  }}
                >
                  Export Data
                </button>
                
                <button
                  onClick={() => {
                    if (confirm('Reset all data? This cannot be undone.')) {
                      // Reset functionality
                      resetToDefaults();
                    }
                  }}
                  style={{
                    padding: '8px 16px',
                    border: '1px solid #dc2626',
                    background: 'white',
                    color: '#dc2626',
                    borderRadius: '6px',
                    cursor: 'pointer'
                  }}
                >
                  Reset All Data
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'about' && (
          <div>
            <h2 style={{ color: '#333', marginBottom: '24px' }}>ℹ️ About CheckYourMate</h2>
            
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '32px',
              textAlign: 'center',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
            }}>
              <div style={{ fontSize: '64px', marginBottom: '16px' }}>♟️💕</div>
              <h3 style={{ margin: '0 0 16px 0', color: '#333' }}>
                CheckYourMate v0.1.0
              </h3>
              <p style={{ color: '#666', marginBottom: '24px', lineHeight: '1.6' }}>
                A relationship-first chess time management extension. Created by someone who understood 
                the struggle of chess addiction affecting relationships. CheckYourMate uses empathy, 
                humor, and gentle accountability to help you maintain balance.
              </p>
              
              <div style={{ 
                background: '#f8f9fa', 
                border: '1px solid #e9ecef',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '24px',
                textAlign: 'left'
              }}>
                <h4 style={{ margin: '0 0 12px 0', color: '#333' }}>The Real Story</h4>
                <p style={{ margin: 0, fontSize: '14px', color: '#666', lineHeight: '1.5' }}>
                  A junior programmer from China created this for her chess-addicted boyfriend. 
                  Instead of complaining about his hours on chess.com, she coded a solution that works 
                  through partnership and consent, not forced blocking. It saved their relationship.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <a 
                  href="https://github.com/evatitan/CheckYourMate" 
                  target="_blank"
                  style={{
                    padding: '8px 16px',
                    border: '1px solid #667eea',
                    background: 'white',
                    color: '#667eea',
                    borderRadius: '6px',
                    textDecoration: 'none'
                  }}
                >
                  GitHub
                </a>
                <a 
                  href="#" 
                  style={{
                    padding: '8px 16px',
                    border: '1px solid #667eea',
                    background: 'white',
                    color: '#667eea',
                    borderRadius: '6px',
                    textDecoration: 'none'
                  }}
                >
                  Support
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CheckYourMateOptions;
