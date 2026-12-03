package com.agridesk.service;

import com.agridesk.common.ApiException;
import com.agridesk.dto.payment.OrderResponse;
import com.agridesk.dto.payment.VerifyRequest;
import com.agridesk.entity.Dealer;
import com.agridesk.entity.Payment;
import com.agridesk.repository.DealerRepository;
import com.agridesk.repository.PaymentRepository;
import com.agridesk.security.CurrentUser;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    static final long PRICE_PAISE = 49900L; // Rs 499 / month
    static final int PERIOD_DAYS = 30;

    private static final HttpClient HTTP = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    private final DealerRepository dealerRepository;
    private final PaymentRepository paymentRepository;
    private final ObjectMapper objectMapper;

    @Value("${agridesk.razorpay.key-id}")
    private String keyId;

    @Value("${agridesk.razorpay.key-secret}")
    private String keySecret;

    @Value("${agridesk.razorpay.webhook-secret:}")
    private String webhookSecret;

    @Value("${agridesk.razorpay.api-base:https://api.razorpay.com}")
    private String apiBase;

    private boolean configured() {
        return keyId != null && !keyId.isBlank() && keySecret != null && !keySecret.isBlank();
    }

    @Transactional
    public OrderResponse createOrder() {
        if (!configured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "razorpay_not_configured");
        }
        String dealerId = CurrentUser.dealerId();
        Dealer dealer = dealerRepository.findById(dealerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "dealer_not_found"));

        String body;
        try {
            body = objectMapper.writeValueAsString(Map.of(
                    "amount", PRICE_PAISE,
                    "currency", "INR",
                    // Razorpay caps receipt at 40 chars.
                    "receipt", ("ad_" + System.currentTimeMillis() + "_" + dealerId).substring(0, 40),
                    "notes", Map.of("dealerId", dealerId)
            ));
        } catch (Exception e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "serialization_failed");
        }

        String credentials = Base64.getEncoder()
                .encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiBase + "/v1/orders"))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Basic " + credentials)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = HTTP.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 400) {
                log.warn("razorpay order failed dealer={} status={} body={}", dealerId, response.statusCode(), response.body());
                throw new ApiException(HttpStatus.BAD_GATEWAY, "razorpay_error");
            }
            JsonNode json = objectMapper.readTree(response.body());
            String orderId = json.get("id").asText();
            paymentRepository.save(Payment.builder()
                    .dealer(dealer)
                    .razorpayOrderId(orderId)
                    .amountPaise(json.get("amount").asLong())
                    .build());
            return new OrderResponse(orderId, json.get("amount").asLong(), json.get("currency").asText(), keyId);
        } catch (ApiException e) {
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ApiException(HttpStatus.BAD_GATEWAY, "razorpay_error");
        } catch (Exception e) {
            log.error("razorpay order exception dealer={}", dealerId, e);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "razorpay_error");
        }
    }

    /**
     * Verifies Razorpay's checkout signature and extends the paid period by 30 days.
     * The order must have been created for this dealer; verifying the same order twice is a no-op.
     */
    @Transactional
    public Map<String, Object> verify(VerifyRequest req) {
        if (!configured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "razorpay_not_configured");
        }
        String expected = hmacSha256Hex(req.razorpayOrderId() + "|" + req.razorpayPaymentId(), keySecret);
        if (!MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                req.razorpaySignature().toLowerCase().getBytes(StandardCharsets.UTF_8))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_signature");
        }

        String dealerId = CurrentUser.dealerId();
        Payment payment = paymentRepository.findByRazorpayOrderIdAndDealer_Id(req.razorpayOrderId(), dealerId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "unknown_order"));
        Dealer dealer = markPaid(payment, req.razorpayPaymentId());
        return Map.of("success", true, "paidUntil", dealer.getPaidUntil().toString());
    }

    /**
     * Razorpay webhook (order.paid / payment.captured). Covers the dealer who pays and
     * closes the tab before the browser calls /verify. Signature = HMAC-SHA256(raw body, webhook secret).
     * Idempotent: Razorpay retries, and verify may already have run.
     */
    @Transactional
    public void handleWebhook(String rawBody, String signature) {
        if (webhookSecret == null || webhookSecret.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "webhook_not_configured");
        }
        String expected = hmacSha256Hex(rawBody, webhookSecret);
        if (signature == null || !MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8), signature.toLowerCase().getBytes(StandardCharsets.UTF_8))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_signature");
        }
        try {
            JsonNode root = objectMapper.readTree(rawBody);
            String event = root.path("event").asText();
            if (!"order.paid".equals(event) && !"payment.captured".equals(event)) return;
            JsonNode pay = root.path("payload").path("payment").path("entity");
            String orderId = pay.path("order_id").asText(null);
            String paymentId = pay.path("id").asText(null);
            if (orderId == null) return;
            paymentRepository.findByRazorpayOrderId(orderId).ifPresentOrElse(
                    p -> markPaid(p, paymentId),
                    () -> log.warn("webhook for unknown order {}", orderId));
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "bad_request");
        }
    }

    private Dealer markPaid(Payment payment, String razorpayPaymentId) {
        Dealer dealer = dealerRepository.findByIdForUpdate(payment.getDealer().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "dealer_not_found"));
        if (!"paid".equals(payment.getStatus())) {
            Instant now = Instant.now();
            Instant base = dealer.getPaidUntil() != null && dealer.getPaidUntil().isAfter(now) ? dealer.getPaidUntil() : now;
            dealer.setPlan("active");
            dealer.setPaidUntil(base.plus(PERIOD_DAYS, ChronoUnit.DAYS));
            payment.setStatus("paid");
            payment.setRazorpayPaymentId(razorpayPaymentId);
            log.info("subscription extended dealer={} order={} paidUntil={}", dealer.getId(), payment.getRazorpayOrderId(), dealer.getPaidUntil());
        }
        return dealer;
    }

    static String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("hmac_failed", e);
        }
    }
}
