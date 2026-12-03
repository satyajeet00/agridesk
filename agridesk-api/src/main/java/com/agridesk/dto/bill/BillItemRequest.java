package com.agridesk.dto.bill;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

/** batchId optional: when absent, stock is drawn FIFO (earliest expiry first) across the product's batches. */
public record BillItemRequest(
        @NotBlank String productId,
        String batchId,
        @NotNull @Positive @Digits(integer = 9, fraction = 3) BigDecimal quantity,
        @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal unitPrice
) {}
