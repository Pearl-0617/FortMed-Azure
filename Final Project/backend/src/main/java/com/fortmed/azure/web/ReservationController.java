package com.fortmed.azure.web;

import com.fortmed.azure.model.Reservation;
import com.fortmed.azure.service.ReservationService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {
    private final ReservationService service;
    public ReservationController(ReservationService service) { this.service = service; }

    record EditReq(String guestName, String contact, int guests, String source) {}

    @GetMapping
    public List<Reservation> list(@RequestParam(required = false) String status, @RequestParam(required = false) String q,
                                  @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate on) {
        return service.list(status, q, on);
    }
    @GetMapping("/{id}") public Reservation one(@PathVariable Long id) { return service.get(id); }
    @PostMapping public Reservation create(@RequestBody ReservationService.Req r) { return service.create(r); }
    @PutMapping("/{id}") public Reservation edit(@PathVariable Long id, @RequestBody EditReq r) { return service.update(id, r.guestName(), r.contact(), r.guests(), r.source()); }
    @PostMapping("/{id}/confirm") public Reservation confirm(@PathVariable Long id) { return service.confirm(id); }
}
