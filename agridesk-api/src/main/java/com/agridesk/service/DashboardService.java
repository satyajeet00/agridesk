package com.agridesk.service;

import com.agridesk.dto.bill.BillResponse;
import com.agridesk.dto.dashboard.DashboardResponse;
import com.agridesk.dto.farmer.FarmerResponse;
import com.agridesk.dto.product.ProductResponse;
import com.agridesk.repository.BillRepository;
import com.agridesk.repository.FarmerRepository;
import com.agridesk.repository.ProductRepository;
import com.agridesk.repository.StockBatchRepository;
import com.agridesk.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final FarmerRepository farmerRepository;
    private final BillRepository billRepository;
    private final StockBatchRepository stockBatchRepository;
    private final ProductRepository productRepository;

    /** Dealers are in India; "today" must not follow the server's UTC clock. */
    @Value("${agridesk.business-zone:Asia/Kolkata}")
    private String businessZone;

    @Transactional(readOnly = true)
    public DashboardResponse getOverview() {
        String dealerId = CurrentUser.dealerId();
        ZoneId zone = ZoneId.of(businessZone);
        LocalDate today = LocalDate.now(zone);
        Instant startOfDay = today.atStartOfDay(zone).toInstant();
        Instant startOfMonth = today.withDayOfMonth(1).atStartOfDay(zone).toInstant();
        Instant now = Instant.now();

        long totalFarmers = farmerRepository.countByDealer_Id(dealerId);
        BigDecimal totalOutstanding = farmerRepository.sumOutstandingByDealer(dealerId);
        // Shop takings are the owner's business; staff get null and the screen hides the cards.
        boolean owner = CurrentUser.isOwner();
        BigDecimal todaySales = owner ? billRepository.sumTotalAmountSince(dealerId, startOfDay) : null;
        BigDecimal monthSales = owner ? billRepository.sumTotalAmountSince(dealerId, startOfMonth) : null;
        long expiringStock = stockBatchRepository.countExpiring(dealerId, now, now.plus(30, ChronoUnit.DAYS));
        long lowStock = productRepository.findByDealer_IdOrderByNameAsc(dealerId).stream()
                .filter(p -> ProductResponse.isLowStock(p, ProductResponse.sellableQuantity(p)))
                .count();

        List<FarmerResponse> topDebtors = farmerRepository
                .findTopDebtors(dealerId, PageRequest.of(0, 5))
                .stream().map(FarmerResponse::from).toList();

        List<BillResponse> recentBills = billRepository
                .findTop5ByDealer_IdAndStatusNotOrderByCreatedAtDesc(dealerId, "cancelled")
                .stream().map(BillResponse::from).toList();

        return new DashboardResponse(
                totalFarmers,
                nz(totalOutstanding),
                owner ? nz(todaySales) : null, owner ? nz(monthSales) : null,
                expiringStock, lowStock,
                topDebtors, recentBills
        );
    }

    private static BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }
}
