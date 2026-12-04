"use client";

import { LEGAL, LegalPage } from "../legal";

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <p>These terms are an agreement between your shop and {LEGAL.operator}. By creating an account you accept them.</p>

      <h2>The service</h2>
      <p>Beejaank helps agri-input shops keep farmer credit, make bills, track stock and send reminders. It runs in a web browser on phones and computers and needs an internet connection.</p>

      <h2>Trial and price</h2>
      <ul>
        <li>New shops get a 14-day free trial. No card is needed.</li>
        <li>After that the plan costs ₹499 for each 30 days. There is no automatic debit: each payment adds 30 days.</li>
        <li>If a plan ends, your data stays safe and readable, but new bills and entries are paused until you pay.</li>
        <li>We will give at least 30 days&apos; notice in the app before changing the price. Days you have already paid for are not affected.</li>
      </ul>

      <h2>Your responsibilities</h2>
      <ul>
        <li>Keep your password private and remove staff who leave. Actions taken from your account are your responsibility.</li>
        <li>Check that the bills you issue are correct, including GST rates, HSN codes and GSTIN. Beejaank calculates from what you enter; your tax filings remain your responsibility.</li>
        <li>Only record farmers&apos; details you have a genuine business reason to keep, and use reminders fairly.</li>
        <li>Do not misuse the service, try to access other shops&apos; data, or disrupt it.</li>
      </ul>

      <h2>Your data</h2>
      <p>Your shop&apos;s data belongs to you. We use it only to provide the service, as described in our <a href="/privacy" className="font-medium text-primary underline">privacy policy</a>. You can ask for a copy or for deletion at any time.</p>

      <h2>Availability</h2>
      <p>We work to keep Beejaank running and backed up, but we cannot promise it will never be interrupted. Keep important paper records until you are comfortable with the app.</p>

      <h2>Limits of liability</h2>
      <p>To the extent the law allows, our total liability for any claim is limited to the amount you paid us in the 3 months before the claim, and we are not liable for indirect losses such as lost profit.</p>

      <h2>Ending</h2>
      <p>You can stop using Beejaank at any time; simply do not renew. We may suspend an account that breaks these terms, after telling you why where possible.</p>

      <h2>Law</h2>
      <p>These terms are governed by the laws of India. Disputes will be handled by the courts of {LEGAL.city}.</p>

      <h2>Contact</h2>
      <p>{LEGAL.email}</p>
    </LegalPage>
  );
}
