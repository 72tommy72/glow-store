import { model, Schema, Types, type HydratedDocument, type Model } from "mongoose";

/**
 * One row per address that asked to hear from the shop.
 *
 * The footer form used to confirm success and store nothing, which is worse
 * than not having the form. This is where it goes now; unique on the address so
 * submitting twice is harmless.
 */
export interface INewsletterSubscriber {
    _id: Types.ObjectId;
    email: string;
    source: string;
    unsubscribedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

export type NewsletterSubscriberDocument = HydratedDocument<INewsletterSubscriber>;

const newsletterSchema = new Schema<INewsletterSubscriber>(
    {
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        source: { type: String, default: "footer" },
        unsubscribedAt: { type: Date },
    },
    { timestamps: true }
);

export const NewsletterSubscriber: Model<INewsletterSubscriber> = model<INewsletterSubscriber>(
    "NewsletterSubscriber",
    newsletterSchema
);
