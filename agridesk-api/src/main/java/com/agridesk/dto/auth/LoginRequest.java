package com.agridesk.dto.auth;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** {@code login} is a 10-digit mobile number, or an email for older accounts ("email" is accepted as the key too). */
public record LoginRequest(
        @JsonAlias("email") @NotBlank @Size(max = 254) String login,
        @NotBlank @Size(max = 72) String password
) {}
