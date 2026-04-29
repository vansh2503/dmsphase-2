package com.dms.demo.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Stores metadata for documents uploaded via the Customer Verification Center.
 * The actual files are stored on the local filesystem; only metadata lives in DB.
 *
 * NOTE: uploadedAt is set manually in the service (not via @CreatedDate) to avoid
 * any dependency on JPA auditing being active for this entity.
 */
@Data
@Entity
@Table(name = "customer_verification_documents", indexes = {
    @Index(name = "idx_cvd_submission", columnList = "submission_id"),
    @Index(name = "idx_cvd_category",   columnList = "document_category"),
    @Index(name = "idx_cvd_uploaded_at",columnList = "uploaded_at")
})
public class CustomerVerificationDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Groups all documents from one form submission together. */
    @Column(name = "submission_id", nullable = false, length = 36)
    private String submissionId;

    // ── Customer details (from the form) ─────────────────────────────────────
    @Column(name = "customer_name", nullable = false, length = 100)
    private String customerName;

    @Column(name = "customer_phone", length = 20)
    private String customerPhone;

    @Column(name = "customer_email", length = 100)
    private String customerEmail;

    @Column(name = "customer_ref_id", length = 50)
    private String customerRefId;

    // ── File metadata ─────────────────────────────────────────────────────────
    @Column(name = "original_file_name", nullable = false, length = 255)
    private String originalFileName;

    @Column(name = "stored_file_name", nullable = false, length = 255)
    private String storedFileName;

    @Column(name = "file_type", nullable = false, length = 50)
    private String fileType;

    /** File size in bytes AFTER compression (if applicable). */
    @Column(name = "file_size", nullable = false)
    private Long fileSize;

    /** Original file size in bytes BEFORE compression. */
    @Column(name = "original_file_size")
    private Long originalFileSize;

    @Column(name = "upload_path", nullable = false, length = 500)
    private String uploadPath;

    /**
     * Category of the document: AADHAAR | PROFILE_PHOTO | LICENSE_PAN_VEHICLE
     */
    @Column(name = "document_category", nullable = false, length = 50)
    private String documentCategory;

    /** True if the image was compressed during upload. */
    @Column(name = "compressed", nullable = false)
    private Boolean compressed = false;

    @Column(name = "uploaded_by", length = 100)
    private String uploadedBy;

    /** Set explicitly in the service — no JPA auditing dependency. */
    @Column(name = "uploaded_at", nullable = false)
    private LocalDateTime uploadedAt;

    @PrePersist
    protected void prePersist() {
        if (uploadedAt == null) {
            uploadedAt = LocalDateTime.now();
        }
        if (compressed == null) {
            compressed = false;
        }
    }
}
