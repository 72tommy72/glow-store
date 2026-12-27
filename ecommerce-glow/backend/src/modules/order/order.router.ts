import { Router } from "express";
import { isAuthenticated } from "../../middleware/authentication.middleware.js";
import { requirePermission } from "../../middleware/permission.middleware.js";
import { PERMISSIONS } from "../../shared/permissions.js";
import { isValid } from "../../middleware/validation.middleware.js";
import { rateLimiter } from "../../middleware/security.middleware.js";
import {
    createOrderSchema,
    listAllOrdersSchema,
    orderIdSchema,
    trackOrderSchema,
    updateOrderStatusSchema,
} from "./order.validation.js";
import {
    allOrders,
    cancelOrder,
    createOrder,
    downloadInvoice,
    myOrders,
    paymentWebhook,
    singleOrder,
    trackOrder,
    updateOrderStatus,
} from "./order.controller.js";

const router = Router();

/** POST /order/webhook — stripe payment confirmation (raw body, no auth). */
router.post("/webhook", paymentWebhook);

/**
 * POST /order/track — public tracking, deliberately slow to walk.
 *
 * Eight attempts per IP per ten minutes: enough for a customer who mistypes
 * their own number twice, too few to enumerate eight hex characters.
 */
router.post(
    "/track",
    rateLimiter({ windowMs: 10 * 60_000, max: 8, message: "too many tracking attempts, try again later" }),
    isValid(trackOrderSchema),
    trackOrder
);

/** POST /order — place the current cart as an order. */
router.post("/", isAuthenticated, isValid(createOrderSchema), createOrder);

/** GET /order — order history of the signed-in user. */
router.get("/", isAuthenticated, myOrders);

/** GET /order/all — every order (admin). Declared before /:orderId on purpose. */
router.get(
    "/all",
    isAuthenticated,
    requirePermission(PERMISSIONS.ORDER_READ_ANY),
    isValid(listAllOrdersSchema),
    allOrders
);

/** PATCH /order/:orderId/status — move an order to shipped / delivered (admin). */
router.patch(
    "/:orderId/status",
    isAuthenticated,
    requirePermission(PERMISSIONS.ORDER_UPDATE_STATUS),
    isValid(updateOrderStatusSchema),
    updateOrderStatus
);

/** GET /order/:orderId/invoice — the invoice PDF, owner or admin only. */
router.get("/:orderId/invoice", isAuthenticated, isValid(orderIdSchema), downloadInvoice);

/** GET /order/:orderId — a single order, owner or admin only. */
router.get("/:orderId", isAuthenticated, isValid(orderIdSchema), singleOrder);

/** PATCH /order/:orderId — cancel an order and restore the stock. */
router.patch("/:orderId", isAuthenticated, isValid(orderIdSchema), cancelOrder);

export default router;
