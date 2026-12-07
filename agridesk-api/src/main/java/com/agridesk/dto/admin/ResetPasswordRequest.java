package com.agridesk.dto.admin;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** {@code login}: the user's mobile number or email. */
public record ResetPasswordRequest(@JsonAlias("email") @NotBlank String login, @NotBlank @Size(min = 8, max = 100) String newPassword) {}
