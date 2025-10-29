import nodemailer from 'nodemailer';
import { env } from '../config/env';
export default class EmailService {
  private transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: env.EMAIL_HOST,
      port: env.EMAIL_PORT,
      secure: false,
      auth: {
        user: env.EMAIL_USER,
        pass: env.EMAIL_PASS,
      },
    });
  }

  public async sendVerificationEmail(to: string, token: string) {
    console.log('Sending verification email to:', to);
    console.log('Token:', token);
  }
}
