package com.agridesk.service;

import com.agridesk.common.ApiException;
import com.agridesk.common.Money;
import com.agridesk.dto.bill.BillItemRequest;
import com.agridesk.dto.bill.BillRequest;
import com.agridesk.dto.bill.BillResponse;
import com.agridesk.entity.*;
import com.agridesk.repository.*;
import com.agridesk.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Bill creation and cancellation. Everything that touches money or stock for one
 * bill happens in one transaction, under a row lock on the dealer, so bill serials
 * are gapless-per-dealer and two bills cannot oversell the same batch.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BillService {

    private final BillRepository billRepository;
    private final FarmerRepository farmerRepository;
    private final FarmerBalance farmerBalance;
    private final DealerRepository dealerRepository;
    private final ProductRepository productRepository;
    private final StockBatchRepository stockBatchRepository;
    private final CreditEntryRepository creditEntryRepository;

    @Transactional(readOnly = true)
    public List<BillResponse> list() {
        return billRepository.findByDealer_IdOrderByCreatedAtDesc(CurrentUser.dealerId())
                .stream().map(BillResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public BillResponse get(String id) {
        return BillResponse.from(find(id));
    }

    @Transactional
    public BillResponse create(BillRequest req) {
        String dealerId = CurrentUser.dealerId();
        Instant now = Instant.now();

        Dealer dealer = dealerRepository.findByIdForUpdate(dealerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "dealer_not_found"));
        Farmer farmer = farmerRepository.findByIdAndDealer_Id(req.farmerId(), dealerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "farmer_not_found"));

        String method = req.method() == null ? "cash" : req.method();
        Bill bill = Bill.builder()
                .billNo(String.format("B-%04d", dealer.getNextBillSeq()))
                .method(method)
                .farmer(farmer)
                .dealer(dealer)
                .items(new ArrayList<>())
                .build();

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal gstTotal = BigDecimal.ZERO;
        for (BillItemRequest itemReq : req.items()) {
            Product product = productRepository.findByIdAndDealer_Id(itemReq.productId(), dealerId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "product_not_found"));
            BigDecimal unitPrice = Money.rupees(itemReq.unitPrice());
            for (Allocation a : allocate(product, itemReq, dealerId, now)) {
                a.batch().setQuantity(a.batch().getQuantity().subtract(a.quantity()));
                BigDecimal taxable = Money.rupees(a.quantity().multiply(unitPrice));
                BigDecimal gst = Money.percent(taxable, product.getGstRate());
                subtotal = subtotal.add(taxable);
                gstTotal = gstTotal.add(gst);
                bill.getItems().add(BillItem.builder()
                        .quantity(a.quantity())
                        .unitPrice(unitPrice)
                        .total(taxable)
                        .gstRate(product.getGstRate())
                        .gstAmount(gst)
                        .hsnCode(product.getHsnCode())
                        .bill(bill)
                        .product(product)
                        .batch(a.batch())
                        .build());
            }
        }

        BigDecimal total = Money.rupees(subtotal.add(gstTotal));
        // Intra-state supply: CGST and SGST are each half of GST; any odd paisa goes to SGST.
        BigDecimal cgst = gstTotal.divide(BigDecimal.valueOf(2), 2, RoundingMode.DOWN);
        BigDecimal sgst = gstTotal.subtract(cgst);

        BigDecimal paid;
        if (req.paidAmount() == null) {
            paid = "credit".equals(method) ? BigDecimal.ZERO : total;
        } else {
            paid = Money.rupees(req.paidAmount()).min(total);
        }
        BigDecimal credit = total.subtract(paid);

        bill.setSubtotal(Money.rupees(subtotal));
        bill.setGstAmount(Money.rupees(gstTotal));
        bill.setCgstAmount(cgst);
        bill.setSgstAmount(sgst);
        bill.setTotalAmount(total);
        bill.setPaidAmount(paid);
        bill.setCreditAmount(credit);
        bill.setStatus(credit.signum() > 0 ? "partial" : "paid");
        bill = billRepository.save(bill);

        dealer.setNextBillSeq(dealer.getNextBillSeq() + 1);

        if (credit.signum() > 0) {
            creditEntryRepository.save(CreditEntry.builder()
                    .type("credit")
                    .amount(credit)
                    .note("Bill #" + bill.getBillNo())
                    .bill(bill)
                    .farmer(farmer)
                    .date(now)
                    .build());
            farmerBalance.adjust(farmer, credit);
        }
        log.info("bill created dealer={} bill={} no={} total={}", dealerId, bill.getId(), bill.getBillNo(), total);
        return BillResponse.from(bill);
    }

    /**
     * Cancels a bill: keeps the record (GST serials must not be reused), puts the
     * stock back, and removes the bill's own udhari entry so the farmer balance
     * is reversed exactly once.
     */
    @Transactional
    public BillResponse cancel(String id) {
        String dealerId = CurrentUser.dealerId();
        dealerRepository.findByIdForUpdate(dealerId);
        Bill bill = find(id);
        if ("cancelled".equals(bill.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "bill_already_cancelled");
        }
        for (BillItem item : bill.getItems()) {
            if (item.getBatch() != null) {
                item.getBatch().setQuantity(item.getBatch().getQuantity().add(item.getQuantity()));
            }
        }
        Farmer farmer = bill.getFarmer();
        for (CreditEntry entry : creditEntryRepository.findByBill_Id(bill.getId())) {
            BigDecimal delta = "credit".equals(entry.getType()) ? entry.getAmount().negate() : entry.getAmount();
            farmerBalance.adjust(farmer, delta);
            creditEntryRepository.delete(entry);
        }
        bill.setStatus("cancelled");
        bill.setCancelledAt(Instant.now());
        log.info("bill cancelled dealer={} bill={} no={}", dealerId, bill.getId(), bill.getBillNo());
        return BillResponse.from(bill);
    }

    private Bill find(String id) {
        return billRepository.findByIdAndDealer_Id(id, CurrentUser.dealerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "bill_not_found"));
    }

    private record Allocation(StockBatch batch, BigDecimal quantity) {}

    /** Picks the batch(es) to draw from. Throws 409 insufficient_stock when there is not enough. */
    private List<Allocation> allocate(Product product, BillItemRequest req, String dealerId, Instant now) {
        BigDecimal wanted = req.quantity().setScale(3, RoundingMode.HALF_UP);
        if (req.batchId() != null && !req.batchId().isBlank()) {
            StockBatch batch = stockBatchRepository.findByIdAndProduct_Dealer_Id(req.batchId(), dealerId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "batch_not_found"));
            if (!batch.getProduct().getId().equals(product.getId())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "batch_product_mismatch");
            }
            if (batch.getExpiryDate() != null && !batch.getExpiryDate().isAfter(now)) {
                throw new ApiException(HttpStatus.CONFLICT, "batch_expired");
            }
            if (batch.getQuantity().compareTo(wanted) < 0) {
                throw new ApiException(HttpStatus.CONFLICT, "insufficient_stock");
            }
            return List.of(new Allocation(batch, wanted));
        }
        List<Allocation> out = new ArrayList<>();
        BigDecimal remaining = wanted;
        for (StockBatch b : stockBatchRepository.findSellable(product.getId(), now)) {
            if (remaining.signum() <= 0) break;
            BigDecimal take = b.getQuantity().min(remaining);
            out.add(new Allocation(b, take));
            remaining = remaining.subtract(take);
        }
        if (remaining.signum() > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "insufficient_stock");
        }
        return out;
    }
}
