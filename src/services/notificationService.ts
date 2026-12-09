export interface NotificationProvider {
  sendPush(recipientId: string, title: string, message: string): Promise<void>
  sendSMS(phone: string, message: string): Promise<void>
}

export class EnvironmentNotificationProvider implements NotificationProvider {
  async sendPush(): Promise<void> {
    if (!import.meta.env.VITE_PUSH_PROVIDER_URL) return
    throw new Error('Push provider adapter is not configured.')
  }

  async sendSMS(): Promise<void> {
    if (!import.meta.env.VITE_SMS_PROVIDER_URL) return
    throw new Error('SMS provider adapter is not configured.')
  }
}

export const notificationProvider = new EnvironmentNotificationProvider()
