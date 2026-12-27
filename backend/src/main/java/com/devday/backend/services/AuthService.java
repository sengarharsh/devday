package com.devday.backend.services;

import com.devday.backend.dto.AuthResponse;
import com.devday.backend.dto.LoginRequest;
import com.devday.backend.dto.RegisterRequest;
import com.devday.backend.models.User;
import com.devday.backend.repositories.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request body is required");
        }

        // 1. Normalize email and username
        String normalizedEmail = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";
        String normalizedUserName = request.getUserName() != null ? request.getUserName().trim() : "";

        // 2. Check for duplicate email
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }

        // 3. Hash password using BCrypt
        String hashedPassword = passwordEncoder.encode(request.getPassword());

        // 4. Build and save new User (saveAndFlush ensures unique-constraint races surface inside this catch block)
        User user = new User();
        user.setEmail(normalizedEmail);
        user.setPasswordHash(hashedPassword);
        user.setUserName(normalizedUserName);

        User savedUser;
        try {
            savedUser = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }

        // 5. Issue JWT immediately so register and login return the same complete AuthResponse
        String token = jwtService.generateToken(savedUser);

        return AuthResponse.builder()
                .token(token)
                .id(savedUser.getId())
                .email(savedUser.getEmail())
                .userName(savedUser.getUserName())
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request body is required");
        }

        // 1. Normalize email
        String normalizedEmail = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";

        // 2. Find user by email
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        // 3. Verify account has a password and matches BCrypt hash
        if (user.getPasswordHash() == null || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        // 4. Generate JWT token using existing JwtService
        String token = jwtService.generateToken(user);

        // 5. Return AuthResponse with token and safe user details
        return AuthResponse.builder()
                .token(token)
                .id(user.getId())
                .email(user.getEmail())
                .userName(user.getUserName())
                .build();
    }
}
