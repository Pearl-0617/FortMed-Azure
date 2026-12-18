package com.fortmed.azure.web;

import com.fortmed.azure.model.ChangeRequest;
import com.fortmed.azure.model.Enums.RefundStatus;
import com.fortmed.azure.service.ChangeRequestService;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/requests")
public class RequestController {
    private final ChangeRequestService service;
    public RequestController(ChangeRequestService service) { this.service = service; }

    record DecisionReq(boolean approve, String note, BigDecimal refundAmount) {}
    record RefundReq(RefundStatus status) {}

    @GetMapping public List<ChangeRequest> list() { return service.list(); }
    @GetMapping("/policy") public Map<String, Object> policy() { return service.policy(); }
    @PostMapping public ChangeRequest create(@RequestBody ChangeRequestService.Req r) { return service.create(r); }

    @PutMapping("/{id}/decision") @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ChangeRequest decide(@PathVariable Long id, @RequestBody DecisionReq r) { return service.decide(id, r.approve(), r.note(), r.refundAmount()); }

    @PutMapping("/{id}/refund") @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ChangeRequest refund(@PathVariable Long id, @RequestBody RefundReq r) { return service.refund(id, r.status()); }
}
