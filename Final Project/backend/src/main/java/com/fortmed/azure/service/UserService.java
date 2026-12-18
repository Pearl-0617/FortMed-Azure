package com.fortmed.azure.service;

import static com.fortmed.azure.config.ApiException.bad;
import static com.fortmed.azure.config.ApiException.conflict;
import static com.fortmed.azure.config.ApiException.notFound;

import com.fortmed.azure.model.AppUser;
import com.fortmed.azure.model.Enums.Role;
import com.fortmed.azure.repo.UserRepo;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-001, FR-004, FR-054: staff accounts. */
@Service
public class UserService {
    private final UserRepo repo;
    private final PasswordEncoder encoder;
    private final ActivityLogService log;

    public UserService(UserRepo repo, PasswordEncoder encoder, ActivityLogService log) {
        this.repo = repo; this.encoder = encoder; this.log = log;
    }

    public List<AppUser> all() { return repo.findAll(Sort.by("fullName")); }

    @Transactional
    public AppUser create(String fullName, String username, String password, Role role) {
        if (blank(fullName) || blank(username)) throw bad("Enter the full name and username.");
        if (password == null || password.length() < 8) throw bad("The password needs at least 8 characters.");
        if (role == null) throw bad("Choose a role.");
        if (repo.findByUsername(username.trim()).isPresent()) throw bad("That username is already taken.");
        AppUser u = new AppUser();
        u.fullName = fullName.trim();
        u.username = username.trim();
        u.passwordHash = encoder.encode(password);
        u.role = role;
        repo.save(u);
        log.log("USER", u.id, "created", null, role, null);
        return u;
    }

    @Transactional
    public AppUser update(Long id, String fullName, Role role, String newPassword) {
        AppUser u = get(id);
        if (blank(fullName) || role == null) throw bad("Enter the full name and role.");
        if (u.role == Role.ADMINISTRATOR && role != Role.ADMINISTRATOR) ensureNotLastAdmin(u);
        Role old = u.role;
        u.fullName = fullName.trim();
        u.role = role;
        if (!blank(newPassword)) {
            if (newPassword.length() < 8) throw bad("The password needs at least 8 characters.");
            u.passwordHash = encoder.encode(newPassword);
        }
        repo.save(u);
        log.log("USER", id, "updated", old, role, blank(newPassword) ? null : "password changed");
        return u;
    }

    @Transactional
    public AppUser setActive(Long id, boolean active) {
        AppUser u = get(id);
        if (!active && u.active && u.role == Role.ADMINISTRATOR) ensureNotLastAdmin(u);
        boolean old = u.active;
        u.active = active;
        repo.save(u);
        log.log("USER", id, active ? "activated" : "deactivated", old, active, null);
        return u;
    }

    /** FR-054: the last active administrator can not be deactivated or demoted. */
    private void ensureNotLastAdmin(AppUser u) {
        if (u.active && repo.countByRoleAndActive(Role.ADMINISTRATOR, true) <= 1)
            throw conflict("At least one active administrator must remain.");
    }

    private AppUser get(Long id) { return repo.findById(id).orElseThrow(() -> notFound("Account not found.")); }
    private static boolean blank(String s) { return s == null || s.isBlank(); }
}
