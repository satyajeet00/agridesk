package com.agridesk.dto.admin;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

/** {@code login}: the owner's mobile number or email. */
public record ExtendPlanRequest(@JsonAlias("email") @NotBlank String login, @Min(1) @Max(400) int days) {}
