package com.dms.demo.service;

import com.dms.demo.dto.response.CustomerVerificationResponse;
import com.dms.demo.entity.CustomerVerificationDocument;
import com.dms.demo.exception.BadRequestException;
import com.dms.demo.repository.CustomerVerificationDocumentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Customer Verification Center — core service.
 *
 * NOTE: processSubmission is intentionally NOT @Transactional because it mixes
 * file I/O (disk writes) with DB operations. File I/O cannot be rolled back,
 * so wrapping both in one transaction gives a false sense of atomicity.
 * Each document is saved to DB immediately after its file is written.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CustomerVerificationService {

    @Value("${customer.verification.upload-dir:uploads/customer-verification}")
    private String uploadDir;

    private static final long        MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024; // 5 MB
    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "application/pdf");

    private final CustomerVerificationDocumentRepository documentRepository;
    private final ImageCompressionService                compressionService;

    // =========================================================================
    // UPLOAD
    // =========================================================================

    public CustomerVerificationResponse processSubmission(
            String customerName,
            String customerPhone,
            String customerEmail,
            String customerRefId,
            Map<String, MultipartFile> files) {

        // Validate all files first — fail fast before any disk writes
        for (Map.Entry<String, MultipartFile> entry : files.entrySet()) {
            MultipartFile file = entry.getValue();
            if (file == null || file.isEmpty()) continue;
            validateFile(file, entry.getKey());
        }

        String submissionId = UUID.randomUUID().toString();
        String uploader     = resolveCurrentUser();
        Path   uploadPath   = resolveUploadDirectory(submissionId);

        List<CustomerVerificationDocument> savedDocs = new ArrayList<>();

        for (Map.Entry<String, MultipartFile> entry : files.entrySet()) {
            String        category = entry.getKey();
            MultipartFile file     = entry.getValue();
            if (file == null || file.isEmpty()) continue;

            CustomerVerificationDocument doc = processOneFile(
                    file, category, submissionId,
                    customerName, customerPhone, customerEmail, customerRefId,
                    uploadPath, uploader);

            // Save each document to DB immediately after writing to disk
            savedDocs.add(documentRepository.save(doc));
        }

        log.info("Verification submission [{}] — {} doc(s) saved for '{}'",
                submissionId, savedDocs.size(), customerName);

        return buildResponse(submissionId, customerName, customerPhone,
                customerEmail, customerRefId, savedDocs);
    }

    // =========================================================================
    // DOWNLOAD
    // =========================================================================

    public Resource downloadDocument(Long documentId) {
        CustomerVerificationDocument doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new BadRequestException("Document not found: " + documentId));

        Path filePath = Paths.get(doc.getUploadPath());
        if (!Files.exists(filePath)) {
            throw new BadRequestException("File not found on disk: " + doc.getStoredFileName());
        }

        try {
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.isReadable()) {
                throw new BadRequestException("File is not readable: " + doc.getStoredFileName());
            }
            return resource;
        } catch (MalformedURLException e) {
            throw new BadRequestException("Could not resolve file path: " + e.getMessage());
        }
    }

    public CustomerVerificationDocument getDocumentMetadata(Long documentId) {
        return documentRepository.findById(documentId)
                .orElseThrow(() -> new BadRequestException("Document not found: " + documentId));
    }

    public List<CustomerVerificationDocument> getAllDocuments() {
        return documentRepository.findAllByOrderByUploadedAtDesc();
    }

    public List<CustomerVerificationDocument> getSubmissionDocuments(String submissionId) {
        return documentRepository.findBySubmissionIdOrderByUploadedAtAsc(submissionId);
    }

    // =========================================================================
    // Private helpers
    // =========================================================================

    private void validateFile(MultipartFile file, String category) {
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType.toLowerCase())) {
            throw new BadRequestException(
                    "Invalid file type for '" + category + "': " + contentType +
                    ". Allowed: JPG, JPEG, PNG, PDF.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new BadRequestException(
                    "File '" + file.getOriginalFilename() + "' exceeds the 5 MB limit. " +
                    "Actual size: " + String.format("%.1f", file.getSize() / 1024.0 / 1024.0) + " MB.");
        }
    }

    private CustomerVerificationDocument processOneFile(
            MultipartFile file,
            String category,
            String submissionId,
            String customerName,
            String customerPhone,
            String customerEmail,
            String customerRefId,
            Path uploadPath,
            String uploader) {

        String originalName = Optional.ofNullable(file.getOriginalFilename()).orElse("file");
        String extension    = getExtension(originalName);
        String contentType  = Optional.ofNullable(file.getContentType()).orElse("application/octet-stream");
        long   originalSize = file.getSize();

        // Sanitise category for use in filename
        String safeCategory = category.replaceAll("[^A-Za-z0-9_-]", "_");
        String storedName   = submissionId + "_" + safeCategory + "_" + System.currentTimeMillis() + "." + extension;
        Path   targetPath   = uploadPath.resolve(storedName);

        try {
            byte[] fileBytes   = file.getBytes();
            byte[] toStore     = fileBytes;
            boolean compressed = false;

            // ── Image compression ─────────────────────────────────────────────
            if (isImage(contentType)) {
                byte[] compressedBytes = compressionService.compress(fileBytes, contentType);
                if (compressedBytes.length < fileBytes.length) {
                    toStore    = compressedBytes;
                    compressed = true;
                    // Compressed images are stored as JPEG
                    storedName = storedName.replaceAll("\\.[^.]+$", ".jpg");
                    targetPath = uploadPath.resolve(storedName);
                    log.info("Compressed '{}': {}KB → {}KB",
                            originalName, originalSize / 1024, toStore.length / 1024);
                }
            }

            Files.write(targetPath, toStore);

            // ── Build metadata entity ─────────────────────────────────────────
            CustomerVerificationDocument doc = new CustomerVerificationDocument();
            doc.setSubmissionId(submissionId);
            doc.setCustomerName(customerName);
            doc.setCustomerPhone(customerPhone);
            doc.setCustomerEmail(customerEmail);
            doc.setCustomerRefId(customerRefId);
            doc.setOriginalFileName(originalName);
            doc.setStoredFileName(storedName);
            doc.setFileType(contentType);
            doc.setFileSize((long) toStore.length);
            doc.setOriginalFileSize(originalSize);
            doc.setUploadPath(targetPath.toAbsolutePath().toString());
            doc.setDocumentCategory(category);
            doc.setCompressed(compressed);
            doc.setUploadedBy(uploader);
            doc.setUploadedAt(LocalDateTime.now()); // set explicitly — no auditing dependency

            return doc;

        } catch (IOException e) {
            throw new BadRequestException("Failed to save file '" + originalName + "': " + e.getMessage());
        }
    }

    private Path resolveUploadDirectory(String submissionId) {
        Path dir = Paths.get(uploadDir).resolve(submissionId);
        try {
            Files.createDirectories(dir);
            log.debug("Upload directory created: {}", dir.toAbsolutePath());
        } catch (IOException e) {
            throw new BadRequestException("Could not create upload directory: " + e.getMessage());
        }
        return dir;
    }

    private String resolveCurrentUser() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated()
                    && !"anonymousUser".equals(auth.getPrincipal())) {
                return auth.getName();
            }
        } catch (Exception ignored) { /* not critical */ }
        return "system";
    }

    private boolean isImage(String contentType) {
        return contentType.equalsIgnoreCase("image/jpeg")
                || contentType.equalsIgnoreCase("image/jpg")
                || contentType.equalsIgnoreCase("image/png");
    }

    private String getExtension(String filename) {
        if (filename == null || !filename.contains(".")) return "bin";
        return filename.substring(filename.lastIndexOf('.') + 1).toLowerCase();
    }

    private CustomerVerificationResponse buildResponse(
            String submissionId,
            String customerName,
            String customerPhone,
            String customerEmail,
            String customerRefId,
            List<CustomerVerificationDocument> docs) {

        CustomerVerificationResponse response = new CustomerVerificationResponse();
        response.setSubmissionId(submissionId);
        response.setCustomerName(customerName);
        response.setCustomerPhone(customerPhone);
        response.setCustomerEmail(customerEmail);
        response.setCustomerRefId(customerRefId);
        response.setTotalDocuments(docs.size());
        response.setSubmittedAt(LocalDateTime.now());
        response.setMessage("Customer verification documents submitted successfully.");

        List<CustomerVerificationResponse.DocumentMeta> metas = docs.stream().map(doc -> {
            CustomerVerificationResponse.DocumentMeta m = new CustomerVerificationResponse.DocumentMeta();
            m.setId(doc.getId());
            m.setOriginalFileName(doc.getOriginalFileName());
            m.setDocumentCategory(doc.getDocumentCategory());
            m.setFileType(doc.getFileType());
            m.setFileSizeBytes(doc.getFileSize());
            m.setOriginalFileSizeBytes(doc.getOriginalFileSize());
            m.setCompressed(doc.getCompressed());
            if (Boolean.TRUE.equals(doc.getCompressed()) && doc.getOriginalFileSize() != null) {
                long savedKb = (doc.getOriginalFileSize() - doc.getFileSize()) / 1024;
                m.setCompressionSummary(String.format("%dKB → %dKB (saved %dKB)",
                        doc.getOriginalFileSize() / 1024,
                        doc.getFileSize() / 1024,
                        savedKb));
            }
            m.setUploadedAt(doc.getUploadedAt());
            return m;
        }).collect(Collectors.toList());

        response.setDocuments(metas);
        return response;
    }
}
