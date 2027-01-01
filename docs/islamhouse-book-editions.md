# Additional published editions

The 19 Arabic Haramain books and their original PDF/cache identities are unchanged.
Two titles now have supplemental translations from IslamHouse, with the PDF
served directly from its official CDN. No PDF is redistributed in the repo.
Small WebP thumbnails are unaltered first-page artwork from the checked
publisher PDFs, rendered at 480px maximum edge; the actual books remain with
their publisher. Each supplemental detail links to its edition catalog.

## Checks (2027-01-02)

- All 18 official PDF downloads returned HTTP 200 and CORS `*`; exact byte
  count, page count, and SHA-256 are recorded in the catalog data. Download
  metadata is a snapshot, not a promise that a future publisher revision is
  byte-identical.
- Islam outline: checked all eleven translations of the proof-containing
  edition; the current Kurdish file is 192 pages and explicitly includes
  proofs (an older cached search result shows the short edition). The English
  cover has a non-English headline but the actual book is English, including
  the proof-containing title page and sections. Credits follow the external
  publisher rather than claiming a Haramain translation.
- Dua: Hindi, Malayalam, Urdu, and Sorani editions include the author's
  collection with its supporting materials. The Turkish author-abridged
  edition is labelled as such; English and Persian are publisher editions of
  the supplications only (not the Arabic introduction); their titles identify
  that distinction. No new rendered prayer text was generated.
- The Bengali listing links to a Swahili PDF; excluded despite the Bengali
  catalog label. No verified French, Spanish, Indonesian or Bengali dua
  edition was found. Arabic remains available in each language.
- The third untranslated Hajj book is unchanged. No previously translated
  Haramain editions have been replaced.

The source in a card is the specific external edition; the short library
footer is linked to both publishers. Saved-book storage remains keyed by the
original PDF URL.
