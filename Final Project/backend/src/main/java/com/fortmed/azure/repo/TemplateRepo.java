package com.fortmed.azure.repo;

import com.fortmed.azure.model.ResponseTemplate;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TemplateRepo extends JpaRepository<ResponseTemplate, Long> {}
