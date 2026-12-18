package com.fortmed.azure.repo;

import com.fortmed.azure.model.Inquiry;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InquiryRepo extends JpaRepository<Inquiry, Long> {
    List<Inquiry> findAllByOrderByReceivedAtDesc();
}
