import mongoose, { model, Schema, Types, type HydratedDocument, type Model } from "mongoose";
import {
    ORDER_STATUS,
    PAYMENT_METHODS,
    type OrderStatus,
    type PaymentMethod,
} from "../../shared/constants.js";

export interface IOrderItem {
    productId: Types.ObjectId;
    quantity: number;
    name: string;
    itemPrice: number;
    totalPrice: number;
}

export interface IOrderCoupon {
    id?: Types.ObjectId;
    name?: string;
    discount?: number;
}

export interface IOrder {
    _id: Types.ObjectId;
    /**
     * The number a customer quotes. Allocated from one series at creation and
     * never derived from the id, so it is sequential, readable and stable.
     */
    orderNumber?: number;
    user?: Types.ObjectId;
    products: IOrderItem[];
    invoice?: { id?: string; url?: string };
    /**
     * Whether the invoice PDF exists, on the order rather than only in a log
     * line. An order that silently produced no invoice is exactly the failure
     * nobody notices until the customer asks for one.
     */
    invoiceStatus: "pending" | "ready" | "failed";
    invoiceError?: string;
    /**
     * Whether the customer's copy of the invoice was actually mailed, on the
     * order rather than only in a log line. "skipped" means no mailbox is
     * configured - which is the state a shop runs in until it has one.
     */
    mailStatus: "pending" | "sent" | "skipped" | "failed";
    mailError?: string;
    address: string;
    phone: string;
    /** Sum of line totals, before discount, shipping and tax. */
    price: number;
    /** Absolute discount taken off the subtotal. */
    discountCents: number;
    /** Resolved at checkout and stored, because rates change and an invoice must not. */
    shippingCents: number;
    shippingMethod?: { id?: Types.ObjectId; name?: string };
    taxCents: number;
    taxRate: number;
    /** The figure actually charged. Stored, never recomputed on read. */
    totalCents: number;
    status: OrderStatus;
    payment: PaymentMethod;
    /** Set by the stripe webhook once the payment really succeeds. */
    isPaid: boolean;
    paidAt?: Date;
    paymentSessionId?: string;
    coupon?: IOrderCoupon;
    createdAt: Date;
    updatedAt: Date;
}

export interface IOrderVirtuals {
    /** Order total once the coupon discount is applied. */
    finalPrice: number;
}

export type OrderModelType = Model<IOrder, Record<string, never>, Record<string, never>, IOrderVirtuals>;
export type OrderDocument = HydratedDocument<IOrder, IOrderVirtuals>;

export const orderSchema = new Schema<
    IOrder,
    OrderModelType,
    Record<string, never>,
    Record<string, never>,
    IOrderVirtuals
>(
    {
        user: { type: Schema.Types.ObjectId, ref: "User" },
        // Sparse: orders created before the series existed carry no number
        // until the backfill fills them in.
        orderNumber: { type: Number, unique: true, sparse: true, min: 1 },
        products: [
            {
                _id: false,
                productId: { type: Schema.Types.ObjectId, ref: "Product" },
                quantity: { type: Number, min: 1 },
                name: String,
                itemPrice: Number,
                totalPrice: Number,
            },
        ],
        invoice: { id: String, url: String },
        invoiceStatus: {
            type: String,
            enum: ["pending", "ready", "failed"],
            default: "pending",
        },
        invoiceError: { type: String },
        mailStatus: {
            type: String,
            enum: ["pending", "sent", "skipped", "failed"],
            default: "pending",
        },
        mailError: { type: String },
        address: { type: String, required: true },
        phone: { type: String, required: true },
        price: { type: Number, required: true },
        discountCents: { type: Number, default: 0, min: 0 },
        shippingCents: { type: Number, default: 0, min: 0 },
        shippingMethod: {
            id: { type: Schema.Types.ObjectId, ref: "ShippingMethod" },
            name: { type: String },
        },
        taxCents: { type: Number, default: 0, min: 0 },
        taxRate: { type: Number, default: 0, min: 0 },
        totalCents: { type: Number, default: 0, min: 0 },
        status: {
            type: String,
            enum: Object.values(ORDER_STATUS),
            default: ORDER_STATUS.PLACED,
        },
        payment: {
            type: String,
            enum: Object.values(PAYMENT_METHODS),
            default: PAYMENT_METHODS.CASH,
        },
        isPaid: { type: Boolean, default: false },
        paidAt: { type: Date },
        paymentSessionId: { type: String },
        coupon: {
            id: { type: Schema.Types.ObjectId, ref: "Coupon" },
            name: String,
            discount: { type: Number, min: 1, max: 100 },
        },
    },
    { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true }, strictQuery: true }
);

/**
 * Kept for the existing clients that read it. New code should read
 * `totalCents`, which is stored: a recomputed total drifts the moment a tax or
 * shipping rule changes, and last year's invoice must not change.
 */
orderSchema.virtual("finalPrice").get(function getFinalPrice(this: IOrder): number {
    if (this.totalCents) return this.totalCents;

    const discount = this.coupon?.discount;
    if (!discount) return this.price;

    return Number(Number.parseFloat(String(this.price - (this.price * discount) / 100)).toFixed(2));
});

// Every customer-facing list is "my orders, newest first"; every admin list
// filters by status. Neither had an index.
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ paymentSessionId: 1 }, { sparse: true });

export const OrderModel =
    (mongoose.models.Order as OrderModelType) ?? model<IOrder, OrderModelType>("Order", orderSchema);
