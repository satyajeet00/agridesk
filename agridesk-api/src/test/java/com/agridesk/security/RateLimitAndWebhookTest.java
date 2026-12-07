package com.agridesk.security;

import com.agridesk.support.TestHelpers;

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
import java.util.HexFormat;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = {
        "agridesk.rate-limit.login-failures=3",
        "agridesk.rate-limit.signups=2",
        "agridesk.razorpay.key-id=rzp_test_key",
        "agridesk.razorpay.key-secret=test-razorpay-secret",
        "agridesk.razorpay.webhook-secret=whsec_test"
})
class RateLimitAndWebhookTest extends AbstractIntegrationTest {

    @Autowired private PaymentRepository paymentRepository;
    @Autowired private DealerRepository dealerRepository;

    @Test
    void repeatedBadLoginsAreThrottled_evenWithTheRightPasswordAfterwards() throws Exception {
        var d = helpers.createDealer();
        var bad = helpers.toJson(Map.of("email", d.email(), "password", "wrong-password"));
        for (int i = 0; i < 3; i++) {
            mockMvc.perform(post("/api/auth/login").with(r -> { r.setRemoteAddr("10.0.0.7"); return r; })
                            .contentType(MediaType.APPLICATION_JSON).content(bad))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/auth/login").with(r -> { r.setRemoteAddr("10.0.0.7"); return r; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("email", d.email(), "password", "password123"))))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value("too_many_attempts"));
    }

    @Test
    void signupsPerIpAreLimited() throws Exception {
        for (int i = 0; i < 3; i++) {
            var res = mockMvc.perform(post("/api/auth/signup").with(r -> { r.setRemoteAddr("10.0.0.9"); return r; })
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(helpers.toJson(Map.of("shopName", "S", "ownerName", "O", "phone", TestHelpers.uniquePhone(),
                            "email", "rl" + i + "-" + System.nanoTime() + "@test.com", "password", "secret1234"))));
            if (i < 2) res.andExpect(status().isOk());
            else res.andExpect(status().isTooManyRequests());
        }
    }

    @Test
    void webhook_rejectsBadSignature_andActivatesOnceForAGoodOne() throws Exception {
        var d = helpers.createDealer();
        paymentRepository.save(Payment.builder()
                .dealer(dealerRepository.findById(d.dealerId()).orElseThrow())
                .razorpayOrderId("order_WH1").amountPaise(49900L).build());
        String body = "{\"event\":\"order.paid\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_WH1\",\"order_id\":\"order_WH1\"}}}}";

        mockMvc.perform(post("/api/payment/webhook").header("X-Razorpay-Signature", "nope")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());

        String sig = hmac(body, "whsec_test");
        for (int i = 0; i < 2; i++) { // Razorpay retries
            mockMvc.perform(post("/api/payment/webhook").header("X-Razorpay-Signature", sig)
                            .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isOk());
        }
        var dealer = dealerRepository.findById(d.dealerId()).orElseThrow();
        assertThat(dealer.getPlan()).isEqualTo("active");
        assertThat(paymentRepository.findByRazorpayOrderId("order_WH1").orElseThrow().getStatus()).isEqualTo("paid");
    }

    private static String hmac(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }
}
