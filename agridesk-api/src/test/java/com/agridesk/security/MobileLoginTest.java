package com.agridesk.security;

import com.agridesk.support.AbstractIntegrationTest;
import com.agridesk.support.TestHelpers;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The mobile number is the login; email is optional and still works for older accounts. */
class MobileLoginTest extends AbstractIntegrationTest {

    private org.springframework.test.web.servlet.ResultActions signup(Map<String, Object> body) throws Exception {
        return mockMvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content(helpers.toJson(body)));
    }

    private org.springframework.test.web.servlet.ResultActions login(String login, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(helpers.toJson(Map.of("login", login, "password", password))));
    }

    @Test
    void signupWithoutEmail_thenLoginWithMobileInAnyFormat() throws Exception {
        String phone = TestHelpers.uniquePhone();
        signup(Map.of("shopName", "Patil Krishi", "ownerName", "Patil", "phone", phone, "password", "secret1234"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value(phone))
                .andExpect(jsonPath("$.email").doesNotExist());

        login(phone, "secret1234").andExpect(status().isOk()).andExpect(jsonPath("$.role").value("owner"));
        login("+91 " + phone.substring(0, 5) + " " + phone.substring(5), "secret1234").andExpect(status().isOk());
        login("0" + phone, "secret1234").andExpect(status().isOk());
        login(phone, "wrong-pass").andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error").value("invalid_credentials"));
    }

    @Test
    void sameMobileCannotSignUpTwice() throws Exception {
        String phone = TestHelpers.uniquePhone();
        signup(Map.of("shopName", "A", "ownerName", "A", "phone", phone, "password", "secret1234")).andExpect(status().isOk());
        signup(Map.of("shopName", "B", "ownerName", "B", "phone", "+91" + phone, "password", "secret1234"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("phone_already_exists"));
    }

    @Test
    void twoSignupsWithoutEmailDoNotCollide() throws Exception {
        signup(Map.of("shopName", "A", "ownerName", "A", "phone", TestHelpers.uniquePhone(), "email", "", "password", "secret1234"))
                .andExpect(status().isOk());
        signup(Map.of("shopName", "B", "ownerName", "B", "phone", TestHelpers.uniquePhone(), "email", "", "password", "secret1234"))
                .andExpect(status().isOk());
    }

    @Test
    void emailLoginStillWorks_withOldEmailKey() throws Exception {
        var d = helpers.createDealer();
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("email", d.email(), "password", "password123"))))
                .andExpect(status().isOk());
        login(d.email(), "password123").andExpect(status().isOk());
        login(d.phone(), "password123").andExpect(status().isOk());
    }

    @Test
    void garbageLoginIsJust401() throws Exception {
        login("12345", "whatever1").andExpect(status().isUnauthorized());
        login("not-a-phone", "whatever1").andExpect(status().isUnauthorized());
    }

    @Test
    void staffGetTheirOwnMobileLogin_duplicateRejected() throws Exception {
        var owner = helpers.createDealer();
        String staffPhone = TestHelpers.uniquePhone();
        mockMvc.perform(post("/api/settings/staff").header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("name", "Raju", "phone", staffPhone, "password", "staffpass1"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value(staffPhone));
        login(staffPhone, "staffpass1").andExpect(status().isOk()).andExpect(jsonPath("$.role").value("staff"));

        mockMvc.perform(post("/api/settings/staff").header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("name", "Same", "phone", owner.phone(), "password", "staffpass1"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("phone_already_exists"));
    }
}
