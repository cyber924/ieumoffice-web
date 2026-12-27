# MiloSoft browser engine upgrade

This web integration is pinned to IeumOffice v0.14.4 (cebd02dbd6537411fad659183639d327653acb0d, rhwp 0.9.1-ieum.59). The build fetches a pinned upstream snapshot and verifies the JavaScript and WASM hashes. The upstream Apache-2.0 notices and engine license are shipped beside the generated assets. The existing Firebase authentication, storage, AI API, Gemini routing and 30 skill definitions are not replaced.

## Supported workflows
- New DOCX/HWPX generation, independent parsing and saved-file validation.
- Imported DOCX paragraph and existing cell text editing; selected simple paragraph formatting. Original package adapter retains complex blocks and unchanged resources. New and imported documents may need review in Word.
- HWP is opened through the updated engine and converted to an HWPX working copy only when the export reports no content loss. Original files are never overwritten in place.
- HWPX/HWP native page preview, literal replace, page-fit, simple first-section table insertions, unique body phrase bolding, undo and validated HWP/HWPX downloads. Multi-section/nested/locked table structural editing is intentionally restricted.
- Fifteen document-tool entry points combine new local validation and existing assistant/skill/ribbon features. AI suggestions still require sign-in and user approval; a selected plain imported paragraph can be safely replaced. Privacy preview detects only common phone/email/resident number patterns; it does not sanitize a binary document.
- Desktop and mobile remain the MiloSoft interface, not the desktop IeumOffice application.

## Verification
From `web/`: `npm ci`, `npm run build`, `node --test tests/*.test.mjs`. For Chromium smoke testing use `npm run preview -- --host 127.0.0.1 --port 4173` and `npx playwright install chromium` then `node scripts/smoke-pro.mjs` (or supply CHROMIUM_PATH). The smoke creates and reopens actual binary/ZIP document files and checks viewport widths. Desktop Microsoft Word and Hancom application interoperability requires separate real application tests. Existing AI credentials are not used by the smoke test.
