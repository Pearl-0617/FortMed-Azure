package com.fortmed.azure.web;

import com.fortmed.azure.model.ActivityLog;
import com.fortmed.azure.model.Enums.InquiryStatus;
import com.fortmed.azure.model.Inquiry;
import com.fortmed.azure.service.ActivityLogService;
import com.fortmed.azure.service.InquiryService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/inquiries")
public class InquiryController {
    private final InquiryService service;
    private final ActivityLogService activity;
    public InquiryController(InquiryService service, ActivityLogService activity) { this.service = service; this.activity = activity; }

    record EditReq(String guest, String contact, String channel, com.fortmed.azure.model.Enums.Topic topic, String message, String reservationRef, int version) {}
    record StatusReq(InquiryStatus status, String note, int version) {}

    @GetMapping public List<Inquiry> list() { return service.list(); }
    @PostMapping public Inquiry create(@RequestBody InquiryService.Req r) { return service.create(r); }

    @PutMapping("/{id}")
    public Inquiry edit(@PathVariable Long id, @RequestBody EditReq r) {
        return service.update(id, new InquiryService.Req(r.guest(), r.contact(), r.channel(), r.topic(), r.message(), r.reservationRef()), r.version());
    }
    @PutMapping("/{id}/status") public Inquiry status(@PathVariable Long id, @RequestBody StatusReq r) { return service.changeStatus(id, r.status(), r.note(), r.version()); }
    @PutMapping("/{id}/personal") public Inquiry personal(@PathVariable Long id) { return service.flagPersonal(id); }
    @DeleteMapping("/{id}") public void delete(@PathVariable Long id) { service.delete(id); }

    /** FR-052: history of one inquiry. */
    @GetMapping("/{id}/history") public List<ActivityLog> history(@PathVariable Long id) { return activity.find("INQUIRY", id); }
}
