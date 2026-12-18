package com.fortmed.azure.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fortmed.azure.model.Enums.Role;
import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(nullable = false) public String fullName;
    @Column(nullable = false, unique = true) public String username;
    @JsonIgnore @Column(nullable = false) public String passwordHash;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public Role role;
    public boolean active = true;
}
