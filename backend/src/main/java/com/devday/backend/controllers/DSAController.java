package com.devday.backend.controllers;

import com.devday.backend.dto.DSARequest;
import com.devday.backend.dto.DSAResponse;
import com.devday.backend.dto.DSAStatusRequest;
import com.devday.backend.services.DSAService;
import com.devday.backend.services.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dsa")
public class DSAController {

    private final DSAService dsaService;

    public DSAController(DSAService dsaService) {
        this.dsaService = dsaService;
    }

    @PostMapping
    public ResponseEntity<DSAResponse> saveQuestion(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody DSARequest request
    ) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.status(HttpStatus.CREATED).body(dsaService.saveQuestion(request, userId));
    }

    @GetMapping
    public ResponseEntity<List<DSAResponse>> getAllQuestions(@AuthenticationPrincipal Jwt jwt) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.ok(dsaService.getAllQuestions(userId));
    }

    @GetMapping("/bookmarked")
    public ResponseEntity<List<DSAResponse>> getBookmarkedQuestions(@AuthenticationPrincipal Jwt jwt) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.ok(dsaService.getBookmarkedQuestions(userId));
    }

    @GetMapping("/solved")
    public ResponseEntity<List<DSAResponse>> getSolvedQuestions(@AuthenticationPrincipal Jwt jwt) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.ok(dsaService.getSolvedQuestions(userId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DSAResponse> getQuestionById(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.ok(dsaService.getQuestionById(id, userId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DSAResponse> updateQuestion(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody DSARequest request
    ) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.ok(dsaService.updateQuestion(id, request, userId));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<DSAResponse> updateQuestionStatus(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody DSAStatusRequest updates
    ) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.ok(dsaService.updateQuestionStatus(id, updates, userId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteQuestion(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Long userId = JwtService.requireUserId(jwt);
        dsaService.deleteQuestion(id, userId);
        return ResponseEntity.noContent().build();
    }
}
