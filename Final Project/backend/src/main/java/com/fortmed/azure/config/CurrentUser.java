package com.fortmed.azure.config;

import com.fortmed.azure.model.AppUser;
import com.fortmed.azure.model.Enums.Role;
import com.fortmed.azure.repo.UserRepo;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUser {
    private final UserRepo users;
    public CurrentUser(UserRepo users) { this.users = users; }

    public AppUser get() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null || !a.isAuthenticated() || "anonymousUser".equals(a.getPrincipal())) return null;
        return users.findByUsername(a.getName()).orElse(null);
    }

    public String name() {
        AppUser u = get();
        return u != null ? u.fullName : "Guest (Website)";
    }

    public boolean isAdmin() {
        AppUser u = get();
        return u != null && u.role == Role.ADMINISTRATOR;
    }
}
