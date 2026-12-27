import { asyncHandler } from "../../shared/asyncHandler.js";
import { settingsService } from "./settings.service.js";
import { shippingService } from "../shipping/shipping.service.js";

/**
 * GET /settings/public — the handful of shop facts a page may state out loud.
 *
 * The terms, delivery and contact copy all read from here instead of typing
 * numbers into prose, so the page cannot drift from what checkout charges: the
 * delivery fee, the free-delivery threshold and the delivery windows are the
 * same records the order is priced from, and the return window is the same
 * setting the returns module enforces.
 *
 * Nothing private belongs here: no keys, no admin addresses, no other store
 * settings.
 */
export const publicSettings = asyncHandler(async (_req, res) => {
    const values = await settingsService.getMany([
        "store.name",
        "store.currency",
        "store.supportEmail",
        "orders.returnWindowDays",
        "shipping.freeThresholdCents",
        "tax.enabled",
        "tax.pricesIncludeTax",
    ]);

    /* Egypt only, and a subtotal of zero so the price shown is the real one. */
    const shippingMethods = await shippingService.quote({ country: "EG", subtotalCents: 0 });

    return res.status(200).json({
        success: true,
        data: {
            store: {
                name: values["store.name"],
                currency: values["store.currency"],
                supportEmail: values["store.supportEmail"],
            },
            orders: { returnWindowDays: values["orders.returnWindowDays"] },
            shipping: {
                freeThresholdCents: values["shipping.freeThresholdCents"],
                methods: shippingMethods,
            },
            tax: {
                enabled: values["tax.enabled"],
                pricesIncludeTax: values["tax.pricesIncludeTax"],
            },
        },
    });
});
