package com.fortmed.azure.repo;

import com.fortmed.azure.model.AppUser;
import com.fortmed.azure.model.Enums.Role;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepo extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByUsername(String username);
    long countByRoleAndActive(Role role, boolean active);
}
