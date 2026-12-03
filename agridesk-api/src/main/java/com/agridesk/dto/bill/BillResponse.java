package com.agridesk.dto.bill;

import com.agridesk.entity.Bill;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record BillResponse(
        String id,
        String billNo,
        BigDecimal subtotal,
        BigDecimal gstAmount,
        BigDecimal cgstAmount,
        BigDecimal sgstAmount,
        BigDecimal totalAmount,
        BigDecimal paidAmount,
        BigDecimal creditAmount,
        String method,
        String status,
        String farmerId,
        String farmerName,
        String farmerPhone,
        String farmerVillage,
        List<BillItemResponse> items,
        Instant createdAt,
        Instant cancelledAt
) {
    public static BillResponse from(Bill b) {
        List<BillItemResponse> items = b.getItems() == null
                ? List.of()
                : b.getItems().stream().map(BillItemResponse::from).toList();
        return new BillResponse(
                b.getId(), b.getBillNo(),
                b.getSubtotal(), b.getGstAmount(), b.getCgstAmount(), b.getSgstAmount(),
                b.getTotalAmount(), b.getPaidAmount(), b.getCreditAmount(),
                b.getMethod(), b.getStatus(),
                b.getFarmer().getId(),
                b.getFarmer().getName(),
                b.getFarmer().getPhone(),
                b.getFarmer().getVillage(),
                items,
                b.getCreatedAt(),
                b.getCancelledAt()
        );
    }
}
