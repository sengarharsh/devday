package com.devday.backend.dto;

import com.devday.backend.models.Task;
import com.devday.backend.models.TaskStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskResponse {
    private Long id;
    private String title;
    private String skill;
    private TaskStatus status;
    private boolean dailyTask;
    private LocalDateTime completedAt;
    private LocalDateTime createdAt;

    public static TaskResponse from(Task task) {
        return TaskResponse.builder()
                .id(task.getId())
                .title(task.getTitle())
                .skill(task.getSkill())
                .status(task.getStatus())
                .dailyTask(task.isDailyTask())
                .completedAt(task.getCompletedAt())
                .createdAt(task.getCreatedAt())
                .build();
    }
}
