import fs from "fs";
import path from "path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import { formatDate, formatNumber, formatPrice } from "../lib/format.js";

/**
 * Invoice rendering for an Arabic-first shop.
 *
 * Money, quantities and dates come from `../lib/format.js`, which mirrors the
 * storefront's own formatters, so a printed invoice and the page it came from
 * can never disagree about a number.
 *
 * The PDF library shapes Arabic correctly but lays a right-to-left run out in
 * reverse, which has two consequences this file has to undo:
 *
 *  - a phrase loses one separator when the run is reversed, so the last gap is
 *    doubled and the reversal consumes the copy;
 *  - digits inside an Arabic run are reversed with it, so every run of digits -
 *    Latin or Arabic-Indic - is reversed before drawing, which makes it read in
 *    the order the storefront prints it.
 *
 * Latin text (the shop name, the order number) keeps the PDF's own fonts.
 */
/**
 * The fonts live in `assets/fonts` at the package root, next to `src` and
 * `dist`. The compiled file sits one level deeper than the source file, so a
 * single relative path is right in exactly one of the two. Resolve from the
 * working directory first (how both `npm run dev` and `npm start` are run) and
 * keep the source-relative paths as the fallback, so neither build can lose
 * the font and fail every invoice.
 */
const HERE = path.dirname(fileURLToPath(import.meta.url));
const FONT_DIR =
    [
        path.resolve(process.cwd(), "assets/fonts"),
        path.resolve(HERE, "../../../assets/fonts"),
        path.resolve(HERE, "../../../../assets/fonts"),
    ].find((dir) => fs.existsSync(path.join(dir, "NotoSansArabic-Regular.ttf"))) ??
    path.resolve(process.cwd(), "assets/fonts");
const FONT_REGULAR = path.join(FONT_DIR, "NotoSansArabic-Regular.ttf");
const FONT_BOLD = path.join(FONT_DIR, "NotoSansArabic-Bold.ttf");

const ARABIC = /[\u0600-\u06FF]/;
/**
 * A run of Arabic-Indic digits. Latin runs (the money, which the storefront
 * prints in Latin digits) are already laid out left to right by the library's
 * own bidirectional pass and must be left alone.
 */
const DIGIT_RUN = /[\u0660-\u0669\u06F0-\u06F9]+/g;

const arText = (value?: string): string => {
    const text = value ?? "";
    if (!ARABIC.test(text)) return text;

    /* Arabic-Indic digits are reversed with the run they sit in; reversing
       them here cancels that, so they read in the order the storefront
       prints them. */
    const digits = text.replace(DIGIT_RUN, (run) => [...run].reverse().join(""));

    /* The same reversal eats one separator at the run's edge. */
    return digits.replace(/\s+(\S+)\s*$/, "  $1");
};

const PAGE_MARGIN = 50;
const TABLE_TOP = 330;
const ROW_HEIGHT = 30;
const FOOTER_Y = 758;

export interface InvoiceItem {
    name?: string;
    quantity?: number;
    itemPrice?: number;
    totalPrice?: number;
}

export interface InvoiceInput {
    shipping: { name?: string; address?: string; country?: string };
    items: InvoiceItem[];
    subTotal: number;
    paid: number;
    /** The internal id, kept for the record. */
    invoiceNumber: string;
    /** The number the customer quotes, printed on the document. */
    orderNumber?: string;
    /** The order's own date, not the moment the PDF happened to be made. */
    issuedAt?: Date;
    discount?: number;
    shippingCost?: number;
    tax?: number;
    taxRate?: number;
    taxIncluded?: boolean;
    store?: { name?: string; address?: string };
    paymentNote?: string;
}

type Doc = PDFKit.PDFDocument;

const COUNTRY_NAMES: Record<string, string> = { EG: "مصر", SA: "السعودية", AE: "الإمارات" };

const countryName = (code?: string): string =>
    (code && COUNTRY_NAMES[code.toUpperCase()]) || code || "";

/** Latin values (the order number) keep the PDF's own face. */
const fontFor = (doc: Doc, value: string, bold = false): Doc =>
    doc.font(ARABIC.test(value) ? "body" : bold ? "Helvetica-Bold" : "Helvetica");

const drawHorizontalRule = (doc: Doc, y: number): void => {
    doc.strokeColor("#aaaaaa").lineWidth(1).moveTo(50, y).lineTo(550, y).stroke();
};

const drawHeader = (doc: Doc, store: { name?: string; address?: string }): void => {
    const name = store.name ?? "Glow";

    // The shop name is Latin in the brand, so it keeps the PDF's own face.
    doc.font("Helvetica-Bold").fontSize(20).fillColor("#444444").text(name, 50, 57);

    if (store.address) {
        doc.font("body").fontSize(10).text(arText(store.address), 300, 65, {
            width: 250,
            align: "right",
        });
    }
};

const drawCustomerInformation = (doc: Doc, invoice: InvoiceInput): void => {
    doc.font("body").fontSize(20).fillColor("#444444").text(arText("فاتورة"), 50, 160);
    drawHorizontalRule(doc, 185);

    const top = 200;
    const row = (label: string, value: string, y: number) => {
        doc.font("body").fontSize(10).fillColor("#444444").text(arText(label), 50, y);
        fontFor(doc, value).fontSize(10).fillColor("#111111").text(arText(value), 150, y);
    };

    row("رقم الطلب", invoice.orderNumber ?? String(invoice.invoiceNumber), top);
    row("التاريخ", formatDate(invoice.issuedAt ?? new Date()), top + 15);
    row("الإجمالي", formatPrice(Number(invoice.paid ?? 0)), top + 30);
    if (invoice.paymentNote) row("الدفع", invoice.paymentNote, top + 45);

    /* Right-hand column: who it is going to, right-aligned like the address block. */
    const column = { width: 250, align: "right" as const };
    /* A customer may write their name in Latin, and the Arabic face has no
       Latin glyphs - the name came out as empty boxes. Pick the face from the
       text, the same way the money rows already do. */
    const customerName = invoice.shipping.name ?? "";
    fontFor(doc, customerName).fontSize(11).fillColor("#111111")
        .text(arText(customerName), 300, top, column);
    fontFor(doc, invoice.shipping.address ?? "").fontSize(10).fillColor("#444444")
        .text(arText(invoice.shipping.address), 300, top + 18, column);
    fontFor(doc, countryName(invoice.shipping.country)).fontSize(10).fillColor("#444444")
        .text(arText(countryName(invoice.shipping.country)), 300, top + 46, column);

    drawHorizontalRule(doc, 276);
};

const drawItemsTable = (doc: Doc, invoice: InvoiceInput): void => {
    const headers = ["الصنف", "سعر الوحدة", "الكمية", "الإجمالي"];
    doc.font("body").fontSize(10).fillColor("#444444");
    doc.text(arText(headers[0]!), 50, TABLE_TOP, { width: 220 });
    doc.text(arText(headers[1]!), 280, TABLE_TOP, { width: 100, align: "right" });
    doc.text(arText(headers[2]!), 380, TABLE_TOP, { width: 70, align: "right" });
    doc.text(arText(headers[3]!), 0, TABLE_TOP, { align: "right" });
    drawHorizontalRule(doc, TABLE_TOP + 20);

    const items = invoice.items ?? [];
    let y = TABLE_TOP + 20;

    items.forEach((item) => {
        y += ROW_HEIGHT;
        doc.font("body").fontSize(10).fillColor("#111111")
            .text(arText(item.name), 50, y, { width: 220 });
        doc.font("body").text(arText(formatPrice(Number(item.itemPrice ?? 0))), 280, y, { width: 100, align: "right" });
        doc.font("body").text(arText(formatNumber(Number(item.quantity ?? 0))), 380, y, { width: 70, align: "right" });
        doc.font("body").text(arText(formatPrice(Number(item.totalPrice ?? 0))), 0, y, { align: "right" });
        drawHorizontalRule(doc, y + 20);
    });

    /**
     * The tax line is the one label with a number inside it. The library
     * reverses a Latin number that sits between two Arabic words and drops the
     * percent sign on the wrong side of it, so the pieces are measured and
     * placed by hand: the words stay right-to-left, the number stays 14, and
     * the sign stays to its left.
     */
    const taxLabel = (rate: number, included: boolean, y: number) => {
        doc.font("body").fontSize(10).fillColor("#444444");
        const gap = doc.widthOfString(" ");
        const pieces: { text: string; gapBefore: boolean }[] = [
            { text: "ضريبة", gapBefore: false },
            { text: formatNumber(rate), gapBefore: true },
            { text: "٪", gapBefore: false },
        ];
        if (included) pieces.push({ text: "مشمولة", gapBefore: true });

        const widths = pieces.map((piece) => doc.widthOfString(piece.text));
        const total =
            widths.reduce((sum, width) => sum + width, 0) +
            pieces.filter((piece) => piece.gapBefore).length * gap;

        let cursor = 250 + 120 - total;
        pieces.forEach((piece, index) => {
            if (piece.gapBefore) cursor += gap;
            doc.text(piece.text, cursor, y, { lineBreak: false });
            cursor += widths[index]!;
        });
    };

    const money = (label: string, value: string, bold = false) => {
        y += 22;
        doc.font("body").fontSize(10).fillColor(bold ? "#111111" : "#444444");
        doc.text(arText(label), 250, y, { width: 120, align: "right" });
        doc.text(arText(value), 0, y, { align: "right" });
    };

    money("الإجمالي الفرعي", formatPrice(Number(invoice.subTotal ?? 0)));
    if ((invoice.discount ?? 0) > 0) money("الخصم", `- ${formatPrice(Number(invoice.discount ?? 0))}`);
    money(
        "التوصيل",
        (invoice.shippingCost ?? 0) > 0 ? formatPrice(Number(invoice.shippingCost ?? 0)) : "مجاناً"
    );

    if ((invoice.tax ?? 0) > 0) {
        y += 22;
        taxLabel(Number(invoice.taxRate ?? 0), Boolean(invoice.taxIncluded), y);
        doc.font("body").fontSize(10).fillColor("#444444")
            .text(arText(formatPrice(Number(invoice.tax ?? 0))), 0, y, { align: "right" });
    }

    money("الإجمالي", formatPrice(Number(invoice.paid ?? 0)), true);
};

const drawFooter = (doc: Doc, store: { name?: string; address?: string }): void => {
    const line = store.address ?? store.name ?? "Glow";

    doc.font("body").fontSize(9).fillColor("#666666").text(arText(line), 50, FOOTER_Y, {
        align: "center",
        width: 500,
        lineBreak: false,
    });
};

export const createInvoice = (invoice: InvoiceInput, filePath: string): Promise<string> =>
    new Promise((resolve, reject) => {
        try {
            fs.mkdirSync(path.dirname(filePath), { recursive: true });

            const doc = new PDFDocument({ size: "A4", margin: PAGE_MARGIN, autoFirstPage: true });
            const stream = fs.createWriteStream(filePath);
            const store = invoice.store ?? {};

            doc.registerFont("body", FONT_REGULAR);
            doc.registerFont("bold", FONT_BOLD);

            doc.pipe(stream);
            drawHeader(doc, store);
            drawCustomerInformation(doc, invoice);
            drawItemsTable(doc, invoice);
            drawFooter(doc, store);
            doc.end();

            stream.on("finish", () => resolve(filePath));
            stream.on("error", reject);
        } catch (error) {
            reject(error);
        }
    });

export const removeInvoiceFile = (filePath: string): void => {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
};
