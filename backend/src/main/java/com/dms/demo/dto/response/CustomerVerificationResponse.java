package com.dms.demo.dto.response;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Response returned after a successful Customer Verification Center submission.
 */
@Data
public class CustomerVerificationResponse {

    private String submissionId;
    private String customerName;
    private String customerPhone;
    private String customerEmail;
    private String customerRefId;
    private int totalDocuments;
    private List<DocumentMeta> documents;
    private LocalDateTime submittedAt;
    private String message;

    @Data
    public static class DocumentMeta {
        private Long id;
        private String originalFileName;
        private String documentCategory;
        private String fileType;
        private Long fileSizeBytes;
        private Long originalFileSizeBytes;
        private Boolean compressed;
        private String compressionSummary;
        private LocalDateTime uploadedAt;
    }
}
