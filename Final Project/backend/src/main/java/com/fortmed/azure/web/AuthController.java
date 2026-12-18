package com.fortmed.azure.web;

import com.fortmed.azure.config.CurrentUser;
import com.fortmed.azure.model.AppUser;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final CurrentUser me;
    public AuthController(CurrentUser me) { this.me = me; }

    /** FR-002: the login screen calls this with the typed username and password. */
    @GetMapping("/me")
    public Map<String, Object> me() {
        AppUser u = me.get();
        return Map.of("id", u.id, "fullName", u.fullName, "username", u.username, "role", u.role);
    }
}
