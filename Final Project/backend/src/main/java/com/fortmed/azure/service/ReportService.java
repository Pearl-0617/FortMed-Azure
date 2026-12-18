package com.fortmed.azure.service;

import com.fortmed.azure.model.*;
import com.fortmed.azure.model.Enums.*;
import com.fortmed.azure.repo.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/** FR-044 to FR-048: dashboard numbers and reports. */
@Service
public class ReportService {
    private final ReservationRepo reservations;
    private final ReservationService reservationService;
    private final PaymentRepo payments;
    private final RequestRepo requests;
    private final InquiryRepo inquiries;
    private final RoomRepo rooms;
    private final AvailabilityRepo avail;

    public ReportService(ReservationRepo reservations, ReservationService reservationService, PaymentRepo payments, RequestRepo requests,
                         InquiryRepo inquiries, RoomRepo rooms, AvailabilityRepo avail) {
        this.reservations = reservations; this.reservationService = reservationService; this.payments = payments;
        this.requests = requests; this.inquiries = inquiries; this.rooms = rooms; this.avail = avail;
    }

    /** Numbers for the overview screen. No money amounts, so both roles can see it. */
    public Map<String, Object> overview() {
        LocalDate today = LocalDate.now();
        long totalRooms = rooms.findAll().stream().filter(r -> r.inService).count();
        long occupied = avail.overlappingAll(today, today.plusDays(1)).stream().filter(a -> a.reason == Reason.BOOKED).count();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("arrivalsToday", reservations.findByCheckInAndStatus(today, ReservationStatus.CONFIRMED).size());
        m.put("departuresToday", reservations.findByCheckOutAndStatus(today, ReservationStatus.CONFIRMED).size());
        m.put("pendingReservations", reservations.countByStatus(ReservationStatus.PENDING));
        m.put("paymentsToVerify", payments.findAll().stream().filter(p -> p.status == PayStatus.PENDING_VERIFICATION).count());
        m.put("openInquiries", inquiries.findAll().stream().filter(i -> i.status != InquiryStatus.RESOLVED).count());
        m.put("pendingRequests", requests.findAll().stream().filter(r -> r.status == RequestStatus.PENDING).count());
        m.put("roomsInService", totalRooms);
        m.put("roomsOccupiedToday", occupied);
        m.put("upcoming", reservations.findByCheckInBetweenOrderByCheckIn(today, today.plusDays(7)).stream()
                .filter(r -> r.status != ReservationStatus.CANCELLED).limit(8).toList());
        return m;
    }

    /** FR-044, FR-045, FR-046: summary for a period. Administrator only. */
    public Map<String, Object> summary(LocalDate from, LocalDate to) {
        List<Reservation> list = reservations.findByCheckInBetweenOrderByCheckIn(from, to);
        list.forEach(reservationService::fill);
        List<Reservation> live = list.stream().filter(r -> r.status != ReservationStatus.CANCELLED).toList();
        BigDecimal booked = live.stream().map(r -> r.totalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal collected = live.stream().map(r -> r.paid).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal outstanding = live.stream().map(r -> r.balance).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<ChangeRequest> reqs = requests.findAll().stream()
                .filter(c -> c.createdAt != null && !c.createdAt.toLocalDate().isBefore(from) && !c.createdAt.toLocalDate().isAfter(to)).toList();
        BigDecimal refunds = reqs.stream().filter(c -> c.refundStatus == RefundStatus.REFUNDED && c.refundAmount != null)
                .map(c -> c.refundAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("from", from); m.put("to", to);
        m.put("reservationsByStatus", list.stream().collect(Collectors.groupingBy(r -> r.status.name(), TreeMap::new, Collectors.counting())));
        m.put("bookedValue", booked);
        m.put("collected", collected);
        m.put("outstanding", outstanding);
        m.put("pendingPayments", payments.findAll().stream().filter(p -> p.status == PayStatus.PENDING_VERIFICATION).count());
        m.put("cancellations", reqs.stream().filter(c -> c.type == RequestType.CANCELLATION).count());
        m.put("rebookings", reqs.stream().filter(c -> c.type == RequestType.REBOOKING).count());
        m.put("refundsPaid", refunds);
        m.put("inquiriesByStatus", inquiries.findAll().stream()
                .filter(i -> i.receivedAt != null && !i.receivedAt.toLocalDate().isBefore(from) && !i.receivedAt.toLocalDate().isAfter(to))
                .collect(Collectors.groupingBy(i -> i.status.name(), TreeMap::new, Collectors.counting())));
        m.put("reservations", list);
        return m;
    }
}
