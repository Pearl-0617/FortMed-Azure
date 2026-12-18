package com.fortmed.azure.repo;

import com.fortmed.azure.model.Enums.ReservationStatus;
import com.fortmed.azure.model.Reservation;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservationRepo extends JpaRepository<Reservation, Long> {
    List<Reservation> findAllByOrderByCheckInDesc();
    Optional<Reservation> findByReference(String reference);
    long countByStatus(ReservationStatus status);

    @Query("SELECT r FROM Reservation r WHERE r.checkIn = :day AND r.status = :status")
    List<Reservation> findByCheckInAndStatus(@Param("day") LocalDate day, @Param("status") ReservationStatus status);

    List<Reservation> findByCheckOutAndStatus(LocalDate day, ReservationStatus status);

    @Query("SELECT r FROM Reservation r WHERE r.checkIn BETWEEN :from AND :to ORDER BY r.checkIn ASC")
    List<Reservation> findByCheckInBetweenOrderByCheckIn(@Param("from") LocalDate from, @Param("to") LocalDate to);
}
