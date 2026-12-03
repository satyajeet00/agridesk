package com.agridesk.service;

import com.agridesk.common.ApiException;
import com.agridesk.common.Phones;
import com.agridesk.dto.farmer.FarmerRequest;
import com.agridesk.dto.farmer.FarmerResponse;
import com.agridesk.dto.farmer.FarmerStatementResponse;
import com.agridesk.entity.CreditEntry;
import com.agridesk.entity.Dealer;
import com.agridesk.entity.Farmer;
import com.agridesk.repository.BillRepository;
import com.agridesk.repository.CreditEntryRepository;
import com.agridesk.repository.DealerRepository;
import com.agridesk.repository.FarmerRepository;
import com.agridesk.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FarmerService {

    private final FarmerRepository farmerRepository;
    private final DealerRepository dealerRepository;
    private final BillRepository billRepository;
    private final CreditEntryRepository creditEntryRepository;

    @Transactional(readOnly = true)
    public List<FarmerResponse> list() {
        return farmerRepository
                .findByDealer_IdOrderByOutstandingBalanceDescNameAsc(CurrentUser.dealerId())
                .stream().map(FarmerResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public FarmerResponse get(String id) {
        return FarmerResponse.from(find(id));
    }

    @Transactional(readOnly = true)
    public FarmerStatementResponse statement(String id) {
        Farmer farmer = find(id);
        BigDecimal running = BigDecimal.ZERO;
        BigDecimal totalCredit = BigDecimal.ZERO;
        BigDecimal totalPayment = BigDecimal.ZERO;
        List<FarmerStatementResponse.Line> lines = new ArrayList<>();
        for (CreditEntry e : creditEntryRepository.findByFarmer_IdOrderByDateAscCreatedAtAsc(farmer.getId())) {
            boolean credit = "credit".equals(e.getType());
            running = credit ? running.add(e.getAmount()) : running.subtract(e.getAmount());
            if (credit) totalCredit = totalCredit.add(e.getAmount());
            else totalPayment = totalPayment.add(e.getAmount());
            lines.add(new FarmerStatementResponse.Line(
                    e.getId(), e.getType(), e.getAmount(), e.getNote(),
                    e.getBill() == null ? null : e.getBill().getId(),
                    e.getBill() == null ? null : e.getBill().getBillNo(),
                    e.getDate(), running));
        }
        return new FarmerStatementResponse(FarmerResponse.from(farmer), totalCredit, totalPayment, lines);
    }

    @Transactional
    public FarmerResponse create(FarmerRequest req) {
        Dealer dealer = dealerRepository.findById(CurrentUser.dealerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "dealer_not_found"));
        Farmer farmer = Farmer.builder()
                .name(req.name().trim())
                .phone(Phones.normalize(req.phone()))
                .village(blankToNull(req.village()))
                .crops(blankToNull(req.crops()))
                .outstandingBalance(BigDecimal.ZERO)
                .dealer(dealer)
                .build();
        return FarmerResponse.from(farmerRepository.save(farmer));
    }

    @Transactional
    public FarmerResponse update(String id, FarmerRequest req) {
        Farmer farmer = find(id);
        farmer.setName(req.name().trim());
        farmer.setPhone(Phones.normalize(req.phone()));
        farmer.setVillage(blankToNull(req.village()));
        farmer.setCrops(blankToNull(req.crops()));
        return FarmerResponse.from(farmer);
    }

    /** Only farmers with no bills and no ledger history can be deleted: financial records are never destroyed. */
    @Transactional
    public void delete(String id) {
        Farmer farmer = find(id);
        if (billRepository.existsByFarmer_Id(farmer.getId()) || creditEntryRepository.existsByFarmer_Id(farmer.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "farmer_has_history");
        }
        farmerRepository.delete(farmer);
    }

    private Farmer find(String id) {
        return farmerRepository.findByIdAndDealer_Id(id, CurrentUser.dealerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "farmer_not_found"));
    }

    static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
