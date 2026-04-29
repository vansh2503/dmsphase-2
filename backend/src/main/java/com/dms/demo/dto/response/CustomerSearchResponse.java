package com.dms.demo.dto.response;

import lombok.Data;

/**
 * Lightweight customer response for multi-column search demo.
 */
@Data
public class CustomerSearchResponse {
    private Long customerId;
    private String firstName;
    private String lastName;
    private String fullName;
    private String email;
    private String phone;
    private String city;
    private String state;
    private String customerType;
    private Integer loyaltyPoints;
}
