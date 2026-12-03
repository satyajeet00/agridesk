package com.agridesk.service;

import com.agridesk.common.ApiException;
import com.agridesk.common.Money;
import com.agridesk.dto.ledger.LedgerEntryRequest;
import com.agridesk.dto.ledger.LedgerEntryResponse;
import com.agridesk.entity.CreditEntry;
import com.agridesk.entity.Farmer;
import com.agridesk.repository.CreditEntryRepository;
import com.agridesk.repository.FarmerRepository;
import com.agridesk.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class LedgerService {

    private final CreditEntryRepository creditEntryRepository;
    private final FarmerRepository farmerRepository;
    private final FarmerBalance farmerBalance;

    // Far-future sentinel instead of a null upper bound (see CreditEntryRepository).
    private static final Instant FAR_FUTURE = Instant.parse("9999-12-31T23:59:59Z");

    @Transactional(readOnly = true)
    public List<LedgerEntryResponse> list(Instant from, Instant to) {
        Instant lo = (from != null) ? from : Instant.EPOCH;
        Instant hi = (to != null) ? to : FAR_FUTURE;
        return creditEntryRepository.findByDealer(CurrentUser.dealerId(), lo, hi)
                .stream().map(LedgerEntryResponse::from).toList();
    }

    @Transactional
    public LedgerEntryResponse addCredit(LedgerEntryRequest req) {
        return addEntry(req, "credit");
    }

    /** Payments larger than the balance are allowed: the excess is an advance (negative balance). */
    @Transactional
    public LedgerEntryResponse addPayment(LedgerEntryRequest req) {
        return addEntry(req, "payment");
    }

    private LedgerEntryResponse addEntry(LedgerEntryRequest req, String type) {
        Farmer farmer = farmerRepository.findByIdAndDealer_Id(req.farmerId(), CurrentUser.dealerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "farmer_not_found"));
        BigDecimal amount = Money.rupees(req.amount());
        CreditEntry entry = creditEntryRepository.save(CreditEntry.builder()
                .type(type)
                .amount(amount)
                .note(FarmerService.blankToNull(req.note()))
                .farmer(farmer)
                .date(Instant.now())
                .build());
        BigDecimal delta = "credit".equals(type) ? amount : amount.negate();
        farmerBalance.adjust(farmer, delta);
        return LedgerEntryResponse.from(entry);
    }

    /** Manual entries only. A bill's udhari is removed by cancelling the bill. */
    @Transactional
    public void delete(String id) {
        CreditEntry entry = creditEntryRepository.findByIdAndFarmer_Dealer_Id(id, CurrentUser.dealerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "entry_not_found"));
        if (entry.getBill() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "entry_linked_to_bill");
        }
        Farmer farmer = entry.getFarmer();
        BigDecimal delta = "credit".equals(entry.getType()) ? entry.getAmount().negate() : entry.getAmount();
        farmerBalance.adjust(farmer, delta);
        creditEntryRepository.delete(entry);
    }
}
