import { model, Schema, Types, type HydratedDocument, type Model } from "mongoose";

/**
 * A message sent from the site's contact form.
 *
 * Stored before any mail is attempted, because the mail provider is optional:
 * on a shop with no mailbox configured, the message still exists and the owner
 * can read it, which is the difference between "received" and "lost". The
 * `emailed` flag records what actually happened rather than what was intended.
 */
export interface IContactMessage {
    _id: Types.ObjectId;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: "new" | "read" | "replied";
    emailed: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export type ContactMessageDocument = HydratedDocument<IContactMessage>;

const contactSchema = new Schema<IContactMessage>(
    {
        name: { type: String, required: true, trim: true, maxlength: 60 },
        email: { type: String, required: true, trim: true, lowercase: true },
        subject: { type: String, required: true, trim: true, maxlength: 120 },
        message: { type: String, required: true, trim: true, maxlength: 2000 },
        status: { type: String, enum: ["new", "read", "replied"], default: "new" },
        emailed: { type: Boolean, default: false },
    },
    { timestamps: true }
);

contactSchema.index({ createdAt: -1 });
contactSchema.index({ status: 1 });

export const ContactMessage: Model<IContactMessage> =
    model<IContactMessage>("ContactMessage", contactSchema);
