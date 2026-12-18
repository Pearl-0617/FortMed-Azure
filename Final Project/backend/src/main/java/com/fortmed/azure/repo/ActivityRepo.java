package com.fortmed.azure.repo;

import com.fortmed.azure.model.ActivityLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ActivityRepo extends JpaRepository<ActivityLog, Long> {
    List<ActivityLog> findTop200ByOrderByChangedAtDesc();
    List<ActivityLog> findTop200ByEntityTypeOrderByChangedAtDesc(String entityType);
    List<ActivityLog> findByEntityTypeAndEntityIdOrderByChangedAtDesc(String entityType, Long entityId);
}
