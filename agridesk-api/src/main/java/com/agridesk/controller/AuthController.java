package com.agridesk.controller;

import com.agridesk.dto.auth.AuthResponse;
import com.agridesk.dto.auth.LoginRequest;
import com.agridesk.dto.auth.SignupRequest;
import com.agridesk.security.AuthPrincipal;
import com.agridesk.security.CurrentUser;
import com.agridesk.service.AuthService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "1. Auth", description = "Signup, login, and current-user lookup. Signup and login are the only public endpoints; everything else requires the returned JWT.")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/signup")
    public AuthResponse signup(@Valid @RequestBody SignupRequest req, HttpServletRequest http) {
        return authService.signup(req, http.getRemoteAddr());
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req, HttpServletRequest http) {
        // Behind Render/Vercel the real client IP comes via X-Forwarded-For (server.forward-headers-strategy).
        return authService.login(req, http.getRemoteAddr());
    }

    public record ChangePasswordRequest(
            @jakarta.validation.constraints.NotBlank String currentPassword,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(min = 8, max = 72) String newPassword) {}

    @PutMapping("/password")
    public Map<String, Object> changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        authService.changePassword(CurrentUser.userId(), req.currentPassword(), req.newPassword());
        return Map.of("success", true);
    }

    @GetMapping("/me")
    public Map<String, String> me() {
        AuthPrincipal p = CurrentUser.get();
        return Map.of(
                "userId", p.userId(),
                "email", p.email(),
                "dealerId", p.dealerId(),
                "role", p.role()
        );
    }
}
