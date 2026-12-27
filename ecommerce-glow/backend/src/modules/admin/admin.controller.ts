import { asyncHandler } from "../../shared/asyncHandler.js";
import { adminService } from "./admin.service.js";
import { auditService } from "../audit/audit.service.js";

export const dashboardStats = asyncHandler(async (req, res) => {
    const stats = await adminService.getDashboardStats({ days: req.query.days });

    return res.status(200).json({ success: true, data: stats });
});

export const allReviews = asyncHandler(async (req, res) => {
    const { reviews, meta } = await adminService.listReviews({
        page: req.query.page,
        limit: req.query.limit,
        rating: req.query.rating,
    });

    return res.status(200).json({ success: true, data: reviews, meta });
});

export const deleteReview = asyncHandler(async (req, res) => {
    const removed = await adminService.deleteReview(req.params.reviewId);

    await auditService.record({
        action: "review.deleted",
        resourceType: "review",
        resourceId: req.params.reviewId,
        before: removed,
        reason: req.body?.reason,
        req,
    });

    return res.status(200).json({ success: true, message: "review deleted successfully" });
});

export const catalogue = asyncHandler(async (req, res) => {
    const { products, meta } = await adminService.listCatalogue({
        page: req.query.page,
        limit: req.query.limit,
        keyword: req.query.keyword,
        isPublished: req.query.isPublished,
    });

    return res.status(200).json({ success: true, data: products, meta });
});

export const messages = asyncHandler(async (req, res) => {
    const { messages: rows, meta } = await adminService.listMessages({
        page: req.query.page,
        limit: req.query.limit,
        status: req.query.status,
    });

    return res.status(200).json({ success: true, data: rows, meta });
});

export const markMessage = asyncHandler(async (req, res) => {
    const message = await adminService.setMessageStatus({
        messageId: req.params.messageId,
        status: req.body.status,
    });

    await auditService.record({
        action: "contact.status",
        resourceType: "contact",
        resourceId: req.params.messageId,
        before: { status: message.status },
        reason: req.body?.reason,
        req,
    });

    return res.status(200).json({ success: true, data: message });
});
