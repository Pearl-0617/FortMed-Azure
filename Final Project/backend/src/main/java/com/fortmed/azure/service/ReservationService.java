package com.fortmed.azure.service;

import static com.fortmed.azure.config.ApiException.bad;
import static com.fortmed.azure.config.ApiException.conflict;
import static com.fortmed.azure.config.ApiException.notFound;

import com.fortmed.azure.config.CurrentUser;
import com.fortmed.azure.model.AvailabilityRecord;
import com.fortmed.azure.model.Enums.PayStatus;
import com.fortmed.azure.model.Enums.Reason;
import com.fortmed.azure.model.Enums.ReservationStatus;
import com.fortmed.azure.model.Reservation;
import com.fortmed.azure.model.Room;
import com.fortmed.azure.repo.AvailabilityRepo;
import com.fortmed.azure.repo.PaymentRepo;
import com.fortmed.azure.repo.ReservationRepo;
import com.fortmed.azure.repo.RoomRepo;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-005 to FR-010: reservations. */
@Service
public class ReservationService {
    private final ReservationRepo repo;
    private final RoomRepo rooms;
    private final AvailabilityRepo avail;
    private final PaymentRepo payments;
    private final ActivityLogService log;
    private final CurrentUser me;

    public ReservationService(ReservationRepo repo, RoomRepo rooms, AvailabilityRepo avail, PaymentRepo payments, ActivityLogService log, CurrentUser me) {
        this.repo = repo; this.rooms = rooms; this.avail = avail; this.payments = payments; this.log = log; this.me = me;
    }

    public record Req(String guestName, String contact, Long roomId, LocalDate checkIn, LocalDate checkOut, int guests, String source) {}

    /** FR-007: search by guest name, reference, room, date or status. */
    public List<Reservation> list(String status, String q, LocalDate on) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        return repo.findAllByOrderByCheckInDesc().stream()
            .filter(r -> status == null || status.isBlank() || r.status.name().equals(status))
            .filter(r -> needle.isEmpty() || r.guestName.toLowerCase().contains(needle)
                || (r.reference != null && r.reference.toLowerCase().contains(needle)) || r.room.roomNumber.toLowerCase().contains(needle))
            .filter(r -> on == null || (!on.isBefore(r.checkIn) && on.isBefore(r.checkOut)))
            .peek(this::fill).toList();
    }

    public Reservation get(Long id) {
        Reservation r = repo.findById(id).orElseThrow(() -> notFound("Reservation not found."));
        fill(r);
        return r;
    }

    /** Paid = verified payments only. A screenshot is never counted (FR-032). */
    public void fill(Reservation r) {
        BigDecimal paid = payments.findByReservationId(r.id).stream()
            .filter(p -> p.status == PayStatus.VERIFIED).map(p -> p.amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        r.paid = paid;
        r.balance = r.totalAmount.subtract(paid).max(BigDecimal.ZERO);
    }

    public static BigDecimal totalFor(Room room, LocalDate in, LocalDate out) {
        return room.roomType.ratePerNight.multiply(BigDecimal.valueOf(ChronoUnit.DAYS.between(in, out)));
    }

    @Transactional
    public Reservation create(Req q) {
        if (q == null) throw bad("Reservation details are required.");
        if (q.guestName() == null || q.guestName().isBlank()) throw bad("Enter the guest name.");
        if (q.checkIn() == null || q.checkOut() == null) throw bad("Choose both check-in and check-out dates.");
        if (!q.checkOut().isAfter(q.checkIn())) throw bad("Check-out must be after check-in.");
        if (q.checkIn().isBefore(LocalDate.now())) throw bad("Check-in cannot be in the past.");
        if (q.roomId() == null) throw bad("Choose a room.");
        if (q.guests() < 1) throw bad("At least one guest is required.");
        Room room = rooms.findById(q.roomId()).orElseThrow(() -> notFound("Choose a valid room."));
        if (!room.inService) throw bad("Room " + room.roomNumber + " is out of service.");
        if (q.guests() < 1 || q.guests() > room.roomType.capacity) throw bad("This room fits 1 to " + room.roomType.capacity + " guests.");
        if (!avail.overlapping(room.id, q.checkIn(), q.checkOut()).isEmpty())   // FR-009
            throw conflict("Room " + room.roomNumber + " is already booked or blocked for those dates.");
        Reservation r = new Reservation();
        r.guestName = q.guestName().trim(); r.contact = q.contact(); r.room = room;
        r.checkIn = q.checkIn(); r.checkOut = q.checkOut(); r.guests = q.guests(); r.source = q.source();
        r.totalAmount = totalFor(room, q.checkIn(), q.checkOut());
        r.createdAt = LocalDateTime.now(); r.createdBy = me.name();
        repo.save(r);
        r.reference = "FMA-" + (1000 + r.id);
        repo.save(r);
        log.log("RESERVATION", r.id, "created", null, r.status, r.reference);
        fill(r);
        return r;
    }

    @Transactional
    public Reservation update(Long id, String guestName, String contact, int guests, String source) {
        Reservation r = repo.findById(id).orElseThrow(() -> notFound("Reservation not found."));
        if (r.status == ReservationStatus.CANCELLED) throw bad("A cancelled reservation can not be edited.");
        if (guestName == null || guestName.isBlank()) throw bad("Enter the guest name.");
        if (guests < 1 || guests > r.room.roomType.capacity) throw bad("This room fits 1 to " + r.room.roomType.capacity + " guests.");
        r.guestName = guestName.trim(); r.contact = contact; r.guests = guests; r.source = source;
        repo.save(r);
        log.log("RESERVATION", id, "edited", null, null, r.reference);
        fill(r);
        return r;
    }

    /** FR-009, FR-049: lock the room, check again, then hold the room for these dates. */
    @Transactional
    public Reservation confirm(Long id) {
        Reservation r = repo.findById(id).orElseThrow(() -> notFound("Reservation not found."));
        if (r.status != ReservationStatus.PENDING) throw bad("Only a pending reservation can be confirmed.");
        rooms.lockAll(Set.of(r.room.id));
        if (!avail.overlapping(r.room.id, r.checkIn, r.checkOut).isEmpty())
            throw conflict("Room " + r.room.roomNumber + " was taken for those dates. It can not be confirmed.");
        AvailabilityRecord a = new AvailabilityRecord();
        a.room = r.room; a.startDate = r.checkIn; a.endDate = r.checkOut; a.reason = Reason.BOOKED;
        a.reservationId = r.id; a.note = r.reference; a.createdBy = me.name();
        avail.save(a);
        r.status = ReservationStatus.CONFIRMED;
        repo.save(r);
        log.log("RESERVATION", id, "status changed", ReservationStatus.PENDING, ReservationStatus.CONFIRMED, r.reference);
        fill(r);
        return r;
    }
}
