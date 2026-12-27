/**
 * Dev tool: render one order's invoice to a file so it can be inspected.
 * The shipping invoice goes through the same `createInvoice` the API calls.
 *
 *   npx tsx scripts/render-invoice.ts <orderId> <outputPath>
 */
import mongoose from "mongoose";
import { createInvoice } from "../src/shared/services/invoice.service.js";

const [orderId, output] = process.argv.slice(2);
if (!orderId || !output) {
    console.error("usage: tsx scripts/render-invoice.ts <orderId> <outputPath>");
    process.exit(1);
}

const uri = process.env.CONNECTED_WITH_DB || "mongodb://127.0.0.1:27099/glow";
await mongoose.connect(uri);
const order = await mongoose.connection.db!
    .collection("orders")
    .findOne({ _id: new mongoose.Types.ObjectId(orderId) });
if (!order) {
    console.error("no such order", orderId);
    process.exit(1);
}
const user = await mongoose.connection.db!
    .collection("users")
    .findOne({ _id: order.user });

await createInvoice(
    {
        shipping: { name: user?.userName, address: order.address, country: "EG" },
        items: order.products.map((line: any) => ({
            name: line.name,
            quantity: line.quantity,
            itemPrice: line.itemPrice,
            totalPrice: line.itemPrice * line.quantity,
        })),
        subTotal: order.price,
        paid: order.totalCents,
        invoiceNumber: String(order._id),
        orderNumber: String(order._id).slice(-8).toUpperCase(),
        issuedAt: order.createdAt,
        discount: order.discountCents,
        shippingCost: order.shippingCents,
        tax: order.taxCents,
        taxRate: order.taxRate,
        taxIncluded: true,
        store: { name: "Glow", address: "الإسكندرية، مصر" },
        paymentNote: "عند الاستلام",
    },
    output
);
console.log("rendered", output);
await mongoose.disconnect();
