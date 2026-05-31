# Witty Interceptor

Have you ever wondered what's actually happening under the hood when your student portal loads? 

**Witty Interceptor** is a lightweight, developer-friendly browser extension built to intercept, decrypt, and display API traffic on the student portal in real-time. Whether you are debugging integration issues, analyzing network payloads, or just curious about how the portal communicates, this tool gives you a clean, front-row seat to the decrypted data.

---

## Key Features

*   **Real-Time Decryption:** Automatically decrypts AES-256-CBC encrypted requests and responses as you browse.
*   **Detached UI Panel:** Tired of popup windows closing when you click away? Open the UI in a dedicated, resizable window that stays put and appends new captures on the fly.
*   **Smart Auto-Refresh:** New captures show up instantly in the detached panel without resetting your scroll position or interrupting your flow.
*   **Local Storage Safeguard:** Keeps a rolling history of your last 20 captures so you don't clutter your browser storage.

---

## Requirements

Since this extension uses a Manifest V2 architecture to intercept early page network requests reliably:
*   **Supported Browser:** You'll need Firefox, or a Chromium-based browser (like Brave, Vivaldi, or Chromium Developer builds) that still has Manifest V2 support enabled.
*   **Standard Google Chrome:** The extension will **not** load on modern versions of consumer Google Chrome where Manifest V2 support has been fully deprecated.

---

## How to Install (Developer Mode)

Setting this up is quick and easy! Because this is a utility tool, you'll want to load it as an unpacked developer extension:

1.  **Open your browser's extension manager:**
    *   In **Firefox**, navigate to `about:debugging#/runtime-this-addon`.
    *   In an **MV2-capable Chromium browser**, navigate to `chrome://extensions` and toggle **Developer mode** (usually in the top right corner).
2.  **Load the extension:**
    *   In **Firefox**, click **Load Temporary Add-on...** and select the `manifest.json` file inside this repository's root folder.
    *   In **Chromium**, click **Load unpacked** and select the root folder of this repository (the folder containing `manifest.json`).

---

## How to Use

1.  Head over to the student portal and browse as you normally would.
2.  Behind the scenes, when the portal fires off requests to the monitored API hosts, Witty Interceptor will grab them.
3.  Keep an eye on the toolbar icon—a small red badge with an `!` will appear to let you know a new capture has been recorded!
4.  Click the extension icon to view the list of captures, and simply click a row to expand and view the beautifully formatted, decrypted Request and Response JSON.

### Pro-Tip: Use the Detached Window!
Browser popup menus are notorious for closing the second you click anywhere else on the page. To avoid this frustration:
*   Click **Open detached window** at the top of the popup UI.
*   This spawns a standalone window that you can resize, move to another monitor, or pin side-by-side with your browser.
*   If you click **Open detached window** again, the extension will simply bring your existing panel to the front instead of opening a duplicate.
*   Use **Clear history** at any point to reset your stored captures (we keep a maximum of 20 captures to stay lightweight).

---

## Under the Hood

Curious about how the magic happens? Here's the technical breakdown:

1.  **Early Injection:** A script is injected into the page context at `document_start`. This script wraps the browser's native `fetch` and `XMLHttpRequest` objects, catching the outgoing and incoming payloads before the page even notices.
2.  **Background Bridge:** Captured API payloads are securely passed from the content script context to the extension background page.
3.  **Cryptographic Decryption:**
    *   **Requests:** Intercepts JSON structures formatted as `{"encrypted":"..."}` and decrypts them using `SERVER_PASS`.
    *   **Responses:** Decrypts raw base64 response bodies using `SERVER_PASS`.
    *   *Implementation:* Uses the browser's native **Web Crypto API** for AES-256-CBC decryption. If standard PKCS7 padding remains post-decryption, the decrypt helper cleans it up.
4.  **Config Sync:** Decryption keys are stored in `src/config.js` (obfuscated, not plain text) and align with the keys used by the main WISE application.

