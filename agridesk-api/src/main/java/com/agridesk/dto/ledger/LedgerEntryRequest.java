package com.agridesk.dto.ledger;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record LedgerEntryRequest(
        @NotBlank String farmerId,
        @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal amount,
        @Size(max = 255) String note
) {}
