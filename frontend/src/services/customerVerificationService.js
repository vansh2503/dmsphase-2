/**
 * Customer Verification Center — API service.
 * All files + form fields submitted in ONE multipart/form-data request.
 */
import axiosInstance from '../utils/axiosConfig';

export const customerVerificationService = {

  /**
   * Submit the complete verification form — one API call.
   * @param {Object} formData  - { customerName, customerPhone, customerEmail, customerRefId }
   * @param {Object} files     - { aadhaarPhoto, profilePhoto, licenseOrPanDoc } (File objects)
   */
  submitVerification: async (formData, files) => {
    const data = new FormData();

    // ── Form fields ──────────────────────────────────────────────────────────
    data.append('customerName',  formData.customerName);
    data.append('customerPhone', formData.customerPhone);
    if (formData.customerEmail) data.append('customerEmail', formData.customerEmail);
    if (formData.customerRefId) data.append('customerRefId', formData.customerRefId);

    // ── Files ────────────────────────────────────────────────────────────────
    if (files.aadhaarPhoto)    data.append('aadhaarPhoto',    files.aadhaarPhoto);
    if (files.profilePhoto)    data.append('profilePhoto',    files.profilePhoto);
    if (files.licenseOrPanDoc) data.append('licenseOrPanDoc', files.licenseOrPanDoc);

    const response = await axiosInstance.post('/customer-verification/upload', data);
    return response.data;
  },

  /** List all uploaded documents. */
  getAllDocuments: async () => {
    const response = await axiosInstance.get('/customer-verification/documents');
    return response.data;
  },

  /** Get all documents for a specific submission. */
  getSubmission: async (submissionId) => {
    const response = await axiosInstance.get(`/customer-verification/submissions/${submissionId}`);
    return response.data;
  },

  /** Returns the download URL for a document (used as href). */
  getDownloadUrl: (documentId) =>
    `${axiosInstance.defaults.baseURL}/customer-verification/${documentId}/download`,
};
