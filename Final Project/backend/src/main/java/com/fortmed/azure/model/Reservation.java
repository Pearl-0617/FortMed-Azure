package com.fortmed.azure.model;

import com.fortmed.azure.model.Enums.ReservationStatus;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "reservations")
public class Reservation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(unique = true) public String reference;
    @Column(nullable = false) public String guestName;
    public String contact;
    @ManyToOne(optional = false) @JoinColumn(name = "room_id") public Room room;
    @Column(nullable = false) public LocalDate checkIn;
    @Column(nullable = false) public LocalDate checkOut;
    public int guests;
    public String source;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public ReservationStatus status = ReservationStatus.PENDING;
    @Column(nullable = false, precision = 10, scale = 2) public BigDecimal totalAmount;
    public LocalDateTime createdAt;
    public String createdBy;
    @Transient public BigDecimal paid;
    @Transient public BigDecimal balance;
}
