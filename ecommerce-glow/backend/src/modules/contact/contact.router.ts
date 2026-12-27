import { Router } from "express";
import { isValid } from "../../middleware/validation.middleware.js";
import { rateLimiter } from "../../middleware/security.middleware.js";
import { contactSchema } from "./contact.validation.js";
import { submitContact, subscribeNewsletter } from "./contact.controller.js";

const router = Router();

/**
 * POST /contact — public.
 * Throttled hard: an open mail relay is the first thing a bot will find.
 */
router.post(
    "/",
    rateLimiter({
        windowMs: 15 * 60_000,
        max: 5,
        message: "Too many messages sent — please try again later",
    }),
    isValid(contactSchema),
    submitContact
);

/** POST /contact/newsletter — the footer form, throttled like the form itself. */
router.post(
    "/newsletter",
    rateLimiter({
        windowMs: 15 * 60_000,
        max: 10,
        message: "Too many attempts — please try again later",
    }),
    subscribeNewsletter
);

export default router;
