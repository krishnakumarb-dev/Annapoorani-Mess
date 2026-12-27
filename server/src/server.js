import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import nodemailer from 'nodemailer';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT || 5000);
const clientUrl = process.env.CLIENT_URL || true;
const enquiryWindow = new Map();
const retryDelay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const isRetryableMailError = (error) => {
  const responseCode = Number(error.responseCode);
  if (responseCode >= 400 && responseCode < 500) return true;

  // Retry transient connection failures only before DATA is sent. Once DATA has
  // started, SMTP may have accepted the message even if the connection dropped.
  const networkCodes = new Set([
    'ECONNECTION',
    'ETIMEDOUT',
    'ECONNRESET',
    'EHOSTUNREACH',
    'EAI_AGAIN',
    'ESOCKET',
    'ENOTFOUND',
  ]);
  const command = String(error.command || '').toUpperCase();
  return networkCodes.has(error.code) && !command.includes('DATA');
};

const sendMailWithRetry = async (createTransporter, message) => {
  for (let attempt = 0; ; attempt += 1) {
    const transporter = createTransporter();
    try {
      return await transporter.sendMail(message);
    } catch (error) {
      if (attempt >= 2 || !isRetryableMailError(error)) throw error;
      await retryDelay(400 * (attempt + 1));
    } finally {
      transporter.close();
    }
  }
};

app.use(cors({ origin: clientUrl }));
app.use(express.json({ limit: '12kb' }));

app.get('/api/health', (_request, response) => response.json({ ok: true, service: 'annapoorani-enquiries' }));

app.post('/api/enquiries', async (request, response) => {
  const ip = request.ip;
  const now = Date.now();
  const recent = enquiryWindow.get(ip) || [];
  const allowed = recent.filter((time) => now - time < 15 * 60 * 1000);
  if (allowed.length >= 6) return response.status(429).json({ message: 'Too many enquiries. Please try again in a little while.' });
  enquiryWindow.set(ip, [...allowed, now]);

  const { name, phone, details = '', website = '' } = request.body || {};
  if (typeof website === 'string' && website.trim()) return response.json({ message: 'Thank you. Your enquiry has been received.' });
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    return response.status(400).json({ message: 'Please enter your name.' });
  }
  if (typeof phone !== 'string' || phone.replace(/\D/g, '').length < 10 || phone.length > 30) {
    return response.status(400).json({ message: 'Please enter a valid phone number.' });
  }
  if (typeof details !== 'string' || details.length > 3000) {
    return response.status(400).json({ message: 'Please shorten the enquiry details and try again.' });
  }
  const requiredMailSettings = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'MAIL_TO', 'MAIL_FROM'];
  const missing = requiredMailSettings.filter((key) => !process.env[key]);
  if (missing.length) {
    console.error(`Email settings missing: ${missing.join(', ')}`);
    return response.status(503).json({ message: 'Email is not configured yet. Please contact the mess directly.' });
  }

  const smtpPort = Number(process.env.SMTP_PORT);
  const createTransporter = () => nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  });
  try {
    await sendMailWithRetry(createTransporter, {
      from: process.env.MAIL_FROM,
      to: process.env.MAIL_TO,
      subject: `Website enquiry from ${name.trim()}`,
      text: [
        'New enquiry for Annapoorani Mess',
        '',
        `Name: ${name.trim()}`,
        `Phone: ${phone.trim()}`,
        `Details: ${details.trim() || 'Not provided'}`,
      ].join('\n'),
    });
    return response.json({ message: 'Thank you. Your enquiry has been sent.' });
  } catch (error) {
    console.error('Enquiry email failed:', {
      message: error.message,
      code: error.code,
      command: error.command,
      responseCode: error.responseCode,
      response: error.response,
    });
    return response.status(502).json({ message: 'The email could not be sent right now. Please try again later.' });
  }
});

app.use((error, request, response, _next) => {
  if (!request.path.startsWith('/api/')) return response.status(500).end();
  const status = Number(error.status) || 500;
  console.error('Enquiry API request failed:', error.message);
  return response.status(status).json({
    message: status === 413
      ? 'The enquiry is too large. Please shorten the details and try again.'
      : 'The enquiry could not be processed. Please try again later.',
  });
});

if (!process.env.VERCEL && process.env.NODE_ENV === 'production') {
  const clientBuild = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist/client');
  if (existsSync(clientBuild)) {
    app.use(express.static(clientBuild));
    app.get(/.*/, (_request, response) => response.sendFile(path.join(clientBuild, 'index.html')));
  }
}

if (!process.env.VERCEL) {
  app.listen(port, () => console.log(`Enquiry API listening on http://localhost:${port}`));
}

export default app;
