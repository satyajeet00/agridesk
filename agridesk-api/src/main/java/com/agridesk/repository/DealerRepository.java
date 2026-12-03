package com.agridesk.repository;

import com.agridesk.entity.Dealer;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface DealerRepository extends JpaRepository<Dealer, String> {

    /** SELECT ... FOR UPDATE: serializes bill creation per dealer (bill serial + stock). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Dealer d WHERE d.id = :id")
    Optional<Dealer> findByIdForUpdate(@Param("id") String id);
}
