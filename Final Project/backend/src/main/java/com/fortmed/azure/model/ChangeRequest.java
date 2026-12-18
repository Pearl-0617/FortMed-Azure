package com.fortmed.azure.model;

import com.fortmed.azure.model.Enums.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** A cancellation request or a rebooking request, with its optional refund. */
@Entity
@Table(name = "change_requests")
public class ChangeRequest {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(optional = false) @JoinColumn(name = "reservation_id") public Reservation reservation;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public RequestType type;
    @Column(length = 1000) public String reason;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public RequestStatus status = RequestStatus.PENDING;
    public LocalDate newCheckIn;
    public LocalDate newCheckOut;
    public Long newRoomId;
    @Column(precision = 10, scale = 2) public BigDecimal priceDifference;
    @Column(precision = 10, scale = 2) public BigDecimal refundAmount;
    @Enumerated(EnumType.STRING) public RefundStatus refundStatus = RefundStatus.NONE;
    public String requestedBy;
    public LocalDateTime createdAt;
    public String decidedBy;
    public String decisionNote;
    public LocalDateTime decidedAt;
}
