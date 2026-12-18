package com.fortmed.azure.config;

import com.fortmed.azure.model.AppUser;
import com.fortmed.azure.repo.UserRepo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** One-time, opt-in admin password reset. Disabled unless explicitly enabled. */
@Component
@ConditionalOnProperty(name = "fortmed.admin.reset.enabled", havingValue = "true")
public class AdminPasswordResetRunner implements CommandLineRunner {
    private final UserRepo users;
    private final PasswordEncoder encoder;
    private final String username;
    private final String newPassword;

    public AdminPasswordResetRunner(
            UserRepo users,
            PasswordEncoder encoder,
            @Value("${fortmed.admin.reset.username:admin}") String username,
            @Value("${ADMIN_RESET_PASSWORD:}") String newPassword) {
        this.users = users;
        this.encoder = encoder;
        this.username = username;
        this.newPassword = newPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (newPassword == null || newPassword.isBlank()) {
            throw new IllegalStateException("Set ADMIN_RESET_PASSWORD before enabling the admin reset.");
        }
        AppUser user = users.findByUsername(username)
                .orElseThrow(() -> new IllegalStateException("Account not found: " + username));
        if (!user.active) {
            throw new IllegalStateException("The selected account is inactive; activate it through authorized account management first.");
        }
        user.passwordHash = encoder.encode(newPassword);
        users.save(user);
        System.out.println("FortMed Azure: password reset completed for username '" + username + "'. Disable fortmed.admin.reset.enabled and restart now.");
    }
}
