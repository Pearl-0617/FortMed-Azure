package com.fortmed.azure.repo;

import com.fortmed.azure.model.AvailabilityRecord;
import com.fortmed.azure.model.Enums.Reason;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AvailabilityRepo extends JpaRepository<AvailabilityRecord, Long> {
    @Query("select a from AvailabilityRecord a where a.room.id = :roomId and a.startDate < :end and a.endDate > :start")
    List<AvailabilityRecord> overlapping(@Param("roomId") Long roomId, @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("select a from AvailabilityRecord a where a.startDate < :end and a.endDate > :start")
    List<AvailabilityRecord> overlappingAll(@Param("start") LocalDate start, @Param("end") LocalDate end);

    List<AvailabilityRecord> findByReservationId(Long reservationId);

    List<AvailabilityRecord> findByEndDateGreaterThanEqualOrderByStartDate(LocalDate date);

    @Query("select count(a) > 0 from AvailabilityRecord a where a.room.id = :roomId and a.reason = :reason and a.endDate > :today")
    boolean existsUpcoming(@Param("roomId") Long roomId, @Param("reason") Reason reason, @Param("today") LocalDate today);
}
