/**
 * Telegram Notification Service
 * Sends notifications to admin via Telegram Bot
 */

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "7625792856:AAEqRBiV39gb_3a0PScpiOZBeh4fzkD6GJE";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "8357410084";

interface RegistrationRequestData {
  fullName: string;
  email: string;
  organization?: string;
  position?: string;
  reason?: string;
}

/**
 * Send notification to admin when a new registration request is submitted
 */
export async function notifyNewRegistrationRequest(data: RegistrationRequestData) {
  try {
    const message = `
🔔 <b>New User Registration Request</b>

👤 <b>Name:</b> ${data.fullName}
📧 <b>Email:</b> ${data.email}
${data.organization ? `🏢 <b>Organization:</b> ${data.organization}\n` : ''}${data.position ? `💼 <b>Position:</b> ${data.position}\n` : ''}${data.reason ? `📝 <b>Reason:</b> ${data.reason}\n` : ''}
⏰ <b>Submitted:</b> ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Riyadh' })}

👉 Go to Settings → Registration Requests to review and approve.
    `.trim();

    const response = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: 'HTML',
        }),
      }
    );

    const result = await response.json();
    
    if (!result.ok) {
      console.error('Failed to send Telegram notification:', result);
      return false;
    }
    
    console.log('Telegram notification sent successfully');
    return true;
  } catch (error) {
    console.error('Error sending Telegram notification:', error);
    return false;
  }
}

/**
 * Send notification when a registration request is approved
 */
export async function notifyRegistrationApproved(data: {
  fullName: string;
  email: string;
  username: string;
  role: string;
}) {
  try {
    const message = `
✅ <b>Registration Request Approved</b>

👤 <b>User:</b> ${data.fullName}
📧 <b>Email:</b> ${data.email}
🔑 <b>Username:</b> ${data.username}
👔 <b>Role:</b> ${data.role}
⏰ <b>Approved:</b> ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Riyadh' })}

Account created successfully! 🎉
    `.trim();

    const response = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: 'HTML',
        }),
      }
    );

    const result = await response.json();
    return result.ok;
  } catch (error) {
    console.error('Error sending Telegram notification:', error);
    return false;
  }
}
