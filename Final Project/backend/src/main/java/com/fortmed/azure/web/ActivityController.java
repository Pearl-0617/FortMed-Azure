package com.fortmed.azure.web;

import com.fortmed.azure.config.CurrentUser;
import com.fortmed.azure.model.ActivityLog;
import com.fortmed.azure.service.ActivityLogService;
import java.util.List;
import java.util.Set;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/activity")
public class ActivityController {
    private static final Set<String> STAFF_CAN_SEE = Set.of("INQUIRY", "PAYMENT", "REQUEST", "RESERVATION");
    private final ActivityLogService service;
    private final CurrentUser me;

    public ActivityController(ActivityLogService service, CurrentUser me) {
        this.service = service;
        this.me = me;
    }

    /**
     * FR-047, FR-053: the full log is for the Administrator. Staff can open the
     * history of one record they work on.
     */
    @GetMapping
    public List<ActivityLog> list(@RequestParam(required = false) String entityType,
            @RequestParam(required = false) Long entityId) {
        if (!me.isAdmin()) {
            if (entityId == null || entityType == null || !STAFF_CAN_SEE.contains(entityType))
                throw new org.springframework.security.access.AccessDeniedException(
                        "Only an administrator can open the activity log.");
        }
        return service.find(entityType, entityId);
    }
}
