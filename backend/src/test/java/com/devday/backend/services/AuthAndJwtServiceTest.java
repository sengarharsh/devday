package com.devday.backend.services;

import com.devday.backend.dto.AuthResponse;
import com.devday.backend.dto.LoginRequest;
import com.devday.backend.dto.RegisterRequest;
import com.devday.backend.models.User;
import com.devday.backend.repositories.UserRepository;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthAndJwtServiceTest {

    private static final String TEST_SECRET = "test-only-signing-key-with-at-least-32-bytes!!";

    private UserRepository userRepository;
    private PasswordEncoder passwordEncoder;
    private JwtEncoder jwtEncoder;
    private JwtDecoder jwtDecoder;
    private JwtService jwtService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();

        SecretKey key = new SecretKeySpec(TEST_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        jwtEncoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        OAuth2TokenValidator<Jwt> withIssuer = JwtValidators.createDefaultWithIssuer(JwtService.JWT_ISSUER);
        OAuth2TokenValidator<Jwt> withUserId = token -> {
            Long userId = JwtService.parseUserId(token.getClaim("userId"));
            if (userId != null && userId > 0) {
                return OAuth2TokenValidatorResult.success();
            }
            return OAuth2TokenValidatorResult.failure(
                    new OAuth2Error("invalid_token", "Token is missing a valid userId claim", null)
            );
        };
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(withIssuer, withUserId));
        jwtDecoder = decoder;

        jwtService = new JwtService(jwtEncoder, jwtDecoder, 3600);
        authService = new AuthService(userRepository, passwordEncoder, jwtService);
    }

    @Test
    void registerNormalizesEmailHashesPasswordAndReturnsJwt() {
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> {
            User u = invocation.getArgument(0);
            u.setId(42L);
            return u;
        });

        AuthResponse response = authService.register(new RegisterRequest("  Alice@Example.COM ", "secret123", " Alice "));

        ArgumentCaptor<User> savedCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(savedCaptor.capture());
        User saved = savedCaptor.getValue();
        assertEquals("alice@example.com", saved.getEmail());
        assertEquals("Alice", saved.getUserName());
        assertNotEquals("secret123", saved.getPasswordHash());
        assertTrue(passwordEncoder.matches("secret123", saved.getPasswordHash()));

        assertEquals(42L, response.getId());
        assertEquals("alice@example.com", response.getEmail());
        assertEquals("Alice", response.getUserName());
        assertNotNull(response.getToken());
        assertEquals(42L, jwtService.extractUserId(response.getToken()));
        assertEquals("alice@example.com", jwtService.extractEmail(response.getToken()));
    }

    @Test
    void registerRejectsDuplicateEmailWithConflict() {
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(true);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> authService.register(new RegisterRequest("alice@example.com", "secret123", "Alice"))
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void registerTranslatesConcurrentUniqueViolationToConflict() {
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(userRepository.saveAndFlush(any(User.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate key"));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> authService.register(new RegisterRequest("alice@example.com", "secret123", "Alice"))
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void loginReturnsJwtForValidCredentials() {
        User user = new User();
        user.setId(7L);
        user.setEmail("alice@example.com");
        user.setUserName("Alice");
        user.setPasswordHash(passwordEncoder.encode("secret123"));
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));

        AuthResponse response = authService.login(new LoginRequest("ALICE@example.com", "secret123"));

        assertEquals(7L, response.getId());
        assertEquals("alice@example.com", response.getEmail());
        assertNotNull(response.getToken());
        assertEquals(7L, jwtService.extractUserId(response.getToken()));
    }

    @Test
    void loginRejectsUnknownEmailWrongPasswordAndNullPasswordHash() {
        when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> authService.login(new LoginRequest("missing@example.com", "secret123"))
        ).getStatusCode());

        User user = new User();
        user.setId(7L);
        user.setEmail("alice@example.com");
        user.setPasswordHash(passwordEncoder.encode("secret123"));
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> authService.login(new LoginRequest("alice@example.com", "wrongpass"))
        ).getStatusCode());

        User oauthOnly = new User();
        oauthOnly.setId(8L);
        oauthOnly.setEmail("oauth@example.com");
        oauthOnly.setPasswordHash(null);
        when(userRepository.findByEmail("oauth@example.com")).thenReturn(Optional.of(oauthOnly));
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> authService.login(new LoginRequest("oauth@example.com", "anything"))
        ).getStatusCode());
    }

    @Test
    void decoderRejectsWrongIssuerExpiredAndMissingUserId() {
        Instant now = Instant.now();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();

        String wrongIssuerToken = jwtEncoder.encode(JwtEncoderParameters.from(header, JwtClaimsSet.builder()
                .issuer("other-issuer")
                .issuedAt(now)
                .expiresAt(now.plusSeconds(3600))
                .subject("alice@example.com")
                .claim("userId", 1L)
                .build())).getTokenValue();
        assertThrows(JwtException.class, () -> jwtDecoder.decode(wrongIssuerToken));

        String expiredToken = jwtEncoder.encode(JwtEncoderParameters.from(header, JwtClaimsSet.builder()
                .issuer(JwtService.JWT_ISSUER)
                .issuedAt(now.minusSeconds(7200))
                .expiresAt(now.minusSeconds(3600))
                .subject("alice@example.com")
                .claim("userId", 1L)
                .build())).getTokenValue();
        assertThrows(JwtException.class, () -> jwtDecoder.decode(expiredToken));

        String missingUserIdToken = jwtEncoder.encode(JwtEncoderParameters.from(header, JwtClaimsSet.builder()
                .issuer(JwtService.JWT_ISSUER)
                .issuedAt(now)
                .expiresAt(now.plusSeconds(3600))
                .subject("alice@example.com")
                .build())).getTokenValue();
        assertThrows(JwtException.class, () -> jwtDecoder.decode(missingUserIdToken));
    }

    @Test
    void requireUserIdValidatesPrincipalClaimSafely() {
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> JwtService.requireUserId(null)
        ).getStatusCode());

        Jwt valid = Jwt.withTokenValue("tok")
                .header("alg", "HS256")
                .claim("userId", 99)
                .build();
        assertEquals(99L, JwtService.requireUserId(valid));

        Jwt invalid = Jwt.withTokenValue("tok")
                .header("alg", "HS256")
                .claim("userId", -1L)
                .build();
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> JwtService.requireUserId(invalid)
        ).getStatusCode());
    }
}
