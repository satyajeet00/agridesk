package com.agridesk.dto.product;

import com.agridesk.entity.Product;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record ProductResponse(
        String id,
        String name,
        String category,
        String unit,
        String hsnCode,
        BigDecimal gstRate,
        BigDecimal lowStockThreshold,
        BigDecimal totalQuantity,
        boolean lowStock,
        List<StockBatchResponse> stockBatches
) {
    public static ProductResponse from(Product p) {
        List<StockBatchResponse> batches = p.getStockBatches() == null
                ? List.of()
                : p.getStockBatches().stream().map(StockBatchResponse::from).toList();
        BigDecimal total = sellableQuantity(p);
        return new ProductResponse(
                p.getId(), p.getName(), p.getCategory(),
                p.getUnit(), p.getHsnCode(), p.getGstRate(),
                p.getLowStockThreshold(), total, isLowStock(p, total),
                batches
        );
    }

    /** Quantity in non-expired batches. */
    public static BigDecimal sellableQuantity(Product p) {
        Instant now = Instant.now();
        if (p.getStockBatches() == null) return BigDecimal.ZERO;
        return p.getStockBatches().stream()
                .filter(b -> b.getExpiryDate() == null || b.getExpiryDate().isAfter(now))
                .map(b -> b.getQuantity())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public static boolean isLowStock(Product p, BigDecimal total) {
        BigDecimal threshold = p.getLowStockThreshold() == null ? BigDecimal.ZERO : p.getLowStockThreshold();
        return total.compareTo(threshold) <= 0;
    }
}
