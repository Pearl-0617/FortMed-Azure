package com.fortmed.azure.service;

import static com.fortmed.azure.config.ApiException.bad;
import static com.fortmed.azure.config.ApiException.conflict;
import static com.fortmed.azure.config.ApiException.notFound;

import com.fortmed.azure.config.CurrentUser;
import com.fortmed.azure.model.*;
import com.fortmed.azure.model.Enums.*;
import com.fortmed.azure.repo.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-033 to FR-043: cancellations, rebookings and refunds. */
@Service
public class ChangeRequestService {
    private final RequestRepo repo;
    private final ReservationRepo reservationRepo;
    private final ReservationService reservations;
    private final RoomRepo rooms;
    private final AvailabilityRepo avail;
    private final ActivityLogService log;
    private final CurrentUser me;
    private final String policyText;
    private final int fullDays;
    private final int halfDays;

    public ChangeRequestService(RequestRepo repo, ReservationRepo reservationRepo, ReservationService reservations, RoomRepo rooms,
                                AvailabilityRepo avail, ActivityLogService log, CurrentUser me,
                                @Value("${fortmed.policy.text}") String policyText,
                                @Value("${fortmed.policy.full-refund-days}") int fullDays,
                                @Value("${fortmed.policy.half-refund-days}") int halfDays) {
        this.repo = repo; this.reservationRepo = reservationRepo; this.reservations = reservations; this.rooms = rooms;
        this.avail = avail; this.log = log; this.me = me; this.policyText = policyText; this.fullDays = fullDays; this.halfDays = halfDays;
    }

    public record Req(Long reservationId, RequestType type, String reason, LocalDate newCheckIn, LocalDate newCheckOut, Long newRoomId) {}

    public List<ChangeRequest> list() { return repo.findAllByOrderByCreatedAtDesc(); }

    /** FR-035: the policy shown before a request is decided. */
    public Map<String, Object> policy() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("text", policyText); m.put("fullRefundDays", fullDays); m.put("halfRefundDays", halfDays);
        return m;
    }

    /** Suggested refund from the policy, limited to verified payments. */
    private BigDecimal suggestedRefund(Reservation r) {
        reservations.fill(r);
        long days = ChronoUnit.DAYS.between(LocalDate.now(), r.checkIn);
        int pct = days >= fullDays ? 100 : days >= halfDays ? 50 : 0;
        return r.paid.multiply(BigDecimal.valueOf(pct)).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    @Transactional
    public ChangeRequest create(Req q) {
        Reservation r = reservationRepo.findById(q.reservationId()).orElseThrow(() -> notFound("Choose a reservation."));
        if (q.type() == null) throw bad("Choose cancellation or rebooking.");
        if (r.status == ReservationStatus.CANCELLED) throw bad("This reservation is already cancelled.");
        if (repo.findByReservationId(r.id).stream().anyMatch(x -> x.status == RequestStatus.PENDING))
            throw conflict("This reservation already has a pending request.");
        ChangeRequest c = new ChangeRequest();
        c.reservation = r; c.type = q.type(); c.reason = q.reason(); c.status = RequestStatus.PENDING;
        c.requestedBy = me.name(); c.createdAt = LocalDateTime.now();
        if (q.type() == RequestType.REBOOKING) {
            if (q.newCheckIn() == null || q.newCheckOut() == null || !q.newCheckOut().isAfter(q.newCheckIn()))
                throw bad("Enter valid new dates. Check-out must be after check-in.");
            if (q.newCheckIn().isBefore(LocalDate.now()))
                throw bad("The new check-in date cannot be in the past.");
            Room target = q.newRoomId() == null ? r.room : rooms.findById(q.newRoomId()).orElseThrow(() -> notFound("Room not found."));
            if (!target.inService) throw bad("Room " + target.roomNumber + " is out of service.");
            if (r.guests > target.roomType.capacity) throw bad("Room " + target.roomNumber + " fits only " + target.roomType.capacity + " guests.");
            ensureFree(target, q.newCheckIn(), q.newCheckOut(), r.id);   // FR-039
            c.newCheckIn = q.newCheckIn(); c.newCheckOut = q.newCheckOut(); c.newRoomId = target.id;
            c.priceDifference = ReservationService.totalFor(target, q.newCheckIn(), q.newCheckOut()).subtract(r.totalAmount);   // FR-040
        } else {
            c.refundAmount = suggestedRefund(r);
        }
        repo.save(c);
        log.log("REQUEST", c.id, "recorded", null, c.type, r.reference + ": " + q.reason());
        return c;
    }

    /** FR-036, FR-037, FR-041: the administrator approves or rejects. */
    @Transactional
    public ChangeRequest decide(Long id, boolean approve, String note, BigDecimal refund) {
        ChangeRequest c = repo.findById(id).orElseThrow(() -> notFound("Request not found."));
        if (c.status != RequestStatus.PENDING) throw bad("This request was already decided.");
        if (note == null || note.isBlank()) throw bad("Write a note for the decision.");
        Reservation r = c.reservation;
        c.decidedBy = me.name(); c.decisionNote = note.trim(); c.decidedAt = LocalDateTime.now();
        if (!approve) {
            c.status = RequestStatus.REJECTED;
            c.refundStatus = RefundStatus.NONE;
            repo.save(c);
            log.log("REQUEST", id, "rejected", RequestStatus.PENDING, RequestStatus.REJECTED, note);
            return c;
        }
        if (c.type == RequestType.CANCELLATION) {
            rooms.lockAll(Set.of(r.room.id));
            BigDecimal amount = refund != null ? refund : (c.refundAmount != null ? c.refundAmount : BigDecimal.ZERO);
            reservations.fill(r);
            if (amount.signum() < 0 || amount.compareTo(r.paid) > 0) throw bad("The refund can not be more than the verified payments.");
            r.status = ReservationStatus.CANCELLED;
            reservationRepo.save(r);
            avail.deleteAll(avail.findByReservationId(r.id));     // FR-037: the room is free again
            c.refundAmount = amount;
            c.refundStatus = amount.signum() > 0 ? RefundStatus.REQUESTED : RefundStatus.NONE;
            log.log("RESERVATION", r.id, "cancelled", ReservationStatus.CONFIRMED, ReservationStatus.CANCELLED, note);
        } else {
            Room target = rooms.findById(c.newRoomId).orElseThrow(() -> notFound("Room not found."));
            rooms.lockAll(new java.util.HashSet<>(java.util.List.of(target.id, r.room.id)));
            ensureFree(target, c.newCheckIn, c.newCheckOut, r.id);
            String before = r.room.roomNumber + " " + r.checkIn + " to " + r.checkOut;
            r.room = target; r.checkIn = c.newCheckIn; r.checkOut = c.newCheckOut;
            r.totalAmount = ReservationService.totalFor(target, c.newCheckIn, c.newCheckOut);
            reservationRepo.save(r);
            for (AvailabilityRecord a : avail.findByReservationId(r.id)) {
                a.room = target; a.startDate = c.newCheckIn; a.endDate = c.newCheckOut;
                avail.save(a);
            }
            log.log("RESERVATION", r.id, "rebooked", before, target.roomNumber + " " + c.newCheckIn + " to " + c.newCheckOut, note);
        }
        c.status = RequestStatus.APPROVED;
        repo.save(c);
        log.log("REQUEST", id, "approved", RequestStatus.PENDING, RequestStatus.APPROVED, note);
        return c;
    }

    /** FR-042: track the refund: REQUESTED, then APPROVED or REJECTED, then REFUNDED. */
    @Transactional
    public ChangeRequest refund(Long id, RefundStatus next) {
        ChangeRequest c = repo.findById(id).orElseThrow(() -> notFound("Request not found."));
        boolean ok = (c.refundStatus == RefundStatus.REQUESTED && (next == RefundStatus.APPROVED || next == RefundStatus.REJECTED))
                  || (c.refundStatus == RefundStatus.APPROVED && next == RefundStatus.REFUNDED);
        if (!ok) throw bad("That refund step is not allowed.");
        RefundStatus old = c.refundStatus;
        c.refundStatus = next;
        repo.save(c);
        log.log("REQUEST", id, "refund status", old, next, c.refundAmount == null ? null : c.refundAmount.toString());
        return c;
    }

    private void ensureFree(Room room, LocalDate in, LocalDate out, Long ignoreReservationId) {
        boolean taken = avail.overlapping(room.id, in, out).stream()
            .anyMatch(a -> a.reservationId == null || !a.reservationId.equals(ignoreReservationId));
        if (taken) throw conflict("Room " + room.roomNumber + " is not available for the new dates.");
    }
}
