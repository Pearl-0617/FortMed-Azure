package com.fortmed.azure.web;

import com.fortmed.azure.model.AppUser;
import com.fortmed.azure.model.Enums.Role;
import com.fortmed.azure.service.UserService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMINISTRATOR')")
public class UserController {
    private final UserService service;
    public UserController(UserService service) { this.service = service; }

    record CreateReq(String fullName, String username, String password, Role role) {}
    record UpdateReq(String fullName, Role role, String password) {}
    record ActiveReq(boolean active) {}

    @GetMapping public List<AppUser> all() { return service.all(); }
    @PostMapping public AppUser create(@RequestBody CreateReq r) { return service.create(r.fullName(), r.username(), r.password(), r.role()); }
    @PutMapping("/{id}") public AppUser update(@PathVariable Long id, @RequestBody UpdateReq r) { return service.update(id, r.fullName(), r.role(), r.password()); }
    @PutMapping("/{id}/active") public AppUser active(@PathVariable Long id, @RequestBody ActiveReq r) { return service.setActive(id, r.active()); }
}
