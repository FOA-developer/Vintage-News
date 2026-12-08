import "server-only";
import nodemailer from "nodemailer";

type Mail = { to: string; subject: string; text: string; html?: string };

/**
 * Send an email through the SMTP provider in env vars.
 * In development with no SMTP configured, the email is printed to the server console instead.
 */
export async function sendMail(mail: Mail): Promise<void> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM } = process.env;

  if (!SMTP_HOST) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `\n──────── EMAIL (dev: SMTP not configured) ────────\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n──────────────────────────────────────────────────\n`,
      );
      return;
    }
    throw new Error("Email is not configured: set SMTP_HOST and related variables.");
  }

  const port = Number(SMTP_PORT) || 587;
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
  });

  await transport.sendMail({ from: MAIL_FROM || SMTP_USER, ...mail });
}
