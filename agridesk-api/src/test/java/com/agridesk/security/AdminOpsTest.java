package com.agridesk.security;

import com.agridesk.repository.DealerRepository;
import com.agridesk.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@TestPropertySource(properties = "agridesk.admin-token=" + AdminOpsTest.TOKEN)
class AdminOpsTest extends AbstractIntegrationTest {

    static final String TOKEN = "test-admin-token-0123456789abcdef-xyz";

    @Autowired
    private DealerRepository dealerRepository;

    private String json(Object o) { return helpers.toJson(o); }

    @Test
    void wrongOrMissingToken_looksLikeNotFound() throws Exception {
        var d = helpers.createDealer("Shop", "adm1");
        String body = json(Map.of("email", d.email(), "days", 30));
        mockMvc.perform(post("/api/admin/extend-plan").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/admin/extend-plan").header("X-Admin-Token", "nope").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isNotFound());
        // A dealer's own login token is not an admin token either.
        mockMvc.perform(post("/api/admin/extend-plan").header("Authorization", d.bearer()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isNotFound());
    }

    @Test
    void extendPlan_activatesAndAddsDaysOnTopOfUnusedPaidTime() throws Exception {
        var d = helpers.createDealer("Shop", "adm2");
        mockMvc.perform(post("/api/admin/extend-plan").header("X-Admin-Token", TOKEN)
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("email", d.email(), "days", 30))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.plan").value("active"));
        Instant first = dealerRepository.findById(d.dealerId()).orElseThrow().getPaidUntil();
        assertThat(first).isAfter(Instant.now().plus(29, ChronoUnit.DAYS));

        mockMvc.perform(post("/api/admin/extend-plan").header("X-Admin-Token", TOKEN)
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("email", d.email(), "days", 30))))
                .andExpect(status().isOk());
        Instant second = dealerRepository.findById(d.dealerId()).orElseThrow().getPaidUntil();
        assertThat(second).isEqualTo(first.plus(30, ChronoUnit.DAYS));
    }

    @Test
    void resetPassword_newPasswordWorks_oldOneDoesNot() throws Exception {
        var d = helpers.createDealer("Shop", "adm3");
        mockMvc.perform(post("/api/admin/reset-password").header("X-Admin-Token", TOKEN)
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("email", d.email(), "newPassword", "brand-new-pass"))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", d.email(), "password", "brand-new-pass"))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", d.email(), "password", "password123"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void validation_rejectsShortPasswordAndUnknownEmail() throws Exception {
        mockMvc.perform(post("/api/admin/reset-password").header("X-Admin-Token", TOKEN)
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("email", "x@y.com", "newPassword", "short"))))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/admin/extend-plan").header("X-Admin-Token", TOKEN)
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("email", "nobody@nowhere.com", "days", 30))))
                .andExpect(status().isNotFound());
    }
}
