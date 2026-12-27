package com.devday.backend.services;

import com.devday.backend.models.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@Service
public class JwtService {

    public static final String JWT_ISSUER = "devday-backend";

    private final JwtEncoder jwtEncoder;
    private final JwtDecoder jwtDecoder;
    private final long expirationSeconds;

    public JwtService(
            JwtEncoder jwtEncoder,
            JwtDecoder jwtDecoder,
            @Value("${app.jwt.expiration-seconds:86400}") long expirationSeconds
    ) {
        this.jwtEncoder = jwtEncoder;
        this.jwtDecoder = jwtDecoder;
        this.expirationSeconds = expirationSeconds;
    }

    /**
     * Generates a signed JWT access token for the given User entity.
     * Includes internal database ID and email as claims.
     */
    public String generateToken(User user) {
        if (user == null || user.getId() == null || user.getEmail() == null) {
            throw new IllegalArgumentException("User, user ID, and user email cannot be null");
        }
        return generateToken(user.getId(), user.getEmail(), user.getUserName());
    }

    /**
     * Generates a signed JWT access token with custom user details.
     */
    public String generateToken(Long userId, String email, String userName) {
        if (userId == null || userId <= 0 || email == null || email.isBlank()) {
            throw new IllegalArgumentException("Valid userId and email are required to generate a token");
        }

        Instant now = Instant.now();
        Instant expiresAt = now.plusSeconds(expirationSeconds);

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();

        JwtClaimsSet.Builder claimsBuilder = JwtClaimsSet.builder()
                .issuer(JWT_ISSUER)
                .issuedAt(now)
                .expiresAt(expiresAt)
                .subject(email)
                .claim("email", email)
                .claim("userId", userId);

        if (userName != null) {
            claimsBuilder.claim("userName", userName);
        }

        JwtEncoderParameters parameters = JwtEncoderParameters.from(header, claimsBuilder.build());
        return jwtEncoder.encode(parameters).getTokenValue();
    }

    /**
     * Decodes and validates the token signature, algorithm, format, and expiration.
     * Throws JwtException if the token is invalid or expired.
     */
    public Jwt decode(String token) {
        return jwtDecoder.decode(token);
    }

    /**
     * Validates whether a token is valid and unexpired.
     * Returns true if valid, false otherwise.
     */
    public boolean validateToken(String token) {
        if (token == null || token.isBlank()) {
            return false;
        }
        try {
            decode(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    //Extracts the user email (identity) from the token
    public String extractEmail(String token) {
        Jwt jwt = decode(token);
        String email = jwt.getClaimAsString("email");
        return email != null ? email : jwt.getSubject();
    }

    //Extracts the internal database user ID from the token claims
    public Long extractUserId(String token) {
        Jwt jwt = decode(token);
        return parseUserId(jwt.getClaim("userId"));
    }

    /**
     * Safely extracts a positive internal user ID from an authenticated Jwt principal.
     * Rejects missing or malformed userId claims with HTTP 401.
     */
    public static Long requireUserId(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        Long userId = parseUserId(jwt.getClaim("userId"));
        if (userId == null || userId <= 0) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid authentication token");
        }
        return userId;
    }

    public static Long parseUserId(Object userIdClaim) {
        if (userIdClaim instanceof Number number) {
            double raw = number.doubleValue();
            if (!Double.isFinite(raw) || Math.rint(raw) != raw) {
                return null;
            }
            return number.longValue();
        } else if (userIdClaim instanceof String str) {
            try {
                return Long.parseLong(str.trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    //Extracts the expiration timestamp from the token
    public Instant extractExpiration(String token) {
        return decode(token).getExpiresAt();
    }

    //Checks if the token has expired
    public boolean isTokenExpired(String token) {
        try {
            Instant expiresAt = extractExpiration(token);
            return expiresAt != null && expiresAt.isBefore(Instant.now());
        } catch (JwtException e) {
            return true;
        }
    }
}
