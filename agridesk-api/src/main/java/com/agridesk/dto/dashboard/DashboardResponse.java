package com.agridesk.dto.dashboard;

import com.agridesk.dto.bill.BillResponse;
import com.agridesk.dto.farmer.FarmerResponse;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        long totalFarmers,
        BigDecimal totalOutstanding,
        BigDecimal todaySales,
        BigDecimal monthSales,
        long expiringStock,
        long lowStock,
        List<FarmerResponse> topDebtors,
        List<BillResponse> recentBills
) {}
