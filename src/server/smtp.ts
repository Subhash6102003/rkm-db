import nodemailer, { type Transporter } from 'nodemailer';

export interface SmtpConfig {
  host?: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
}

export interface SentEmailRecord {
  id: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  sentAt: string;
  mode: 'smtp' | 'local-capture';
}

export class SmtpMailerService {
  private transporter: Transporter;
  private config: SmtpConfig;
  private recentEmails: SentEmailRecord[] = [];

  constructor() {
    this.config = {
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
      from: process.env.SMTP_FROM || 'RKMdb Auth <noreply@rkmdb.dev>',
    };

    if (this.config.host && this.config.user && this.config.pass) {
      this.transporter = nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        auth: {
          user: this.config.user,
          pass: this.config.pass,
        },
      });
    } else {
      // Local JSON capture transport when external SMTP credentials are not set
      this.transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
    }
  }

  public isLiveSmtpConfigured(): boolean {
    return Boolean(this.config.host && this.config.user && this.config.pass);
  }

  public async sendOtpEmail(to: string, otpCode: string): Promise<SentEmailRecord> {
    const subject = `Your RKMdb verification code: ${otpCode}`;
    const text = `Your RKMdb one-time login code is: ${otpCode}\n\nThis code expires in 10 minutes. If you did not request this, you can safely ignore this email.`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#09090b; color:#fafafa; padding:32px; border-radius:8px; max-width:480px;">
        <div style="font-size:12px; letter-spacing:0.12em; color:#e5a952; text-transform:uppercase; margin-bottom:12px;">RKMdb Authentication</div>
        <h2 style="margin:0 0 12px; font-size:20px;">One-Time Verification Code</h2>
        <p style="color:#a1a1aa; font-size:14px; line-height:1.5;">Use the code below to sign in to your RKMdb workspace:</p>
        <div style="margin:24px 0; padding:16px; background:#111114; border:1px solid #27272a; border-radius:6px; text-align:center; font-family:monospace; font-size:28px; font-weight:700; letter-spacing:0.25em; color:#e5a952;">
          ${otpCode}
        </div>
        <p style="color:#71717a; font-size:12px;">Valid for 10 minutes. Powered by RKMdb SMTP Auth Service.</p>
      </div>
    `;

    const info = await this.transporter.sendMail({
      from: this.config.from,
      to,
      subject,
      text,
      html,
    });

    const record: SentEmailRecord = {
      id: info.messageId || `msg_${Date.now()}`,
      to,
      subject,
      text,
      html,
      sentAt: new Date().toISOString(),
      mode: this.isLiveSmtpConfigured() ? 'smtp' : 'local-capture',
    };

    this.recentEmails.unshift(record);
    if (this.recentEmails.length > 20) {
      this.recentEmails.pop();
    }

    return record;
  }

  public async sendWelcomeEmail(to: string, name: string): Promise<SentEmailRecord> {
    const subject = 'Welcome to RKMdb — Unified AI Memory';
    const text = `Hi ${name || 'Builder'},\n\nYour RKMdb account is active. You can now create memory stores, test bitemporal facts, and deploy to Render + Supabase.`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#09090b; color:#fafafa; padding:32px; border-radius:8px; max-width:480px;">
        <div style="font-size:12px; letter-spacing:0.12em; color:#e5a952; text-transform:uppercase; margin-bottom:12px;">RKMdb Cloud</div>
        <h2 style="margin:0 0 12px; font-size:20px;">Welcome to RKMdb</h2>
        <p style="color:#a1a1aa; font-size:14px; line-height:1.6;">Hi ${name || 'Builder'}, your account is verified and ready.</p>
        <p style="color:#71717a; font-size:12px; margin-top:24px;">RKMdb · Single-Binary AI Memory Infrastructure</p>
      </div>
    `;

    const info = await this.transporter.sendMail({
      from: this.config.from,
      to,
      subject,
      text,
      html,
    });

    const record: SentEmailRecord = {
      id: info.messageId || `msg_${Date.now()}`,
      to,
      subject,
      text,
      html,
      sentAt: new Date().toISOString(),
      mode: this.isLiveSmtpConfigured() ? 'smtp' : 'local-capture',
    };

    this.recentEmails.unshift(record);
    if (this.recentEmails.length > 20) {
      this.recentEmails.pop();
    }

    return record;
  }

  public getRecentEmails(): SentEmailRecord[] {
    return this.recentEmails;
  }
}
