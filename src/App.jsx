import React, { useMemo, useState } from "react";
import {
  generatePdfBlob,
  downloadBlob,
  makeInvoiceNo,
  formatDate,
  maskPhone,
  money,
} from "./invoice.js";

/* Default plans with pre-filled, editable amounts */
const DEFAULT_FEES = [
  { key: "admission", label: "Admission Fee", duration: "One Time", amount: 300, checked: false },
  { key: "monthly", label: "Monthly Fee", duration: "1 Month", amount: 1200, checked: false },
  { key: "quarterly", label: "Quarterly Plan", duration: "3 Months", amount: 3000, checked: false },
  { key: "yearly", label: "Yearly Plan", duration: "12 Months", amount: 10000, checked: false },
  { key: "trainer", label: "Personal Trainer", duration: "1 Month", amount: 2000, checked: false },
  { key: "couple", label: "Couple Package", duration: "1 Month", amount: 5000, checked: false },
];

const PAYMENT_MODES = ["Cash", "UPI", "Card", "Bank Transfer"];

export default function App() {
  const [member, setMember] = useState({ name: "", id: "", phone: "" });
  const [membershipType, setMembershipType] = useState("New");
  const [fees, setFees] = useState(DEFAULT_FEES);
  const [discount, setDiscount] = useState(0);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [status, setStatus] = useState(null); // {type, msg}
  const [busy, setBusy] = useState(false);

  const selected = useMemo(() => fees.filter((f) => f.checked), [fees]);
  const subTotal = useMemo(
    () => selected.reduce((s, f) => s + Number(f.amount || 0), 0),
    [selected]
  );
  const grandTotal = Math.max(0, subTotal - Number(discount || 0));

  const setFee = (key, patch) =>
    setFees((prev) => prev.map((f) => (f.key === key ? { ...f, ...patch } : f)));

  function validate() {
    if (!member.name.trim()) return "Enter the member name.";
    if (selected.length === 0) return "Select at least one plan.";
    const digits = member.phone.replace(/\D/g, "");
    if (digits.length < 10) return "Enter a valid mobile number (with country code for WhatsApp).";
    return null;
  }

  function buildInvoiceData() {
    const invoiceNo = makeInvoiceNo();
    return {
      invoiceNo,
      invoiceDate: formatDate(new Date()),
      paymentMode,
      referenceNo: `BGFS/${member.id || "NEW"}/${new Date().getFullYear()}`,
      member: {
        name: member.name.trim(),
        id: member.id.trim() || "—",
        phone: maskPhone(member.phone),
      },
      gym: {
        name: "Bodygraph Fitness Studio",
        address: "Nanganallur 3rd Main Road, Chennai - 600061, Tamil Nadu, India",
        gst: "33ABCDE1234F1Z5",
      },
      items: selected.map((f) => ({ label: f.label, duration: f.duration, amount: Number(f.amount || 0) })),
      subTotal,
      discount: Number(discount || 0),
      grandTotal,
    };
  }

  async function handleDownload() {
    const err = validate();
    if (err) return setStatus({ type: "error", msg: err });
    setBusy(true);
    setStatus(null);
    try {
      const data = buildInvoiceData();
      const blob = await generatePdfBlob(data);
      downloadBlob(blob, `${data.invoiceNo.replace(/\//g, "-")}.pdf`);
      setStatus({ type: "ok", msg: `Invoice ${data.invoiceNo} downloaded.` });
    } catch (e) {
      console.error(e);
      setStatus({ type: "error", msg: "Could not generate the PDF. Check the console." });
    } finally {
      setBusy(false);
    }
  }

  async function handleSendWhatsApp() {
    const err = validate();
    if (err) return setStatus({ type: "error", msg: err });
    setBusy(true);
    setStatus(null);
    try {
      const data = buildInvoiceData();
      const blob = await generatePdfBlob(data);
      // Frontend-only: download the PDF so it can be attached in the chat that opens.
      downloadBlob(blob, `${data.invoiceNo.replace(/\//g, "-")}.pdf`);

      const digits = member.phone.replace(/\D/g, "");
      const msg =
        `Hello ${member.name.trim()},%0A%0A` +
        `Thank you for your payment at *Bodygraph Fitness Studio*.%0A` +
        `Invoice No: ${data.invoiceNo}%0A` +
        `Amount Paid: ₹ ${money(grandTotal)}%0A%0A` +
        `Your invoice PDF has just been downloaded — please attach it to this chat. Stronger everyday! 💪`;
      window.open(`https://wa.me/${digits}?text=${msg}`, "_blank");

      setStatus({
        type: "ok",
        msg: "PDF downloaded and WhatsApp opened — attach the downloaded file in the chat.",
      });
    } catch (e) {
      console.error(e);
      setStatus({ type: "error", msg: "Could not generate the PDF. Check the console." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <header className="head">
        <h1>New Entry</h1>
        <p>Add a new member transaction and send the invoice on WhatsApp.</p>
      </header>

      {/* Member Information */}
      <section className="card">
        <h2>Member Information</h2>
        <div className="grid-3">
          <div className="field">
            <label>Member Name</label>
            <input
              placeholder="Enter member name"
              value={member.name}
              onChange={(e) => setMember({ ...member, name: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Member ID</label>
            <input
              placeholder="e.g. NAN1"
              value={member.id}
              onChange={(e) => setMember({ ...member, id: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Membership Type</label>
            <div className="seg">
              {["New", "Renewal"].map((t) => (
                <button
                  key={t}
                  className={membershipType === t ? "seg-btn active" : "seg-btn"}
                  onClick={() => setMembershipType(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Fees */}
      <section className="card">
        <h2>Fees</h2>
        <div className="fees">
          {fees.map((f) => (
            <div className={f.checked ? "fee-row on" : "fee-row"} key={f.key}>
              <label className="fee-check">
                <input
                  type="checkbox"
                  checked={f.checked}
                  onChange={(e) => setFee(f.key, { checked: e.target.checked })}
                />
                <span>{f.label}</span>
                <em>{f.duration}</em>
              </label>
              <div className="amount-box">
                <span className="rupee">₹</span>
                <input
                  type="number"
                  min="0"
                  value={f.amount}
                  disabled={!f.checked}
                  onChange={(e) => setFee(f.key, { amount: e.target.value })}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Payment */}
      <section className="card">
        <h2>Payment</h2>
        <div className="seg pay">
          {PAYMENT_MODES.map((m) => (
            <button
              key={m}
              className={paymentMode === m ? "seg-btn active" : "seg-btn"}
              onClick={() => setPaymentMode(m)}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="field discount">
          <label>Discount (₹)</label>
          <input
            type="number"
            min="0"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
          />
        </div>
      </section>

      {/* WhatsApp target */}
      <section className="card">
        <h2>Send Invoice</h2>
        <div className="field">
          <label>Customer WhatsApp Number (with country code)</label>
          <input
            placeholder="e.g. 919677000002"
            value={member.phone}
            onChange={(e) => setMember({ ...member, phone: e.target.value })}
          />
          <small>
            wa.me opens the chat with a pre-filled message. WhatsApp can’t auto-attach files from a
            link, so the PDF downloads for you to attach in one tap.
          </small>
        </div>
      </section>

      {/* Total + actions */}
      <section className="card total-card">
        <div className="total-row">
          <span>Grand Total</span>
          <strong>₹{money(grandTotal)}</strong>
        </div>
        {status && <div className={`banner ${status.type}`}>{status.msg}</div>}
        <div className="actions">
          <button className="btn ghost" disabled={busy} onClick={handleDownload}>
            {busy ? "Working…" : "Download PDF"}
          </button>
          <button className="btn primary" disabled={busy} onClick={handleSendWhatsApp}>
            {busy ? "Working…" : "Send PDF on WhatsApp"}
          </button>
        </div>
      </section>

      <footer className="foot">Frontend demo • No data leaves your browser</footer>
    </div>
  );
}
