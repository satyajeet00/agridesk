package com.agridesk.dto.settings;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StaffRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank String phone,                 // the staff member's own mobile: their login
        @Email @Size(max = 254) String email,   // optional
        @NotBlank @Size(min = 8, max = 72) String password
) {}
