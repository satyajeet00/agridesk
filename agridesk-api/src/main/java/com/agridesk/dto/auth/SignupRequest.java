package com.agridesk.dto.auth;

import jakarta.validation.constraints.*;

public record SignupRequest(
        @NotBlank @Size(max = 120) String shopName,
        @NotBlank @Size(max = 120) String ownerName,
        @NotBlank String phone,
        @Email @Size(max = 254) String email,   // optional: the mobile number is the login
        @NotBlank @Size(min = 8, max = 72) String password,
        @Pattern(regexp = "hi|en|mr") String language
) {}
