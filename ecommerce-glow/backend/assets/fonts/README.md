# Invoice fonts

`NotoSansArabic-Regular.ttf` and `NotoSansArabic-Bold.ttf` are Google's Noto Sans
Arabic, used by the invoice renderer so Arabic product names, customer names and
addresses print as real glyphs instead of the empty boxes Helvetica gives.

The PDF library shapes Arabic correctly but lays glyphs out left to right, so
`invoice.service.ts` reverses the word order of right-to-left strings before
drawing them. Without that the words come out in reverse order.

Licence: SIL Open Font License 1.1 (https://scripts.sil.org/OFL).
