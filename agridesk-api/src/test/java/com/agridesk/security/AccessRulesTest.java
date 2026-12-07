package com.agridesk.security;

import com.agridesk.repository.UserRepository;
import com.agridesk.support.AbstractIntegrationTest;
import com.agridesk.support.TestHelpers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Roles, revoked tokens, the subscription gate, input normalisation and error hygiene. */
class AccessRulesTest extends AbstractIntegrationTest {

    @Autowired
    private UserRepository userRepository;

    private String farmer(String bearer) throws Exception {
        String body = mockMvc.perform(post("/api/farmers").header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("name", "F", "phone", "9876500002"))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return helpers.tree(body).get("id").asText();
    }

    // ---------- roles ----------

    @Test
    void staffCanDoDailyWork_butNotOwnerActions() throws Exception {
        var owner = helpers.createDealer();
        var staff = helpers.createStaff(owner.dealerId());
        String f = farmer(staff.bearer()); // staff may add farmers

        mockMvc.perform(delete("/api/farmers/" + f).header("Authorization", staff.bearer()))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("forbidden"));
        mockMvc.perform(put("/api/settings/dealer").header("Authorization", staff.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content(helpers.toJson(Map.of("shopName", "Hijack"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/settings/staff").header("Authorization", staff.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("name", "X", "phone", TestHelpers.uniquePhone(), "email", "x@test.com", "password", "password123"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/bills/any").header("Authorization", staff.bearer()))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/payment/create-order").header("Authorization", staff.bearer()))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/farmers/" + f).header("Authorization", owner.bearer()))
                .andExpect(status().isOk());
    }

    @Test
    void removedStaffTokenStopsWorkingImmediately() throws Exception {
        var owner = helpers.createDealer();
        var staff = helpers.createStaff(owner.dealerId());
        mockMvc.perform(get("/api/farmers").header("Authorization", staff.bearer())).andExpect(status().isOk());

        mockMvc.perform(delete("/api/settings/staff/" + staff.userId()).header("Authorization", owner.bearer()))
                .andExpect(status().isOk());
        userRepository.flush();

        mockMvc.perform(get("/api/farmers").header("Authorization", staff.bearer()))
                .andExpect(status().isUnauthorized());
    }

    // ---------- subscription gate ----------

    @Test
    void afterTrialEnds_readsWork_writesReturn402_paymentStillReachable() throws Exception {
        var d = helpers.createDealer();
        helpers.expireTrial(d.dealerId());

        mockMvc.perform(get("/api/farmers").header("Authorization", d.bearer())).andExpect(status().isOk());
        mockMvc.perform(get("/api/settings/dealer").header("Authorization", d.bearer()))
                .andExpect(jsonPath("$.subscriptionStatus").value("expired"));
        mockMvc.perform(post("/api/farmers").header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("name", "F", "phone", "9876500003"))))
                .andExpect(status().isPaymentRequired())
                .andExpect(jsonPath("$.error").value("subscription_expired"));
        // Razorpay is not configured in tests: 503, i.e. it got past the gate.
        mockMvc.perform(post("/api/payment/create-order").header("Authorization", d.bearer()))
                .andExpect(status().isServiceUnavailable());
    }

    @Test
    void trialDealerSeesDaysLeft() throws Exception {
        var d = helpers.createDealer();
        mockMvc.perform(get("/api/settings/dealer").header("Authorization", d.bearer()))
                .andExpect(jsonPath("$.subscriptionStatus").value("trial"))
                .andExpect(jsonPath("$.daysLeft").value(14));
    }

    // ---------- normalisation ----------

    @Test
    void phonesAreNormalisedTo10Digits_andJunkIsRejected() throws Exception {
        var d = helpers.createDealer();
        mockMvc.perform(post("/api/farmers").header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("name", "F", "phone", "+91 98765 43210"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.phone").value("9876543210"));
        mockMvc.perform(post("/api/farmers").header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("name", "F", "phone", "12345"))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("invalid_phone"));
    }

    @Test
    void emailIsCaseInsensitive_forSignupAndLogin() throws Exception {
        String email = "Raju." + System.nanoTime() + "@Example.COM";
        mockMvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("shopName", "Raju Krishi", "ownerName", "Raju",
                                "phone", "9876543210", "email", email, "password", "secret1234"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email.toLowerCase()));
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("email", email.toUpperCase(), "password", "secret1234"))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("shopName", "Dup", "ownerName", "Dup",
                                "phone", "9876543210", "email", email.toLowerCase(), "password", "secret1234"))))
                .andExpect(status().isConflict());
    }

    @Test
    void signupWithoutPhoneIs400Not500() throws Exception {
        mockMvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("shopName", "S", "ownerName", "O",
                                "email", "nophone@test.com", "password", "secret1234"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.phone").exists());
    }

    @Test
    void invalidGstinIsRejected_validOneAccepted() throws Exception {
        var d = helpers.createDealer();
        mockMvc.perform(put("/api/settings/dealer").header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("shopName", "S", "gstin", "NOTAGSTIN"))))
                .andExpect(status().isBadRequest());
        mockMvc.perform(put("/api/settings/dealer").header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("shopName", "S", "gstin", "27AAPFU0939F1ZV"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.gstin").value("27AAPFU0939F1ZV"));
    }

    @Test
    void changePassword_requiresTheCurrentOne() throws Exception {
        var d = helpers.createDealer();
        mockMvc.perform(put("/api/auth/password").header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("currentPassword", "wrong-one", "newPassword", "newpass123"))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("wrong_current_password"));
        mockMvc.perform(put("/api/auth/password").header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("currentPassword", "password123", "newPassword", "newpass123"))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("email", d.email(), "password", "newpass123"))))
                .andExpect(status().isOk());
    }

    // ---------- error hygiene ----------

    @Test
    void malformedJsonIs400WithAStableCode() throws Exception {
        var d = helpers.createDealer();
        mockMvc.perform(post("/api/farmers").header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("bad_request"))
                .andExpect(jsonPath("$.message").doesNotExist());
    }

    @Test
    void healthEndpointIsPublic() throws Exception {
        mockMvc.perform(get("/actuator/health")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void securityHeadersArePresent() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"));
    }
}
