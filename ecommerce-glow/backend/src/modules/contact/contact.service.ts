import { env } from "../../config/env.js";
import { isMailConfigured, sendEmail } from "../../shared/services/email.service.js";
import { contactRepository } from "./contact.repository.js";
import { NewsletterSubscriber } from "./newsletter.model.js";
import { settingsService } from "../settings/settings.service.js";

export interface ContactInput {
    name: string;
    email: string;
    subject: string;
    message: string;
}

/** Escapes user input before it goes into the HTML body of the mail. */
const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const buildBody = ({ name, email, subject, message }: ContactInput): string => `
    <div style="font-family: system-ui, sans-serif; color: #111111; line-height: 1.6;">
        <h2 style="font-weight: 600; letter-spacing: -0.02em;">New message from the site</h2>
        <p><strong>From:</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p>
        <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 24px 0;" />
        <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
    </div>
`;

/**
 * Stores a contact message, then tries to forward it.
 *
 * The order matters: the row is written first, so a shop with no mailbox still
 * receives the message and the person who sent it is not told a lie. `emailed`
 * reports what actually happened; the reply says so either way.
 */
const submit = async (input: ContactInput): Promise<{ id: string; emailed: boolean }> => {
    const stored = await contactRepository.create({
        name: input.name,
        email: input.email,
        subject: input.subject,
        message: input.message,
    });

    const inbox = (await settingsService.get<string>("store.supportEmail")) || env.mail.user;

    if (!isMailConfigured() || !inbox) {
        return { id: String(stored._id), emailed: false };
    }

    const delivered = await sendEmail({
        to: inbox,
        subject: `[Contact] ${input.subject}`,
        html: buildBody(input),
        replyTo: input.email,
    });

    if (delivered) {
        await contactRepository.findByIdAndUpdate(stored._id, { emailed: true });
    }

    return { id: String(stored._id), emailed: delivered };
};

/**
 * Records a newsletter address.
 *
 * Idempotent by design: the same address twice is one row, and the caller is
 * told the truth either way. Nothing is sent from here, so a shop with no
 * mailbox still keeps the list.
 */
const subscribe = async (email: string): Promise<{ alreadySubscribed: boolean }> => {
    const existing = await NewsletterSubscriber.findOne({ email: email.toLowerCase() }).lean();
    if (existing) return { alreadySubscribed: true };

    await NewsletterSubscriber.create({ email: email.toLowerCase(), source: "footer" });
    return { alreadySubscribed: false };
};

export const contactService = { submit, subscribe };
