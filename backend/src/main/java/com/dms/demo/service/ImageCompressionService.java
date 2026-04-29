package com.dms.demo.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;

/**
 * Image compression service using pure JDK (javax.imageio + java.awt).
 * No external dependencies required.
 *
 * Compression strategy:
 *   1. Decode the uploaded image bytes.
 *   2. If width or height exceeds MAX_DIMENSION, scale down proportionally.
 *   3. Re-encode as JPEG at JPEG_QUALITY (0.82 = ~82% quality).
 *   4. PNG inputs are converted to JPEG for compression.
 *   5. Non-image files (PDF) are returned unchanged.
 */
@Slf4j
@Service
public class ImageCompressionService {

    /** Maximum dimension (width or height) in pixels after compression. */
    private static final int   MAX_DIMENSION = 1920;

    /** JPEG quality: 0.0 (worst) – 1.0 (best). 0.82 gives ~80–85% quality. */
    private static final float JPEG_QUALITY  = 0.82f;

    /**
     * Compresses an image byte array.
     *
     * @param inputBytes  raw bytes of the uploaded file
     * @param contentType MIME type (e.g. "image/jpeg", "image/png")
     * @return compressed bytes, or the original bytes if compression is not applicable
     */
    public byte[] compress(byte[] inputBytes, String contentType) {
        if (!isImage(contentType)) {
            log.debug("Skipping compression for non-image content type: {}", contentType);
            return inputBytes;
        }

        try {
            // ── Decode ────────────────────────────────────────────────────────
            BufferedImage original = ImageIO.read(new ByteArrayInputStream(inputBytes));
            if (original == null) {
                log.warn("Could not decode image — returning original bytes");
                return inputBytes;
            }

            // ── Scale down if needed ──────────────────────────────────────────
            BufferedImage scaled = scaleIfNeeded(original);

            // ── Convert to RGB (required for JPEG encoding) ───────────────────
            BufferedImage rgb = toRgb(scaled);

            // ── JPEG encode at target quality ─────────────────────────────────
            byte[] compressed = encodeAsJpeg(rgb);

            long originalKb  = inputBytes.length  / 1024;
            long compressedKb = compressed.length / 1024;
            log.info("Image compressed: {}KB → {}KB ({}% of original)",
                    originalKb, compressedKb,
                    Math.round((double) compressed.length / inputBytes.length * 100));

            // Only use compressed version if it's actually smaller
            if (compressed.length < inputBytes.length) {
                return compressed;
            }
            log.debug("Compressed size >= original — keeping original");
            return inputBytes;

        } catch (IOException e) {
            log.warn("Image compression failed — returning original bytes: {}", e.getMessage());
            return inputBytes;
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private boolean isImage(String contentType) {
        return contentType != null && (
                contentType.equalsIgnoreCase("image/jpeg") ||
                contentType.equalsIgnoreCase("image/jpg")  ||
                contentType.equalsIgnoreCase("image/png"));
    }

    private BufferedImage scaleIfNeeded(BufferedImage img) {
        int w = img.getWidth();
        int h = img.getHeight();

        if (w <= MAX_DIMENSION && h <= MAX_DIMENSION) {
            return img;
        }

        double scale = (double) MAX_DIMENSION / Math.max(w, h);
        int newW = (int) (w * scale);
        int newH = (int) (h * scale);

        log.debug("Scaling image from {}x{} to {}x{}", w, h, newW, newH);

        Image scaled = img.getScaledInstance(newW, newH, Image.SCALE_SMOOTH);
        BufferedImage result = new BufferedImage(newW, newH, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = result.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(scaled, 0, 0, null);
        g.dispose();
        return result;
    }

    /** Converts any BufferedImage to TYPE_INT_RGB (required for JPEG encoding). */
    private BufferedImage toRgb(BufferedImage img) {
        if (img.getType() == BufferedImage.TYPE_INT_RGB) return img;
        BufferedImage rgb = new BufferedImage(img.getWidth(), img.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = rgb.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, rgb.getWidth(), rgb.getHeight());
        g.drawImage(img, 0, 0, null);
        g.dispose();
        return rgb;
    }

    private byte[] encodeAsJpeg(BufferedImage img) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
        if (!writers.hasNext()) throw new IOException("No JPEG ImageWriter found");

        ImageWriter writer = writers.next();
        ImageWriteParam params = writer.getDefaultWriteParam();
        params.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        params.setCompressionQuality(JPEG_QUALITY);

        try (ImageOutputStream ios = ImageIO.createImageOutputStream(out)) {
            writer.setOutput(ios);
            writer.write(null, new IIOImage(img, null, null), params);
        } finally {
            writer.dispose();
        }

        return out.toByteArray();
    }
}
