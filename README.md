# Bodygraph — Invoice Generator (React, frontend-only demo)

A single-page React app to create a fitness-studio invoice and send it on WhatsApp.
No backend, no data leaves the browser.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

## What it does

- Enter member name, ID, and WhatsApp number.
- Tick the plans the member is paying for. Every plan has a pre-filled amount you can edit.
- Pick payment mode and an optional discount — the grand total updates live.
- **Download PDF** renders a clean, professional A4 invoice (navy + gold, no seal / no "proof of payment").
- **Send PDF on WhatsApp** generates the same PDF, downloads it, and opens the customer's
  chat (`wa.me`) with a pre-filled message.

## About WhatsApp + PDFs (important)

`wa.me` / WhatsApp Click-to-Chat links can only pre-fill **text** — the web/app API cannot
attach a file straight from a link on the frontend. So the app downloads the PDF and opens the
chat; you attach the downloaded file in one tap.

To make attachment fully automatic you'd need a backend (e.g. WhatsApp Cloud API / Twilio) that
hosts the file and sends a document message. The frontend here is structured so that swapping
`handleSendWhatsApp` for a backend call is straightforward.

## Where to change things

- Plans & default amounts: `DEFAULT_FEES` in `src/App.jsx`.
- Studio details (name, address, GST, phone) and the invoice layout: `src/invoice.js`.
- Colors / styling: `src/styles.css`.
