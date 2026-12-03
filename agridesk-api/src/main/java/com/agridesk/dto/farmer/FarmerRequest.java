package com.agridesk.dto.farmer;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FarmerRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank String phone,
        @Size(max = 120) String village,
        @Size(max = 255) String crops
) {}
