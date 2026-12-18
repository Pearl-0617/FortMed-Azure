package com.fortmed.azure.model;

import com.fortmed.azure.model.Enums.Reason;
import jakarta.persistence.*;
import java.time.LocalDate;

/** One room is not available from startDate (included) to endDate (the check-out day, not included). */
@Entity
@Table(name = "availability_records")
public class AvailabilityRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(optional = false) @JoinColumn(name = "room_id") public Room room;
    @Column(nullable = true) public LocalDate startDate;
    @Column(nullable = true) public LocalDate endDate;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public Reason reason;
    public String note;
    public Long reservationId;
    public String createdBy;
}
