package com.dms.demo.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class MfaSetupResponse {
    /** Base32 secret — user enters this manually if QR scan fails. */
    private String secret;
    /** otpauth:// URI — encode as QR code on the frontend. */
    private String otpAuthUri;
    /** Pre-built QR code image URL (Google Charts). */
    private String qrCodeUrl;
}
