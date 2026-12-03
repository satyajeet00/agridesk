package com.agridesk.service;

import com.agridesk.entity.Farmer;
import com.agridesk.repository.FarmerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/**
 * The only way a farmer's balance changes: one atomic SQL increment (no lost updates under
 * concurrency), then the new value is copied onto the entity (the column is updatable=false, so this never writes).
 */
@Component
@RequiredArgsConstructor
public class FarmerBalance {

    private final FarmerRepository farmerRepository;

    public void adjust(Farmer farmer, BigDecimal delta) {
        farmerRepository.adjustBalance(farmer.getId(), delta);
        // Read back only the column: refresh() would cascade into the ledger collections.
        farmer.setOutstandingBalance(farmerRepository.currentBalance(farmer.getId()));
    }
}
