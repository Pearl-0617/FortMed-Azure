package com.fortmed.azure.service;

import static com.fortmed.azure.config.ApiException.bad;
import static com.fortmed.azure.config.ApiException.conflict;
import static com.fortmed.azure.config.ApiException.notFound;

import com.fortmed.azure.config.CurrentUser;
import com.fortmed.azure.model.Enums.InquiryStatus;
import com.fortmed.azure.model.Enums.Topic;
import com.fortmed.azure.model.Inquiry;
import com.fortmed.azure.repo.InquiryRepo;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-015 to FR-018, FR-022, FR-051, FR-052, FR-055: guest inquiries. */
@Service
public class InquiryService {
    private static final Map<InquiryStatus, List<InquiryStatus>> MOVES = Map.of(
        InquiryStatus.NEW, List.of(InquiryStatus.IN_PROGRESS),
        InquiryStatus.IN_PROGRESS, List.of(InquiryStatus.RESOLVED),
        InquiryStatus.RESOLVED, List.of(InquiryStatus.IN_PROGRESS));

    private final InquiryRepo repo;
    private final ActivityLogService log;
    private final CurrentUser me;

    public InquiryService(InquiryRepo repo, ActivityLogService log, CurrentUser me) { this.repo = repo; this.log = log; this.me = me; }

    public record Req(String guest, String contact, String channel, Topic topic, String message, String reservationRef) {}

    public List<Inquiry> list() { return repo.findAllByOrderByReceivedAtDesc(); }

    @Transactional
    public Inquiry create(Req q) {
        check(q);
        Inquiry i = new Inquiry();
        apply(i, q);
        i.receivedAt = LocalDateTime.now().withSecond(0).withNano(0);
        i.status = InquiryStatus.NEW;
        i.handledBy = me.name();
        repo.save(i);
        log.log("INQUIRY", i.id, "created", null, null, null);
        return i;
    }

    /** FR-055: refuses the save when another user changed the inquiry first. */
    @Transactional
    public Inquiry update(Long id, Req q, int version) {
        check(q);
        Inquiry i = get(id);
        stale(i, version);
        apply(i, q);
        i.handledBy = me.name();
        repo.saveAndFlush(i);
        log.log("INQUIRY", id, "edited", null, null, null);
        return i;
    }

    /** FR-051: only New to In progress, In progress to Resolved, and Resolved back to In progress. A note is needed to resolve or reopen. */
    @Transactional
    public Inquiry changeStatus(Long id, InquiryStatus to, String note, int version) {
        Inquiry i = get(id);
        stale(i, version);
        if (to == null || !MOVES.get(i.status).contains(to)) throw bad("That move is not allowed.");
        boolean needsNote = to == InquiryStatus.RESOLVED || i.status == InquiryStatus.RESOLVED;
        if (needsNote && (note == null || note.isBlank())) throw bad("Write a short note first.");
        InquiryStatus old = i.status;
        i.status = to;
        if (note != null && !note.isBlank()) i.note = note.trim();
        i.handledBy = me.name();
        repo.saveAndFlush(i);
        log.log("INQUIRY", id, "status changed", old, to, note);   // FR-052
        return i;
    }

    @Transactional
    public Inquiry flagPersonal(Long id) {
        Inquiry i = get(id);
        i.needsPersonal = true;
        repo.saveAndFlush(i);
        log.log("INQUIRY", id, "marked for personal reply", null, null, null);
        return i;
    }

    @Transactional
    public void delete(Long id) {
        Inquiry i = get(id);
        if (i.status != InquiryStatus.RESOLVED) throw bad("Only a resolved inquiry can be deleted.");
        repo.delete(i);
        log.log("INQUIRY", id, "deleted", null, null, i.guest);
    }

    private Inquiry get(Long id) { return repo.findById(id).orElseThrow(() -> notFound("This inquiry no longer exists.")); }

    private void stale(Inquiry i, int version) {
        if (i.version != version) throw conflict("Someone else changed this at the same time. Reload and try again.");
    }

    private void check(Req q) {
        if (q.guest() == null || q.guest().isBlank() || q.message() == null || q.message().isBlank() || q.topic() == null)
            throw bad("Enter the guest name, topic, and message.");
    }

    private void apply(Inquiry i, Req q) {
        i.guest = q.guest().trim(); i.contact = q.contact(); i.channel = q.channel();
        i.topic = q.topic(); i.message = q.message().trim(); i.reservationRef = q.reservationRef();
    }
}
