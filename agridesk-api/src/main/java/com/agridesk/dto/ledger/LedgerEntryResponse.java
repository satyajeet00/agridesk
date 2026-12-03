package com.agridesk.dto.ledger;

import com.agridesk.entity.CreditEntry;

import java.math.BigDecimal;
import java.time.Instant;

public record LedgerEntryResponse(
        String id,
        String type,
        BigDecimal amount,
        String note,
        String billId,
        String billNo,
        String farmerId,
        String farmerName,
        String farmerPhone,
        Instant date
) {
    public static LedgerEntryResponse from(CreditEntry e) {
        return new LedgerEntryResponse(
                e.getId(),
                e.getType(),
                e.getAmount(),
                e.getNote(),
                e.getBill() == null ? null : e.getBill().getId(),
                e.getBill() == null ? null : e.getBill().getBillNo(),
                e.getFarmer().getId(),
                e.getFarmer().getName(),
                e.getFarmer().getPhone(),
                e.getDate()
        );
    }
}
