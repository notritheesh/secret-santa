import nodemailer from "nodemailer";

export async function sendMail(to: string, subject: string, text: string) {
  try {
    await nodemailer
      .createTransport({
        host: process.env.SMTP_HOST,
        port: 587,
        requireTLS: true,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })
      .sendMail({ from: process.env.SMTP_USER, to, subject, text });
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}
