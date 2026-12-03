package com.agridesk.controller;

import com.agridesk.entity.Payment;
import com.agridesk.repository.DealerRepository;
import com.agridesk.repository.PaymentRepository;
import com.agridesk.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * /api/payment/verify with Razorpay keys configured. Orders are inserted directly
 * (create-order would call Razorpay over the network).
 */
@TestPropertySource(properties = {
        "agridesk.razorpay.key-id=rzp_test_key",
        "agridesk.razorpay.key-secret=test-razorpay-secret"
})
class PaymentVerifyTest extends AbstractIntegrationTest {

    private static final String SECRET = "test-razorpay-secret";

    @Autowired private DealerRepository dealerRepository;
    @Autowired private PaymentRepository paymentRepository;

    private void storeOrder(String dealerId, String orderId) {
        paymentRepository.save(Payment.builder()
                .dealer(dealerRepository.findById(dealerId).orElseThrow())
                .razorpayOrderId(orderId)
                .amountPaise(49900L)
                .build());
    }

    private Map<String, Object> signed(String orderId, String paymentId) throws Exception {
        return Map.of(
                "razorpayOrderId", orderId,
                "razorpayPaymentId", paymentId,
                "razorpaySignature", hmacSha256Hex(orderId + "|" + paymentId, SECRET));
    }

    @Test
    void verify_withBadSignature_returns400() throws Exception {
        var dealer = helpers.createDealer("Shop", "pverbad");
        storeOrder(dealer.dealerId(), "order_BAD1");
        mockMvc.perform(post("/api/payment/verify")
                        .header("Authorization", dealer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of(
                                "razorpayOrderId", "order_BAD1",
                                "razorpayPaymentId", "pay_XYZ",
                                "razorpaySignature", "deadbeef"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("invalid_signature"));
    }

    @Test
    void verify_withValidSignature_activatesFor30Days_andIsIdempotent() throws Exception {
        var dealer = helpers.createDealer("Shop", "pverok");
        storeOrder(dealer.dealerId(), "order_OK1");
        var body = helpers.toJson(signed("order_OK1", "pay_OK1"));

        mockMvc.perform(post("/api/payment/verify")
                        .header("Authorization", dealer.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        var d = dealerRepository.findById(dealer.dealerId()).orElseThrow();
        assertThat(d.getPlan()).isEqualTo("active");
        Instant paidUntil = d.getPaidUntil();
        assertThat(paidUntil).isBetween(Instant.now().plus(29, ChronoUnit.DAYS), Instant.now().plus(31, ChronoUnit.DAYS));

        // Browser retries the same verify: no second extension.
        mockMvc.perform(post("/api/payment/verify")
                        .header("Authorization", dealer.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
        assertThat(dealerRepository.findById(dealer.dealerId()).orElseThrow().getPaidUntil()).isEqualTo(paidUntil);
    }

    @Test
    void verify_orderBelongingToAnotherDealer_isRejected() throws Exception {
        var payer = helpers.createDealer("Payer", "ppayer");
        var freeloader = helpers.createDealer("Free", "pfree");
        storeOrder(payer.dealerId(), "order_X1");

        mockMvc.perform(post("/api/payment/verify")
                        .header("Authorization", freeloader.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(signed("order_X1", "pay_X1"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("unknown_order"));
        assertThat(dealerRepository.findById(freeloader.dealerId()).orElseThrow().getPlan()).isEqualTo("trial");
    }

    @Test
    void verify_unknownOrder_isRejected() throws Exception {
        var dealer = helpers.createDealer("Shop", "punk");
        mockMvc.perform(post("/api/payment/verify")
                        .header("Authorization", dealer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(signed("order_NOPE", "pay_NOPE"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("unknown_order"));
    }

    private static String hmacSha256Hex(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }
}
