package com.fortmed.azure.service;

import com.fortmed.azure.config.CurrentUser;
import com.fortmed.azure.model.ActivityLog;
import com.fortmed.azure.repo.ActivityRepo;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;

/** Writes the activity log. It joins the caller's transaction, so a change and its log entry are saved together. */
@Service
public class ActivityLogService {
    private final ActivityRepo repo;
    private final CurrentUser me;

    public ActivityLogService(ActivityRepo repo, CurrentUser me) { this.repo = repo; this.me = me; }

    public void log(String type, Long id, String action, Object oldValue, Object newValue, String note) {
        ActivityLog l = new ActivityLog();
        l.entityType = type;
        l.entityId = id;
        l.action = action;
        l.oldValue = oldValue == null ? null : oldValue.toString();
        l.newValue = newValue == null ? null : newValue.toString();
        l.note = note;
        l.changedBy = me.name();
        l.changedAt = LocalDateTime.now();
        repo.save(l);
    }

    public List<ActivityLog> find(String type, Long id) {
        if (type != null && !type.isBlank() && id != null) return repo.findByEntityTypeAndEntityIdOrderByChangedAtDesc(type, id);
        if (type != null && !type.isBlank()) return repo.findTop200ByEntityTypeOrderByChangedAtDesc(type);
        return repo.findTop200ByOrderByChangedAtDesc();
    }
}
