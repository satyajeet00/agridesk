package com.agridesk.dto.product;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;

public record StockBatchRequest(
        @NotBlank String productId,
        @Size(max = 50) String batchNo,
        @NotNull @Positive @Digits(integer = 9, fraction = 3) BigDecimal quantity,
        @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal costPrice,
        @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal sellingPrice,
        Instant expiryDate,
        @Size(max = 120) String supplierName
) {}
