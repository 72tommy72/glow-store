/**
 * Gives every order that predates the number series a real number.
 *
 * Orders are numbered in creation order, oldest first, so the queue reads the
 * way the shop grew. The counter is then moved past the last number handed out
 * here, so the next order placed continues the series instead of starting it
 * again.
 *
 * Idempotent: an order that already has a number is left alone, and running it
 * twice assigns nothing new.
 *
 * Usage:  npm run backfill:order-numbers
 */
import { connectDB, disconnectDB } from "../src/config/database.js";
import { OrderModel } from "../src/modules/order/order.model.js";
import { raiseOrderNumberFloor } from "../src/modules/order/orderNumber.js";
import { logger } from "../src/shared/logger.js";

const run = async () => {
    await connectDB();

    const missing = await OrderModel.find({
        $or: [{ orderNumber: { $exists: false } }, { orderNumber: null }],
    })
        .sort({ createdAt: 1, _id: 1 })
        .select("_id createdAt orderNumber");

    if (missing.length === 0) {
        const highest = await OrderModel.findOne({ orderNumber: { $exists: true } })
            .sort({ orderNumber: -1 })
            .select("orderNumber");

        if (highest?.orderNumber) await raiseOrderNumberFloor(highest.orderNumber);
        logger.info("no orders need a number", { highest: highest?.orderNumber ?? 0 });
        await disconnectDB();
        return;
    }

    /*
     * Continue after the highest number already in the collection, so a
     * half-migrated database cannot reissue a number somebody is holding.
     */
    const highest = await OrderModel.findOne({ orderNumber: { $exists: true } })
        .sort({ orderNumber: -1 })
        .select("orderNumber");
    let next = highest?.orderNumber ?? 0;

    for (const order of missing) {
        next += 1;
        order.orderNumber = next;
        await order.save();
    }

    await raiseOrderNumberFloor(next);
    logger.info("backfilled order numbers", { count: missing.length, from: next - missing.length + 1, to: next });

    await disconnectDB();
};

run().catch(async (error) => {
    logger.error("order number backfill failed", { reason: (error as Error).message });
    await disconnectDB().catch(() => undefined);
    process.exitCode = 1;
});
