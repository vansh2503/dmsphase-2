package com.dms.demo.controller;

import com.dms.demo.dto.response.ApiResponse;
import com.dms.demo.dto.response.CustomerVerificationResponse;
import com.dms.demo.entity.CustomerVerificationDocument;
import com.dms.demo.service.CustomerVerificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Customer Verification Center — REST controller.
 *
 * Endpoints:
 *   POST /api/customer-verification/upload   — one multipart request, all files + fields
 *   GET  /api/customer-verification/documents — list all submissions
 *   GET  /api/customer-verification/{id}/download — stream a stored file
 */
@Slf4j
@RestController
@RequestMapping("/api/customer-verification")
@RequiredArgsConstructor
public class CustomerVerificationController {

    private final CustomerVerificationService verificationService;

    // ── Upload — ONE request, ALL files + form fields ─────────────────────────

    /**
     * POST /api/customer-verification/upload
     * Content-Type: multipart/form-data
     *
     * Form fields:
     *   customerName    (required)
     *   customerPhone   (required)
     *   customerEmail   (optional)
     *   customerRefId   (optional)
     *
     * File parts:
     *   aadhaarPhoto        — Aadhaar ID photo
     *   profilePhoto        — Profile / passport photo
     *   licenseOrPanDoc     — Driving license / PAN / vehicle document
     *
     * All fields and all files are submitted in ONE single multipart request.
     */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<CustomerVerificationResponse>> upload(
            @RequestParam("customerName")                    String customerName,
            @RequestParam("customerPhone")                   String customerPhone,
            @RequestParam(value = "customerEmail",  required = false) String customerEmail,
            @RequestParam(value = "customerRefId",  required = false) String customerRefId,
            @RequestParam(value = "aadhaarPhoto",   required = false) MultipartFile aadhaarPhoto,
            @RequestParam(value = "profilePhoto",   required = false) MultipartFile profilePhoto,
            @RequestParam(value = "licenseOrPanDoc",required = false) MultipartFile licenseOrPanDoc) {

        log.info("Customer Verification upload — customer: '{}', phone: {}", customerName, customerPhone);

        // Build the file map (only include non-empty files)
        Map<String, MultipartFile> files = new HashMap<>();
        if (aadhaarPhoto    != null && !aadhaarPhoto.isEmpty())    files.put("AADHAAR",           aadhaarPhoto);
        if (profilePhoto    != null && !profilePhoto.isEmpty())    files.put("PROFILE_PHOTO",     profilePhoto);
        if (licenseOrPanDoc != null && !licenseOrPanDoc.isEmpty()) files.put("LICENSE_PAN_VEHICLE", licenseOrPanDoc);

        if (files.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("At least one document must be uploaded.", "NO_FILES"));
        }

        CustomerVerificationResponse result = verificationService.processSubmission(
                customerName, customerPhone, customerEmail, customerRefId, files);

        return ResponseEntity.ok(ApiResponse.success(
                "Verification documents submitted successfully.", result));
    }

    // ── List all documents ────────────────────────────────────────────────────

    /**
     * GET /api/customer-verification/documents
     * Returns all uploaded documents (most recent first) for the listing table.
     */
    @GetMapping("/documents")
    public ResponseEntity<ApiResponse<List<CustomerVerificationDocument>>> getAllDocuments() {
        return ResponseEntity.ok(ApiResponse.success(verificationService.getAllDocuments()));
    }

    /**
     * GET /api/customer-verification/submissions/{submissionId}
     * Returns all documents for a specific submission.
     */
    @GetMapping("/submissions/{submissionId}")
    public ResponseEntity<ApiResponse<List<CustomerVerificationDocument>>> getSubmission(
            @PathVariable String submissionId) {
        return ResponseEntity.ok(ApiResponse.success(
                verificationService.getSubmissionDocuments(submissionId)));
    }

    // ── Download ──────────────────────────────────────────────────────────────

    /**
     * GET /api/customer-verification/{id}/download
     * Streams the stored file as a downloadable attachment.
     */
    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        CustomerVerificationDocument meta = verificationService.getDocumentMetadata(id);
        Resource resource = verificationService.downloadDocument(id);

        // Determine content type
        String contentType = meta.getFileType();
        if (contentType == null) contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;

        // For compressed images stored as JPEG
        if (Boolean.TRUE.equals(meta.getCompressed())) {
            contentType = MediaType.IMAGE_JPEG_VALUE;
        }

        String downloadName = meta.getOriginalFileName() != null
                ? meta.getOriginalFileName()
                : meta.getStoredFileName();

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + downloadName + "\"")
                .body(resource);
    }
}
