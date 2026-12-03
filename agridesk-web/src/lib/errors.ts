import { ApiError } from "./api";

/** Backend error codes -> what the dealer reads. Codes come from GlobalExceptionHandler / services. */
const MESSAGES: Record<string, string> = {
  network_error: "इंटरनेट कनेक्शन नहीं है। दोबारा कोशिश करें।",
  internal_server_error: "सर्वर में दिक्कत है। थोड़ी देर बाद कोशिश करें।",
  busy_retry: "सर्वर व्यस्त है, दोबारा कोशिश करें।",
  bad_request: "जानकारी सही नहीं है। फ़ॉर्म जाँचें।",
  validation_failed: "कुछ जानकारी सही नहीं है। फ़ॉर्म जाँचें।",
  unauthorized: "लॉगिन खत्म हो गया। दोबारा लॉगिन करें।",
  forbidden: "यह काम सिर्फ़ दुकान मालिक कर सकते हैं।",
  subscription_expired: "आपका प्लान खत्म हो गया है। डेटा सुरक्षित है, नया काम करने के लिए सब्सक्राइब करें।",
  too_many_attempts: "बहुत ज़्यादा कोशिशें। 15 मिनट बाद फिर से कोशिश करें।",
  invalid_credentials: "ईमेल या पासवर्ड गलत है",
  email_already_exists: "ईमेल पहले से इस्तेमाल हो रहा है",
  wrong_current_password: "मौजूदा पासवर्ड गलत है",
  invalid_phone: "सही 10 अंकों का मोबाइल नंबर डालें",
  insufficient_stock: "स्टॉक कम है। उतना माल उपलब्ध नहीं है।",
  batch_expired: "यह बैच एक्सपायर हो चुका है, इसे बेच नहीं सकते।",
  batch_not_found: "बैच नहीं मिला",
  product_not_found: "प्रोडक्ट नहीं मिला",
  farmer_not_found: "किसान नहीं मिला",
  bill_not_found: "बिल नहीं मिला",
  bill_already_cancelled: "यह बिल पहले ही रद्द हो चुका है",
  farmer_has_history: "इस किसान के बिल या उधारी रिकॉर्ड हैं, इसलिए हटा नहीं सकते।",
  product_in_use: "यह प्रोडक्ट बिलों में इस्तेमाल हुआ है, हटा नहीं सकते।",
  entry_linked_to_bill: "यह एंट्री एक बिल से जुड़ी है। बिल रद्द करें।",
  cannot_remove_owner: "मालिक को हटाया नहीं जा सकता",
  user_not_found: "यूज़र नहीं मिला",
  razorpay_not_configured: "भुगतान गेटवे अभी सेटअप नहीं है। सपोर्ट से संपर्क करें।",
  razorpay_error: "भुगतान गेटवे से जुड़ नहीं पाए। दोबारा कोशिश करें।",
  invalid_signature: "भुगतान सत्यापित नहीं हुआ। पैसा कटा हो तो सपोर्ट से संपर्क करें।",
  unknown_order: "भुगतान सत्यापित नहीं हुआ। पैसा कटा हो तो सपोर्ट से संपर्क करें।",
};

export function errorCode(err: unknown): string | null {
  if (err instanceof ApiError) {
    const body = err.body as { error?: string } | null;
    return body?.error ?? (err.status === 0 ? "network_error" : null);
  }
  return null;
}

/** Field-level errors from a 400 validation_failed response. */
export function fieldErrors(err: unknown): Record<string, string> {
  if (err instanceof ApiError) {
    const body = err.body as { fields?: Record<string, string> } | null;
    return body?.fields ?? {};
  }
  return {};
}

export function errorMessage(err: unknown, fallback = "कुछ गलत हो गया। दोबारा कोशिश करें।"): string {
  const code = errorCode(err);
  return (code && MESSAGES[code]) || fallback;
}
