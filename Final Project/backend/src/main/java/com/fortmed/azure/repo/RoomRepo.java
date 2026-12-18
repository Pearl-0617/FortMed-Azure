package com.fortmed.azure.repo;

import com.fortmed.azure.model.Room;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoomRepo extends JpaRepository<Room, Long> {
    /** Locks the rooms until the transaction ends, so two staff cannot book the same room at once (FR-049). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Room r where r.id in :ids order by r.id")
    List<Room> lockAll(@Param("ids") Collection<Long> ids);
}
