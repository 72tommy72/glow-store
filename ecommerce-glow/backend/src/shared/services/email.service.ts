import nodemailer from "nodemailer";
import { env } from "../../config/env.js";

export interface MailAttachment {
    path: string;
    contentType?: string;
    filename?: string;
}

export interface MailInput {
    to: string;
    subject: string;
    html?: string;
    /** Where replies should go when it is not the configured mailbox. */
    replyTo?: string;
    attachments?: MailAttachment[];
}

/**
 * Two ways out of this process, and the host decides which one is possible.
 *
 * SMTP needs ports 25, 465 or 587, which some hosts refuse to open outbound. The
 * HTTPS sender speaks the Brevo transactional API: a POST with an api-key header
 * and a JSON body. Any provider that implements the same shape works by pointing
 * MAIL_API_URL at it, and nothing else in this file changes.
 *
 * Whichever is configured, a send reports honestly whether it left. Callers use
 * that answer to decide what to tell the person on the other side; nothing here
 * pretends a mail arrived.
 */
export const isMailApiConfigured = (): boolean => Boolean(env.mail.apiKey);

export const isMailConfigured = (): boolean =>
    isMailApiConfigured() || Boolean(env.mail.host && env.mail.user && env.mail.password);

/** What the order record shows when a send was attempted. */
export type MailOutcome = "sent" | "skipped" | "failed";

export const mailOutcomeOf = (delivered: boolean): MailOutcome => {
    if (delivered) return "sent";
    return isMailConfigured() ? "failed" : "skipped";
};

const SEND_TIMEOUT_MS = 10_000;

/** Brevo-shaped transactional send over HTTPS. */
const sendViaApi = async ({ to, subject, html, replyTo }: MailInput): Promise<boolean> => {
    const body = {
        sender: {
            email: env.mail.from,
            ...(env.mail.fromName ? { name: env.mail.fromName } : {}),
        },
        to: [{ email: to }],
        subject,
        htmlContent: html ?? "",
        ...(replyTo ? { replyTo: { email: replyTo } } : {}),
    };

    const response = await fetch(`${env.mail.apiUrl}/v3/smtp/email`, {
        method: "POST",
        headers: {
            "api-key": String(env.mail.apiKey),
            "content-type": "application/json",
            accept: "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });

    if (!response.ok) {
        const detail = await response.text().catch(() => "");
        console.error(
            `\u274c Mail API refused ${to} (${response.status}): ${detail.slice(0, 300)}`
        );
        return false;
    }

    return true;
};

const createTransporter = () =>
    nodemailer.createTransport({
        host: env.mail.host,
        port: env.mail.port,
        secure: env.mail.secure,
        auth: {
            user: env.mail.user,
            pass: env.mail.password,
        },
    });

/** Sends an e-mail and reports whether the provider accepted it. */
export const sendEmail = async (input: MailInput): Promise<boolean> => {
    const { to, subject, html, replyTo, attachments } = input;

    if (!isMailConfigured()) {
        console.warn(`\u26a0\ufe0f  No mail provider is configured - nothing sent to ${to} ("${subject}")`);
        return false;
    }

    if (isMailApiConfigured()) {
        try {
            return await sendViaApi(input);
        } catch (error) {
            console.error("\u274c Mail API request failed:", (error as Error).message);
            return false;
        }
    }

    try {
        const transporter = createTransporter();
        const info = await transporter.sendMail({
            from: env.mail.from ?? env.mail.user,
            to,
            subject,
            html,
            ...(replyTo ? { replyTo } : {}),
            attachments,
        });

        return Boolean(info?.accepted?.length);
    } catch (error) {
        console.error("\u274c Failed to send email:", (error as Error).message);
        return false;
    }
};
