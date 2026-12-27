package com.devday.backend.controllers;

import com.devday.backend.dto.TaskRequest;
import com.devday.backend.dto.TaskResponse;
import com.devday.backend.services.JwtService;
import com.devday.backend.services.TaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public ResponseEntity<List<TaskResponse>> getAllTasks(@AuthenticationPrincipal Jwt jwt) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.ok(taskService.getAllTasks(userId));
    }

    @PostMapping
    public ResponseEntity<TaskResponse> addTask(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody TaskRequest request
    ) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.addTask(request, userId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TaskResponse> updateTask(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody TaskRequest request
    ) {
        Long userId = JwtService.requireUserId(jwt);
        return ResponseEntity.ok(taskService.updateTask(id, request, userId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        Long userId = JwtService.requireUserId(jwt);
        taskService.deleteTask(id, userId);
        return ResponseEntity.noContent().build();
    }
}
