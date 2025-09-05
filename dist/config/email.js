// config for sending emails
import { Resend } from "resend";
export const resend = new Resend(process.env.RESEND_API_KEY);
// export const transporter = nodemailer.createTransport({
//   host: process.env.SMTP_HOST,
//   port: Number(process.env.SMTP_PORT) || 587,
//   secure: process.env.SMTP_PORT === "465", // true for 465, false for other ports
//   auth: {
//     user: process.env.SMTP_USER,
//     pass: process.env.SMTP_PASS,
//   },
// });
//# sourceMappingURL=email.js.map