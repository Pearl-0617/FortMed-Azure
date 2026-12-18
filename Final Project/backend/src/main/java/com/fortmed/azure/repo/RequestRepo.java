package com.fortmed.azure.repo;

import com.fortmed.azure.model.ChangeRequest;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RequestRepo extends JpaRepository<ChangeRequest, Long> {
    List<ChangeRequest> findAllByOrderByCreatedAtDesc();
    List<ChangeRequest> findByReservationId(Long reservationId);
}
