package com.agridesk.dto.farmer;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** A farmer's khata: every entry oldest first with the running balance after it. */
public record FarmerStatementResponse(
        FarmerResponse farmer,
        BigDecimal totalCredit,
        BigDecimal totalPayment,
        List<Line> entries
) {
    public record Line(
            String id,
            String type,
            BigDecimal amount,
            String note,
            String billId,
            String billNo,
            Instant date,
            BigDecimal balanceAfter
    ) {}
}
