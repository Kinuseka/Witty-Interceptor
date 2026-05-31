# Witty Interceptor

For stuff that you might need on reverse engineering on a certain portal.

**Witty Interceptor** is a lightweight, developer-friendly browser extension built to intercept, decrypt, and display API traffic on the portal in real-time. Whether you are debugging integration issues, analyzing network payloads, or just curious about how the portal communicates, this tool gives you a clean, front-row seat to the decrypted data.

---

## Key Features

*   **Intercept:** Captures API traffic while you use the portal.
*   **Decrypt:** Unpacks encrypted request and response payloads automatically.
*   **Inspect:** Browse formatted JSON in the extension popup.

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

1. Open the portal and use it as usual.
2. Click the extension icon when the toolbar badge shows `!`.
3. Expand a row to view decrypted request and response JSON.

---