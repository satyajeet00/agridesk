package com.agridesk.dto.admin;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

/** Any login email of the shop (owner or staff) and how many days to add. */
public record ExtendPlanRequest(@NotBlank @Email String email, @Min(1) @Max(400) int days) {}
