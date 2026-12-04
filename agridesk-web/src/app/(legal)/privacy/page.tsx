"use client";

import { LEGAL, LegalPage } from "../legal";

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p>{LEGAL.operator} (&quot;Beejaank&quot;, &quot;we&quot;) provides software that agri-input shops use to keep farmer credit, bills and stock. This page explains what data we hold, why, and your choices. We follow India&apos;s Digital Personal Data Protection Act, 2023.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Shop account:</b> shop name, owner name, email, mobile number, address, GSTIN, and the names and emails of staff the owner adds.</li>
        <li><b>What the shop enters:</b> farmers&apos; names, mobile numbers and villages; bills, payments and credit (udhari) entries; products, stock and expiry dates.</li>
        <li><b>Login:</b> passwords are stored only as a one-way hash; we cannot read them. Your browser keeps a login token and your language choice on your device.</li>
        <li><b>Payments:</b> if you pay online, Razorpay handles your card or UPI details. We only receive the payment status and reference number.</li>
      </ul>
      <p>We do not use advertising, tracking cookies or analytics tools, and we do not sell or rent anyone&apos;s data.</p>

      <h2>Farmers&apos; details</h2>
      <p>Details of farmers are entered and controlled by the shop. The shop decides what to record and is responsible for having a reason to keep it, such as an outstanding credit. We process this data only to run the service for that shop. Each shop&apos;s data is separate and no other shop can see it.</p>

      <h2>WhatsApp</h2>
      <p>When a shop sends a bill or reminder, Beejaank opens WhatsApp on the shop&apos;s own phone with the message filled in. The shop sends it; we do not send WhatsApp messages or receive replies.</p>

      <h2>Who processes data for us</h2>
      <ul>
        <li><b>Neon</b>: database hosting (Singapore region).</li>
        <li><b>Render</b>: application server (Singapore region).</li>
        <li><b>Vercel</b>: website hosting.</li>
        <li><b>Razorpay</b>: online subscription payments, only if you pay online.</li>
      </ul>
      <p>Data is stored outside India, in Singapore, and always travels encrypted (HTTPS).</p>

      <h2>How long we keep data</h2>
      <p>We keep a shop&apos;s data while its account exists, so its records stay complete, including after a plan ends (the data stays readable). When an owner asks us to delete the account, we delete the shop&apos;s data within 30 days, except what the law requires us to keep, such as payment records. Backup copies are overwritten in the normal cycle.</p>

      <h2>Your rights</h2>
      <p>You can ask to see, correct or delete your data, or ask a question or complain, by writing to <b>{LEGAL.email}</b>. A farmer who wants their details corrected or removed should first ask the shop, which controls that record; we will help the shop do it.</p>

      <h2>Security</h2>
      <p>Each shop&apos;s data is isolated, connections are encrypted, passwords are hashed, and bills are cancelled rather than silently deleted so records cannot be changed without a trace. No system is perfectly secure; if a breach affects your data we will tell you and the authorities as the law requires.</p>

      <h2>Changes</h2>
      <p>If we change this policy in a way that matters, we will show a notice in the app before it applies.</p>

      <h2>Contact</h2>
      <p>{LEGAL.operator}, {LEGAL.city}. Email: {LEGAL.email}</p>
    </LegalPage>
  );
}
