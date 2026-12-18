package com.fortmed.azure.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "room_types")
public class RoomType {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(nullable = false, unique = true) public String name;
    public int capacity;
    @Column(nullable = false, precision = 10, scale = 2) public BigDecimal ratePerNight;
    public String description;
}
