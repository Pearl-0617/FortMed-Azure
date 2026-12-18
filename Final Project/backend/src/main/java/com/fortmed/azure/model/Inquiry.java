package com.fortmed.azure.model;

import com.fortmed.azure.model.Enums.*;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "inquiries")
public class Inquiry {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    public LocalDateTime receivedAt;
    @Column(nullable = false) public String guest;
    public String contact;
    public String channel;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public Topic topic;
    @Column(nullable = false, length = 2000) public String message;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public InquiryStatus status = InquiryStatus.NEW;
    public String note;
    public boolean needsPersonal;
    public String reservationRef;
    public String handledBy;
    @Version public int version;   // FR-055: refuses a save when someone else changed it first
}
