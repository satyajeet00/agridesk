package com.agridesk.dto.product;

import com.agridesk.entity.StockBatch;

import java.math.BigDecimal;
import java.time.Instant;

public record ExpiringBatchResponse(
        String id,
        String batchNo,
        Instant expiryDate,
        BigDecimal quantity,
        String productId,
        String productName,
        String unit
) {
    public static ExpiringBatchResponse from(StockBatch b) {
        return new ExpiringBatchResponse(
                b.getId(), b.getBatchNo(), b.getExpiryDate(),
                b.getQuantity(), b.getProduct().getId(), b.getProduct().getName(),
                b.getProduct().getUnit()
        );
    }
}
