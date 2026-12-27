import mongoose, { model, Schema } from "mongoose";

/**
 * The order number is a human series, not an id.
 *
 * It used to be the tail of the ObjectId, which meant a customer quoted
 * "#9E9C7B" and an admin searched for it: not sequential, not guessable, and
 * four seeded orders all read as fragments of one record id. The series lives
 * in its own counter document so a number is allocated atomically, in order,
 * and never depends on what an id happens to end with.
 */
export interface IOrderCounter {
    _id: string;
    seq: number;
}

const counterSchema = new Schema<IOrderCounter>(
    {
        _id: { type: String, required: true },
        seq: { type: Number, default: 0, min: 0 },
    },
    { versionKey: false }
);

export const OrderCounterModel =
    (mongoose.models.OrderCounter as mongoose.Model<IOrderCounter>) ??
    model<IOrderCounter>("OrderCounter", counterSchema);

const COUNTER_ID = "order";

/** Next number in the series. Atomic, so two simultaneous orders never share one. */
export const allocateOrderNumber = async (): Promise<number> => {
    const doc = await OrderCounterModel.findOneAndUpdate(
        { _id: COUNTER_ID },
        { $inc: { seq: 1 } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return doc?.seq ?? 1;
};

/** Six digits, so every number in the queue is the same width and sorts by eye. */
export const formatOrderNumber = (value?: number | string | null): string => {
    if (value === undefined || value === null || value === "") return "";

    const numeric = Number(value);
    return Number.isFinite(numeric) ? String(numeric).padStart(6, "0") : String(value);
};

/**
 * Moves the series past numbers that already exist. Used by the backfill so a
 * database that predates the counter does not hand out a number twice.
 */
export const raiseOrderNumberFloor = async (floor: number): Promise<void> => {
    await OrderCounterModel.updateOne(
        { _id: COUNTER_ID },
        { $max: { seq: floor } },
        { upsert: true }
    );
};
