package com.agridesk.controller;

import com.agridesk.common.ApiException;
import com.agridesk.dto.admin.ExtendPlanRequest;
import com.agridesk.dto.admin.ResetPasswordRequest;
import com.agridesk.service.AdminService;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

/**
 * Founder-only operations, authorised by the X-Admin-Token header.
 * Off unless ADMIN_TOKEN (>= 32 chars) is set; a missing or wrong token gets 404, so the endpoints are not discoverable.
 */
@Hidden
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @Value("${agridesk.admin-token:}")
    private String adminToken;

    @PostMapping("/extend-plan")
    public Map<String, Object> extendPlan(@RequestHeader(value = "X-Admin-Token", required = false) String token,
                                          @Valid @RequestBody ExtendPlanRequest req) {
        check(token);
        return adminService.extendPlan(req.email(), req.days());
    }

    @PostMapping("/reset-password")
    public Map<String, Object> resetPassword(@RequestHeader(value = "X-Admin-Token", required = false) String token,
                                             @Valid @RequestBody ResetPasswordRequest req) {
        check(token);
        return adminService.resetPassword(req.email(), req.newPassword());
    }

    private void check(String token) {
        boolean enabled = adminToken != null && adminToken.length() >= 32;
        boolean ok = enabled && token != null && MessageDigest.isEqual(
                adminToken.getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8));
        if (!ok) throw new ApiException(HttpStatus.NOT_FOUND, "not_found");
    }
}
