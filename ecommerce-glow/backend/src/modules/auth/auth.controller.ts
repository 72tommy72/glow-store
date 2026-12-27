import { requireUser } from "../../shared/requireUser.js";
import { asyncHandler } from "../../shared/asyncHandler.js";
import { authService } from "./auth.service.js";
import { env } from "../../config/env.js";
import { isMailConfigured } from "../../shared/services/email.service.js";

export const register = asyncHandler(async (req, res) => {
    const { userName, email, password } = req.body;
    const { confirmationResent, emailSent, verificationRequired, user } =
        await authService.register({ userName, email, password });

    /*
     * Three outcomes, and each says what actually happened: a link was sent, a
     * link should have been sent but was not, or this shop does not ask for a
     * link at all because it has no mailbox. The last one is not an error and
     * must not read like one.
     */
    const message = !verificationRequired
        ? "Account created. Email verification is off on this shop, so you can sign in now."
        : emailSent
          ? confirmationResent
              ? "check your email"
              : "Sign up successful"
          : "Account created, but the confirmation email could not be sent. Ask for a new link shortly.";

    return res.status(confirmationResent ? 200 : 201).json({
        success: true,
        message,
        emailSent,
        verificationRequired,
        ...(user ? { user } : {}),
    });
});

/**
 * GET /auth/config - what the sign-in and sign-up screens need to know before
 * they write a sentence. Today that is one fact: does this shop ask people to
 * open a link before they can sign in. It follows the mail configuration.
 */
export const authConfig = asyncHandler(async (_req, res) => {
    return res.status(200).json({
        success: true,
        data: { verificationRequired: isMailConfigured() },
    });
});

export const activatedAccount = asyncHandler(async (req, res) => {
    await authService.activateAccount(req.params.activationCode);

    // send the browser to the front-end when a redirect target is configured
    if (env.confirmEmailRedirectUrl) {
        return res.redirect(env.confirmEmailRedirectUrl);
    }

    return res.status(200).json({
        success: true,
        message: "activated account now you can login ",
    });
});

export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const token = await authService.login({
        email,
        password,
        userAgent: req.headers["user-agent"],
    });

    /**
     * `token` is the field to read. `message` carried the JWT historically,
     * which is confusing everywhere else in the API — it is kept so the
     * deployed frontend keeps working, and should be treated as deprecated.
     */
    return res.status(200).json({
        success: true,
        token,
        data: { token },
        message: token,
    });
});

export const sendForgetPassword = asyncHandler(async (req, res) => {
    await authService.sendForgetPasswordCode(req.body.email);

    return res.status(200).json({ success: true, message: "reset password" });
});

export const resetPassword = asyncHandler(async (req, res) => {
    const { email, forgetCode, password } = req.body;
    await authService.resetPassword({ email, forgetCode, password });

    return res.json({ success: true, message: "Try To Login!" });
});

export const getProfile = asyncHandler(async (req, res) => {
    const user = await authService.getProfile(requireUser(req)._id);

    return res.status(200).json({ success: true, data: user });
});

export const logout = asyncHandler(async (req, res) => {
    await authService.logout({ token: req.token, userId: requireUser(req)._id });

    return res.status(200).json({ success: true, message: "logged out successfully" });
});

export const logoutFromAllDevices = asyncHandler(async (req, res) => {
    await authService.logoutFromAllDevices(requireUser(req)._id);

    return res.status(200).json({ success: true, message: "logged out from all devices" });
});

export const resendActivation = asyncHandler(async (req, res) => {
    await authService.resendActivation(req.body.email);

    // Deliberately identical whether or not the address is registered.
    return res.status(200).json({
        success: true,
        message: "If that address needs activating, a new link is on its way.",
    });
});
