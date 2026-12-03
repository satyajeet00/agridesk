package com.agridesk.dto.product;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record ProductRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Pattern(regexp = "fertilizer|pesticide|seed|other") String category,
        @Size(max = 20) String unit,
        @Pattern(regexp = "^$|\\d{4}|\\d{6}|\\d{8}", message = "HSN must be 4, 6 or 8 digits") String hsnCode,
        @DecimalMin("0") @DecimalMax("28") BigDecimal gstRate,
        @PositiveOrZero @Digits(integer = 9, fraction = 3) BigDecimal lowStockThreshold
) {}
