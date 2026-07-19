import html2canvas from "html2canvas";
import jsPDF from "jspdf";

/* ------------------------------------------------------------------ */
/*  Amount in words — Indian numbering system                          */
/* ------------------------------------------------------------------ */
const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n) {
  if (n < 20) return ONES[n];
  return (TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "")).trim();
}

function threeDigits(n) {
  let str = "";
  if (n > 99) {
    str += ONES[Math.floor(n / 100)] + " Hundred";
    if (n % 100) str += " ";
  }
  if (n % 100) str += twoDigits(n % 100);
  return str;
}

export function rupeesInWords(amount) {
  const num = Math.floor(Math.abs(Number(amount) || 0));
  if (num === 0) return "Zero Rupees Only";

  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  const parts = [];
  if (crore) parts.push(threeDigits(crore) + " Crore");
  if (lakh) parts.push(threeDigits(lakh) + " Lakh");
  if (thousand) parts.push(threeDigits(thousand) + " Thousand");
  if (rest) parts.push(threeDigits(rest));

  return parts.join(" ").trim() + " Rupees Only";
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
export const money = (n) =>
  Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatDate(d) {
  const date = d ? new Date(d) : new Date();
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

export function makeInvoiceNo() {
  const year = new Date().getFullYear();
  const seq = String(Math.floor(Math.random() * 900000) + 100000);
  return `INV/${year}/${seq}`;
}

// Mask a phone like the sample: keep first 4 and last digit -> 9677*****2
export function maskPhone(phone) {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length < 6) return digits;
  const head = digits.slice(0, 4);
  const tail = digits.slice(-1);
  return `${head}${"*".repeat(digits.length - 5)}${tail}`;
}

/* ------------------------------------------------------------------ */
/*  Invoice HTML template  (navy + gold, professional, no seal)        */
/* ------------------------------------------------------------------ */
export function buildInvoiceHtml(data) {
  const {
    invoiceNo,
    invoiceDate,
    paymentMode,
    referenceNo,
    member,
    gym,
    items,
    subTotal,
    discount,
    grandTotal,
  } = data;

  const rows = items
    .map(
      (it, i) => `
      <tr>
        <td style="padding:14px 16px;border-bottom:1px solid #eef0f4;text-align:center;color:#4b5563;">${i + 1}</td>
        <td style="padding:14px 16px;border-bottom:1px solid #eef0f4;font-weight:600;color:#1f2937;">${escapeHtml(it.label)}</td>
        <td style="padding:14px 16px;border-bottom:1px solid #eef0f4;color:#4b5563;">${escapeHtml(it.duration)}</td>
        <td style="padding:14px 16px;border-bottom:1px solid #eef0f4;text-align:right;color:#1f2937;font-variant-numeric:tabular-nums;">${money(it.amount)}</td>
      </tr>`
    )
    .join("");

  return `
  <div style="width:794px;box-sizing:border-box;background:#ffffff;font-family:'Segoe UI',Arial,sans-serif;color:#1f2937;">
    <!-- Header -->
    <div style="display:flex;align-items:stretch;">
      <div style="flex:1;padding:34px 40px 24px;">
        <div style="font-size:30px;font-weight:800;letter-spacing:1px;color:#16202e;line-height:1;">BODYGRAPH</div>
        <div style="font-size:17px;font-weight:700;letter-spacing:5px;color:#c99a3f;margin-top:6px;">FITNESS STUDIO</div>
        <div style="font-size:10px;font-weight:700;letter-spacing:3px;color:#6b7280;margin-top:6px;">STRONGER EVERYDAY</div>
      </div>
      <div style="width:290px;background:#16202e;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:26px 0;">
        <div style="font-size:38px;font-weight:800;letter-spacing:3px;">INVOICE</div>
      </div>
    </div>
    <div style="height:4px;background:linear-gradient(90deg,#c99a3f 0%,#e0bd6a 100%);"></div>

    <!-- Business + meta -->
    <div style="display:flex;padding:26px 40px 6px;gap:30px;">
      <div style="flex:1;">
        <div style="font-size:17px;font-weight:800;color:#16202e;margin-bottom:10px;">Bodygraph Fitness Studio</div>
        <div style="font-size:12.5px;color:#4b5563;line-height:1.7;">
          Nanganallur 3rd Main Road,<br/>
          Chennai - 600061, Tamil Nadu, India<br/>
          +91 98765 43210<br/>
          bodygraphfitness@gmail.com
        </div>
      </div>
      <div style="width:320px;font-size:12.5px;color:#374151;">
        ${metaRow("Invoice No.", invoiceNo)}
        ${metaRow("Invoice Date", invoiceDate)}
        ${metaRow("Payment Date", invoiceDate)}
        ${metaRow("Payment Mode", paymentMode)}
        ${metaRow("Reference No.", referenceNo)}
      </div>
    </div>

    <div style="height:2px;background:#e0bd6a;margin:16px 40px 0;"></div>

    <!-- Member + Gym details -->
    <div style="display:flex;padding:24px 40px 6px;gap:40px;">
      <div style="flex:1;">
        ${sectionTitle("MEMBER DETAILS")}
        ${detailRow("Member Name", member.name)}
        ${detailRow("Member ID", member.id)}
        ${detailRow("Mobile Number", member.phone)}
      </div>
      <div style="flex:1;">
        ${sectionTitle("GYM DETAILS")}
        ${detailRow("Gym Name", gym.name)}
        ${detailRow("Address", gym.address)}
        ${detailRow("GST Number", gym.gst)}
      </div>
    </div>

    <!-- Items table -->
    <div style="padding:20px 40px 0;">
      <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #eef0f4;">
        <thead>
          <tr style="background:#16202e;color:#ffffff;">
            <th style="padding:13px 16px;text-align:center;font-weight:700;width:44px;">#</th>
            <th style="padding:13px 16px;text-align:left;font-weight:700;">PLAN / DESCRIPTION</th>
            <th style="padding:13px 16px;text-align:left;font-weight:700;width:150px;">DURATION</th>
            <th style="padding:13px 16px;text-align:right;font-weight:700;width:150px;">AMOUNT (₹)</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>

    <!-- Totals -->
    <div style="display:flex;justify-content:flex-end;padding:20px 40px 0;">
      <div style="width:340px;font-size:14px;">
        <div style="display:flex;justify-content:space-between;padding:11px 18px;border:1px solid #eef0f4;border-bottom:none;">
          <span style="font-weight:700;color:#1f2937;">Sub Total</span>
          <span style="font-variant-numeric:tabular-nums;">${money(subTotal)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:11px 18px;border:1px solid #eef0f4;">
          <span style="font-weight:700;color:#1f2937;">Discount</span>
          <span style="font-variant-numeric:tabular-nums;">${money(discount)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:14px 18px;background:#c99a3f;color:#16202e;">
          <span style="font-weight:800;">GRAND TOTAL</span>
          <span style="font-weight:800;font-variant-numeric:tabular-nums;">₹ ${money(grandTotal)}</span>
        </div>
      </div>
    </div>

    <!-- Amount in words -->
    <div style="margin:24px 40px 0;border:1px solid #e6e8ec;border-radius:8px;padding:18px 22px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#9ca3af;">AMOUNT IN WORDS</div>
      <div style="font-size:14px;font-weight:600;color:#1f2937;margin-top:6px;">${escapeHtml(rupeesInWords(grandTotal))}</div>
    </div>

    <!-- Terms + signatory -->
    <div style="display:flex;padding:28px 40px 34px;gap:40px;">
      <div style="flex:1;">
        <div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#374151;margin-bottom:8px;">TERMS &amp; CONDITIONS</div>
        <div style="font-size:11px;color:#6b7280;line-height:1.9;">
          • This is a computer generated invoice.<br/>
          • Payment once made is non-refundable.<br/>
          • Please keep this invoice safe for future reference.<br/>
          • For any queries, contact us on +91 98765 43210.
        </div>
      </div>
      <div style="width:260px;text-align:center;display:flex;flex-direction:column;justify-content:flex-end;">
        <div style="font-size:12.5px;color:#4b5563;margin-bottom:34px;">For Bodygraph Fitness Studio</div>
        <div style="border-top:1px solid #9ca3af;padding-top:8px;font-size:12.5px;color:#4b5563;">Authorized Signatory</div>
      </div>
    </div>

    <!-- Footer -->
    <div style="background:#16202e;color:#fff;text-align:center;padding:14px 0;font-size:12px;font-weight:700;letter-spacing:1.5px;">
      THANK YOU FOR BEING A PART OF BODYGRAPH FITNESS STUDIO
    </div>
  </div>`;
}

function metaRow(label, value) {
  return `<div style="display:flex;margin-bottom:8px;">
    <span style="width:120px;font-weight:700;color:#16202e;">${label}</span>
    <span style="color:#9ca3af;">:</span>
    <span style="margin-left:10px;color:#374151;">${escapeHtml(value ?? "")}</span>
  </div>`;
}

function sectionTitle(text) {
  return `<div style="display:inline-block;background:#16202e;color:#fff;font-size:12px;font-weight:700;letter-spacing:1px;padding:8px 18px;border-radius:6px;margin-bottom:14px;">${text}</div>`;
}

function detailRow(label, value) {
  return `<div style="display:flex;margin-bottom:9px;font-size:12.5px;">
    <span style="width:120px;color:#4b5563;">${label}</span>
    <span style="color:#9ca3af;">:</span>
    <span style="margin-left:10px;font-weight:600;color:#1f2937;">${escapeHtml(value ?? "")}</span>
  </div>`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* ------------------------------------------------------------------ */
/*  Render the HTML to a PDF Blob                                       */
/* ------------------------------------------------------------------ */
export async function generatePdfBlob(data) {
  const holder = document.createElement("div");
  holder.style.position = "fixed";
  holder.style.left = "-10000px";
  holder.style.top = "0";
  holder.innerHTML = buildInvoiceHtml(data);
  document.body.appendChild(holder);

  try {
    const node = holder.firstElementChild;
    const canvas = await html2canvas(node, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
    const imgData = canvas.toDataURL("image/png");

    const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const imgH = (canvas.height * pageW) / canvas.width;

    if (imgH <= pageH) {
      pdf.addImage(imgData, "PNG", 0, 0, pageW, imgH);
    } else {
      // Split across pages if the content is taller than one A4 page
      let remaining = imgH;
      let position = 0;
      while (remaining > 0) {
        pdf.addImage(imgData, "PNG", 0, position, pageW, imgH);
        remaining -= pageH;
        if (remaining > 0) {
          pdf.addPage();
          position -= pageH;
        }
      }
    }
    return pdf.output("blob");
  } finally {
    document.body.removeChild(holder);
  }
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
