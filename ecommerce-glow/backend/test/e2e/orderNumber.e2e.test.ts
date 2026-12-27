import { describe, expect, it } from "vitest";
import request from "supertest";
import { getApp, auth, registerAndLogin, seedProduct, seedTaxonomy } from "../helpers/api.js";
import { OrderModel } from "../../src/modules/order/order.model.js";
import { OrderCounterModel } from "../../src/modules/order/orderNumber.js";

/**
 * An order number is what a customer quotes and what an admin searches for.
 *
 * It used to be the tail of the record id: not sequential, and two orders could
 * look like fragments of the same id. These tests pin the series: allocated at
 * creation, one ahead of the last, and the same value on every surface.
 */
describe("E2E — order numbers", () => {
    const placeOrder = async (token: string, productId: string) => {
        const added = await request(getApp())
            .post("/cart")
            .set(auth(token))
            .send({ productId, quantity: 1 });
        expect(added.status).toBeLessThan(400);

        return request(getApp()).post("/order").set(auth(token)).send({
            address: "10 Somewhere Street, Cairo",
            phone: "01012345678",
            payment: "cash",
        });
    };

    it("gives two consecutive orders two different consecutive numbers", async () => {
        const user = await registerAndLogin();
        const taxonomy = await seedTaxonomy(user.id);
        const product = await seedProduct(user.id, taxonomy);

        const first = await placeOrder(user.token, String(product._id));
        const second = await placeOrder(user.token, String(product._id));

        expect(first.status).toBeLessThan(400);
        expect(second.status).toBeLessThan(400);

        const firstNumber = first.body?.data?.orderNumber;
        const secondNumber = second.body?.data?.orderNumber;

        expect(typeof firstNumber).toBe("number");
        expect(typeof secondNumber).toBe("number");
        expect(firstNumber).toBeGreaterThan(0);
        expect(secondNumber).toBe(firstNumber + 1);
        expect(secondNumber).not.toBe(firstNumber);

        // Stored, not derived: the number the response carried is the number on the record.
        const stored = await OrderModel.findById(second.body.data.orderId).select("orderNumber");
        expect(stored?.orderNumber).toBe(secondNumber);
    });

    it("keeps the series ahead of every number already issued", async () => {
        const user = await registerAndLogin();
        const taxonomy = await seedTaxonomy(user.id);
        const product = await seedProduct(user.id, taxonomy);

        const counter = await OrderCounterModel.findById("order");
        const before = counter?.seq ?? 0;

        const placed = await placeOrder(user.token, String(product._id));
        expect(placed.status).toBeLessThan(400);
        expect(placed.body.data.orderNumber).toBe(before + 1);
    });
});
