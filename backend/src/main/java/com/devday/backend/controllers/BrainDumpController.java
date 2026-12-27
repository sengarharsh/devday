package com.devday.backend.controllers;

import com.devday.backend.dto.BrainDumpRequest;
import com.devday.backend.dto.BrainDumpResponse;
import com.devday.backend.services.BrainDumpService;
import com.devday.backend.services.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/brain-dumps")
public class BrainDumpController {

    private final BrainDumpService brainDumpService;

    public BrainDumpController(BrainDumpService brainDumpService) {
        this.brainDumpService = brainDumpService;
    }

    @PostMapping
    public ResponseEntity<BrainDumpResponse> createBrainDump(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody BrainDumpRequest request
    ) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.status(HttpStatus.CREATED).body(brainDumpService.createBrainDump(request, userId));
    }

    @GetMapping
    public ResponseEntity<List<BrainDumpResponse>> getAllBrainDumps(@AuthenticationPrincipal Jwt jwt) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.ok(brainDumpService.getAllBrainDumps(userId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBrainDump(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Long userId = JwtService.requireUserId(jwt);
        brainDumpService.deleteBrainDump(id, userId);
        return ResponseEntity.noContent().build();
    }
}
