package com.fortmed.azure.model;

import com.fortmed.azure.model.Enums.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
public class Payment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(optional = false) @JoinColumn(name = "reservation_id") public Reservation reservation;
    @Column(nullable = false, precision = 10, scale = 2) public BigDecimal amount;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public PayMethod method;
    public String transactionRef;
    public LocalDate paidOn;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public PayStatus status = PayStatus.PENDING_VERIFICATION;
    public String reviewedBy;
    public String reviewNote;
    public String recordedBy;
    public LocalDateTime createdAt;
}
