package com.fortmed.azure.web;

import com.fortmed.azure.model.Enums.PayMethod;
import com.fortmed.azure.model.Enums.PayStatus;
import com.fortmed.azure.model.Payment;
import com.fortmed.azure.model.Reservation;
import com.fortmed.azure.service.PaymentService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {
    private final PaymentService service;
    public PaymentController(PaymentService service) { this.service = service; }

    record RecordReq(Long reservationId, BigDecimal amount, PayMethod method, String transactionRef, LocalDate paidOn) {}
    record ReviewReq(PayStatus decision, String note) {}

    @GetMapping public List<Payment> list(@RequestParam(required = false) String status) { return service.list(status); }
    @GetMapping("/balances") public List<Reservation> balances() { return service.balances(); }
    @PostMapping public Payment record(@RequestBody RecordReq r) { return service.record(r.reservationId(), r.amount(), r.method(), r.transactionRef(), r.paidOn()); }
    @PutMapping("/{id}/review") public Payment review(@PathVariable Long id, @RequestBody ReviewReq r) { return service.review(id, r.decision(), r.note()); }
}
