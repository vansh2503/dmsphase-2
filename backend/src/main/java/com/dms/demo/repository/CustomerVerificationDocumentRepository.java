package com.dms.demo.repository;

import com.dms.demo.entity.CustomerVerificationDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CustomerVerificationDocumentRepository
        extends JpaRepository<CustomerVerificationDocument, Long> {

    List<CustomerVerificationDocument> findBySubmissionIdOrderByUploadedAtAsc(String submissionId);
    List<CustomerVerificationDocument> findAllByOrderByUploadedAtDesc();
}
