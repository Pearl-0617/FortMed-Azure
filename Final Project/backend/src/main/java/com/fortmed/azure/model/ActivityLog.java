package com.fortmed.azure.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Who changed what and when. entityType + entityId point to the record (no foreign key). */
@Entity
@Table(name = "activity_log")
public class ActivityLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(nullable = false) public String entityType;
    @Column(nullable = false) public Long entityId;
    @Column(nullable = false) public String action;
    public String oldValue;
    public String newValue;
    @Column(length = 1000) public String note;
    public String changedBy;
    public LocalDateTime changedAt;
}
