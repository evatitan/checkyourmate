// CheckYourMate Partner Notifications - Webhook Integration
import type { PartnerSettings, DailyUsage, UserProfile } from '../types';

export interface NotificationData {
  type: 'limit_exceeded' | 'weekly_report' | 'setting_change';
  username: string;
  partnerName: string;
  timestamp: string;
  data: {
    dailyUsage?: DailyUsage;
    weeklyMinutes?: number;
    limitType?: 'daily' | 'weekly';
    newLimit?: number;
    message: string;
  };
}

export class PartnerNotificationService {
  private static instance: PartnerNotificationService;
  
  public static getInstance(): PartnerNotificationService {
    if (!PartnerNotificationService.instance) {
      PartnerNotificationService.instance = new PartnerNotificationService();
    }
    return PartnerNotificationService.instance;
  }

  async sendNotification(
    settings: PartnerSettings,
    userProfile: UserProfile,
    notificationData: NotificationData
  ): Promise<boolean> {
    if (!settings.notifications.enabled || !settings.notifications.webhookUrl.trim()) {
      return false;
    }

    try {
      const payload = this.formatPayload(settings.notifications.service, settings.notifications.format, notificationData);
      
      const response = await fetch(settings.notifications.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': settings.notifications.format === 'json' ? 'application/json' : 'text/plain',
          'User-Agent': 'CheckYourMate-Extension/1.0'
        },
        body: settings.notifications.format === 'json' ? JSON.stringify(payload) : payload
      });

      if (!response.ok) {
        console.error('Failed to send partner notification:', response.status, response.statusText);
        return false;
      }

      console.log('Partner notification sent successfully');
      return true;
    } catch (error) {
      console.error('Error sending partner notification:', error);
      return false;
    }
  }

  private formatPayload(service: string, format: string, data: NotificationData): any {
    const message = this.createMessage(data);
    
    switch (service) {
      case 'discord':
        return {
          embeds: [{
            title: '♟️ CheckYourMate Update',
            description: message,
            color: data.type === 'limit_exceeded' ? 15158332 : 3447003, // Red for exceeded, blue for others
            timestamp: data.timestamp,
            footer: {
              text: 'CheckYourMate Partner Mode'
            }
          }]
        };

      case 'slack':
        return {
          text: `♟️ CheckYourMate Update`,
          attachments: [{
            color: data.type === 'limit_exceeded' ? 'danger' : 'good',
            text: message,
            ts: Math.floor(new Date(data.timestamp).getTime() / 1000)
          }]
        };

      case 'telegram':
        return {
          text: `♟️ *CheckYourMate Update*\n\n${message}`,
          parse_mode: 'Markdown'
        };

      default: // custom or email
        if (format === 'json') {
          return {
            service: 'CheckYourMate',
            message: message,
            data: data
          };
        } else {
          return message;
        }
    }
  }

  private createMessage(data: NotificationData): string {
    const { username, partnerName } = data;
    
    switch (data.type) {
      case 'limit_exceeded':
        return `🚨 **${username}** has exceeded their ${data.data.limitType} chess limit!\n` +
               `Time played today: ${this.formatMinutes(data.data.dailyUsage?.totalMinutes || 0)}\n` +
               `${data.data.message}`;

      case 'weekly_report':
        return `📊 **Weekly Chess Report for ${username}**\n` +
               `Total time this week: ${this.formatMinutes(data.data.weeklyMinutes || 0)}\n` +
               `${data.data.message}`;

      case 'setting_change':
        return `⚙️ **${username}** wants to change their ${data.data.limitType} limit to ${this.formatMinutes(data.data.newLimit || 0)}\n` +
               `${data.data.message}`;

      default:
        return data.data.message;
    }
  }

  private formatMinutes(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    if (hours === 0) {
      return `${mins}m`;
    } else if (mins === 0) {
      return `${hours}h`;
    } else {
      return `${hours}h ${mins}m`;
    }
  }

  // Helper methods for common notifications
  async notifyLimitExceeded(
    settings: PartnerSettings,
    userProfile: UserProfile,
    dailyUsage: DailyUsage,
    limitType: 'daily' | 'weekly'
  ): Promise<boolean> {
    if (!settings.notifyOnExcess) return false;

    const notificationData: NotificationData = {
      type: 'limit_exceeded',
      username: userProfile.partnerName ? 'Your partner' : 'User',
      partnerName: userProfile.partnerName || 'Partner',
      timestamp: new Date().toISOString(),
      data: {
        dailyUsage,
        limitType,
        message: `They might need some support or a gentle reminder about healthy chess habits.`
      }
    };

    return this.sendNotification(settings, userProfile, notificationData);
  }

  async notifyWeeklyReport(
    settings: PartnerSettings,
    userProfile: UserProfile,
    weeklyMinutes: number
  ): Promise<boolean> {
    if (!settings.weeklyReports) return false;

    const notificationData: NotificationData = {
      type: 'weekly_report',
      username: userProfile.partnerName ? 'Your partner' : 'User',
      partnerName: userProfile.partnerName || 'Partner',
      timestamp: new Date().toISOString(),
      data: {
        weeklyMinutes,
        message: weeklyMinutes > (userProfile.weeklyLimit || 600) 
          ? 'This week was above their goal. Maybe plan some fun activities together?'
          : 'Great week! They stayed within their limits. 🎉'
      }
    };

    return this.sendNotification(settings, userProfile, notificationData);
  }

  async notifySettingChange(
    settings: PartnerSettings,
    userProfile: UserProfile,
    limitType: 'daily' | 'weekly',
    newLimit: number
  ): Promise<boolean> {
    if (!settings.allowLimitApproval) return false;

    const notificationData: NotificationData = {
      type: 'setting_change',
      username: userProfile.partnerName ? 'Your partner' : 'User',
      partnerName: userProfile.partnerName || 'Partner',
      timestamp: new Date().toISOString(),
      data: {
        limitType,
        newLimit,
        message: 'Would you like to approve this change? You can discuss it together.'
      }
    };

    return this.sendNotification(settings, userProfile, notificationData);
  }

  // Webhook URL validators for popular services
  static validateWebhookUrl(url: string, service: string): { valid: boolean; message: string } {
    if (!url.trim()) {
      return { valid: false, message: 'Webhook URL is required' };
    }

    try {
      const parsedUrl = new URL(url);
      
      switch (service) {
        case 'discord':
          if (!parsedUrl.hostname.includes('discord.com') && !parsedUrl.hostname.includes('discordapp.com')) {
            return { valid: false, message: 'Must be a Discord webhook URL' };
          }
          break;
        case 'slack':
          if (!parsedUrl.hostname.includes('hooks.slack.com')) {
            return { valid: false, message: 'Must be a Slack webhook URL' };
          }
          break;
        case 'telegram':
          if (!parsedUrl.hostname.includes('api.telegram.org')) {
            return { valid: false, message: 'Must be a Telegram bot API URL' };
          }
          break;
      }
      
      return { valid: true, message: 'Valid webhook URL' };
    } catch {
      return { valid: false, message: 'Invalid URL format' };
    }
  }
}

export const partnerNotifications = PartnerNotificationService.getInstance();
