package com.agridesk.dto.dashboard;

import com.agridesk.dto.bill.BillResponse;
import com.agridesk.dto.farmer.FarmerResponse;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        long totalFarmers,
        BigDecimal totalOutstanding,
        /** Null for staff: only the owner sees the shop's takings. */
        BigDecimal todaySales,
        /** Null for staff. */
        BigDecimal monthSales,
        long expiringStock,
        long lowStock,
        List<FarmerResponse> topDebtors,
        List<BillResponse> recentBills
) {}
