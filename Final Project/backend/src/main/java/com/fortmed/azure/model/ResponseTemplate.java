package com.fortmed.azure.model;

import com.fortmed.azure.model.Enums.Topic;
import jakarta.persistence.*;

@Entity
@Table(name = "response_templates")
public class ResponseTemplate {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(nullable = false) public String title;
    @Enumerated(EnumType.STRING) @Column(nullable = false) public Topic topic;
    @Column(nullable = false, length = 2000) public String body;
    public boolean approved = true;
}
