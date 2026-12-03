package com.agridesk.dto.settings;

import jakarta.validation.constraints.*;

public record DealerUpdateRequest(
        @NotBlank @Size(max = 120) String shopName,
        String phone,
        @Email @Size(max = 254) String email,
        @Size(max = 500) String address,
        @Pattern(regexp = "^$|^\\d{2}[A-Z]{5}\\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$", message = "invalid GSTIN") String gstin,
        @Pattern(regexp = "hi|en|mr") String language
) {}
