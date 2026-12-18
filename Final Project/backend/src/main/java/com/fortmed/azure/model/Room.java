package com.fortmed.azure.model;

import jakarta.persistence.*;

@Entity
@Table(name = "rooms")
public class Room {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(nullable = false, unique = true) public String roomNumber;
    @ManyToOne(optional = false) @JoinColumn(name = "room_type_id") public RoomType roomType;
    public boolean inService = true;
}
