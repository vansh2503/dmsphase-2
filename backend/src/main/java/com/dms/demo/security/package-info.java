/**
 * DMS API Module — Security Layer
 *
 * <p>Contains JWT authentication filter, token provider, and
 * UserDetailsService implementation. In the target multi-module
 * architecture, this package belongs to {@code dms-api}.
 *
 * <p>Module boundary: {@code dms-api}
 * <p>Allowed dependencies: Spring Security, dms-core (User entity)
 */
package com.dms.demo.security;
