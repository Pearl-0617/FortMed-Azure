package com.fortmed.azure.service;

import static com.fortmed.azure.config.ApiException.bad;
import static com.fortmed.azure.config.ApiException.notFound;

import com.fortmed.azure.config.CurrentUser;
import com.fortmed.azure.model.Enums.PayMethod;
import com.fortmed.azure.model.Enums.PayStatus;
import com.fortmed.azure.model.Enums.ReservationStatus;
import com.fortmed.azure.model.Payment;
import com.fortmed.azure.model.Reservation;
import com.fortmed.azure.repo.PaymentRepo;
import com.fortmed.azure.repo.ReservationRepo;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-023 to FR-032: payment tracking and verification. */
@Service
public class PaymentService {
    private final PaymentRepo repo;
    private final ReservationRepo reservations;
    private final ReservationService reservationService;
    private final ActivityLogService log;
    private final CurrentUser me;

    public PaymentService(PaymentRepo repo, ReservationRepo reservations, ReservationService reservationService, ActivityLogService log, CurrentUser me) {
        this.repo = repo; this.reservations = reservations; this.reservationService = reservationService; this.log = log; this.me = me;
    }

    public List<Payment> list(String status) {
        return repo.findAllByOrderByCreatedAtDesc().stream()
            .filter(p -> status == null || status.isBlank() || p.status.name().equals(status)).toList();
    }

    /** FR-029: reservations that still owe money. */
    public List<Reservation> balances() {
        return reservations.findAllByOrderByCheckInDesc().stream()
            .filter(r -> r.status != ReservationStatus.CANCELLED).peek(reservationService::fill)
            .filter(r -> r.balance.signum() > 0).toList();
    }

    @Transactional
    public Payment record(Long reservationId, BigDecimal amount, PayMethod method, String ref, LocalDate paidOn) {
        Reservation r = reservations.findById(reservationId).orElseThrow(() -> notFound("Choose a reservation."));
        if (r.status == ReservationStatus.CANCELLED) throw bad("This reservation is cancelled.");
        if (amount == null || amount.signum() <= 0) throw bad("Enter an amount above zero.");
        if (method == null) throw bad("Choose how the guest paid.");
        Payment p = new Payment();
        p.reservation = r; p.amount = amount; p.method = method; p.transactionRef = ref; p.paidOn = paidOn;
        p.status = PayStatus.PENDING_VERIFICATION;
        p.recordedBy = me.name(); p.createdAt = LocalDateTime.now();
        repo.save(p);
        log.log("PAYMENT", p.id, "recorded", null, PayStatus.PENDING_VERIFICATION, r.reference + " " + method);
        return p;
    }

    /** FR-027, FR-028, FR-031, FR-032: verify against the GCash, Maya or bank record. A screenshot alone is not enough. */
    @Transactional
    public Payment review(Long id, PayStatus decision, String note) {
        Payment p = repo.findById(id).orElseThrow(() -> notFound("Payment not found."));
        if (decision == null) throw bad("Choose a decision.");
        if (note == null || note.isBlank()) throw bad("Write a verification note.");
        PayStatus old = p.status;
        if (decision == PayStatus.REFUNDED) {
            if (!me.isAdmin()) throw new org.springframework.security.access.AccessDeniedException("Only an administrator can mark a refund.");
            if (old != PayStatus.VERIFIED) throw bad("Only a verified payment can be refunded.");
        } else {
            if (old != PayStatus.PENDING_VERIFICATION) throw bad("This payment was already reviewed.");
            if (decision == PayStatus.VERIFIED) {
                if (p.transactionRef == null || p.transactionRef.isBlank())
                    throw bad("Add the transaction reference first. A screenshot alone is not proof of payment.");
                reservationService.fill(p.reservation);
                if (p.reservation.paid.add(p.amount).compareTo(p.reservation.totalAmount) > 0)
                    throw bad("Verified payments would be more than the reservation total.");
            }
        }
        p.status = decision; p.reviewedBy = me.name(); p.reviewNote = note.trim();
        repo.save(p);
        log.log("PAYMENT", id, "status changed", old, decision, note);
        return p;
    }
}
