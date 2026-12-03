package com.agridesk.dto.bill;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

/**
 * paidAmount: null means "paid in full" for cash/UPI and "nothing paid" for credit.
 * Amounts above the bill total are capped at the total.
 */
public record BillRequest(
        @NotBlank String farmerId,
        @NotEmpty @Size(max = 50) @Valid List<BillItemRequest> items,
        @Pattern(regexp = "cash|upi|credit") String method,
        @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal paidAmount
) {}
