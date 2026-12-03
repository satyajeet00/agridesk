package com.agridesk.repository;

import com.agridesk.entity.Farmer;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface FarmerRepository extends JpaRepository<Farmer, String> {
    List<Farmer> findByDealer_IdOrderByOutstandingBalanceDescNameAsc(String dealerId);
    Optional<Farmer> findByIdAndDealer_Id(String id, String dealerId);
    long countByDealer_Id(String dealerId);

    /**
     * The only way a balance changes: an atomic in-database add, so concurrent
     * entries for the same farmer can never overwrite each other.
     */
    @Modifying(flushAutomatically = true)
    @Query("UPDATE Farmer f SET f.outstandingBalance = f.outstandingBalance + :delta WHERE f.id = :id")
    int adjustBalance(@Param("id") String id, @Param("delta") BigDecimal delta);

    @Query("SELECT f.outstandingBalance FROM Farmer f WHERE f.id = :id")
    BigDecimal currentBalance(@Param("id") String id);

    @Query("SELECT COALESCE(SUM(f.outstandingBalance), 0) FROM Farmer f WHERE f.dealer.id = :dealerId AND f.outstandingBalance > 0")
    BigDecimal sumOutstandingByDealer(@Param("dealerId") String dealerId);

    @Query("SELECT f FROM Farmer f WHERE f.dealer.id = :dealerId AND f.outstandingBalance > 0 ORDER BY f.outstandingBalance DESC")
    List<Farmer> findTopDebtors(@Param("dealerId") String dealerId, Pageable pageable);
}
