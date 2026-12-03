package com.agridesk.repository;

import com.agridesk.entity.CreditEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface CreditEntryRepository extends JpaRepository<CreditEntry, String> {

    // Caller MUST pass non-null from/to: ":from IS NULL OR ..." fails on PostgreSQL
    // with 42P18. LedgerService substitutes EPOCH / a far-future sentinel.
    @Query("SELECT e FROM CreditEntry e JOIN FETCH e.farmer f WHERE f.dealer.id = :dealerId " +
           "AND e.date >= :from AND e.date <= :to " +
           "ORDER BY e.date DESC")
    List<CreditEntry> findByDealer(@Param("dealerId") String dealerId,
                                   @Param("from") Instant from,
                                   @Param("to") Instant to);

    Optional<CreditEntry> findByIdAndFarmer_Dealer_Id(String id, String dealerId);

    List<CreditEntry> findByFarmer_IdOrderByDateAscCreatedAtAsc(String farmerId);

    List<CreditEntry> findByBill_Id(String billId);

    boolean existsByFarmer_Id(String farmerId);
}
