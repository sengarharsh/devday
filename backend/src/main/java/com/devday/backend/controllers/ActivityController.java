package com.devday.backend.controllers;

import com.devday.backend.dto.ActivityRequest;
import com.devday.backend.dto.ActivityResponse;
import com.devday.backend.services.ActivityService;
import com.devday.backend.services.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/activities")
public class ActivityController {

    private final ActivityService activityService;

    public ActivityController(ActivityService activityService) {
        this.activityService = activityService;
    }

    @PostMapping
    public ResponseEntity<ActivityResponse> createActivity(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ActivityRequest request
    ) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.status(HttpStatus.CREATED).body(activityService.createActivity(request, userId));
    }

    @GetMapping
    public ResponseEntity<List<ActivityResponse>> getAllActivities(@AuthenticationPrincipal Jwt jwt) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.ok(activityService.getAllActivities(userId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteActivity(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Long userId = JwtService.requireUserId(jwt);
        activityService.deleteActivity(id, userId);
        return ResponseEntity.noContent().build();
    }
}
