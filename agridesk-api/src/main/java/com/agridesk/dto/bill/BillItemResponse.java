package com.agridesk.dto.bill;

import com.agridesk.entity.BillItem;

import java.math.BigDecimal;

public record BillItemResponse(
        String id,
        BigDecimal quantity,
        BigDecimal unitPrice,
        BigDecimal total,
        BigDecimal gstRate,
        BigDecimal gstAmount,
        String hsnCode,
        String productId,
        String productName,
        String unit,
        String batchId,
        String batchNo
) {
    public static BillItemResponse from(BillItem i) {
        return new BillItemResponse(
                i.getId(),
                i.getQuantity(),
                i.getUnitPrice(),
                i.getTotal(),
                i.getGstRate(),
                i.getGstAmount(),
                i.getHsnCode(),
                i.getProduct().getId(),
                i.getProduct().getName(),
                i.getProduct().getUnit(),
                i.getBatch() == null ? null : i.getBatch().getId(),
                i.getBatch() == null ? null : i.getBatch().getBatchNo()
        );
    }
}
