import { asyncHandler } from "../../shared/asyncHandler.js";
import { contactService } from "./contact.service.js";
import Joi from "joi";

export const submitContact = asyncHandler(async (req, res) => {
    const { emailed } = await contactService.submit({
        name: req.body.name,
        email: req.body.email,
        subject: req.body.subject,
        message: req.body.message,
    });

    /*
     * Two true sentences, one for each case. The message is stored either way;
     * only the forwarding differs, and the sender is told which happened.
     */
    return res.status(201).json({
        success: true,
        emailed,
        message: emailed
            ? "Thanks — your message has been sent to the shop."
            : "Thanks — your message has been received. E-mail is not connected on this shop, so it will be read from the admin rather than arriving as an e-mail.",
    });
});

const newsletterSchema = Joi.object({
    email: Joi.string().email({ tlds: { allow: false } }).required().trim(),
}).required();

/** POST /contact/newsletter — keep the address, say what happened. */
export const subscribeNewsletter = asyncHandler(async (req, res) => {
    const { error, value } = newsletterSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });

    const { alreadySubscribed } = await contactService.subscribe(value.email);

    return res.status(alreadySubscribed ? 200 : 201).json({
        success: true,
        alreadySubscribed,
        message: alreadySubscribed
            ? "This address is already on the list."
            : "Added to the list.",
    });
});
