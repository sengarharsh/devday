package com.devday.backend.services;

import com.devday.backend.dto.TaskRequest;
import com.devday.backend.dto.TaskResponse;
import com.devday.backend.models.Task;
import com.devday.backend.models.TaskStatus;
import com.devday.backend.models.User;
import com.devday.backend.repositories.TaskRepository;
import com.devday.backend.repositories.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;

    public TaskService(TaskRepository taskRepository, UserRepository userRepository) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
    }

    public List<TaskResponse> getAllTasks(Long userId) {
        return taskRepository.findByUserId(userId).stream()
                .map(TaskResponse::from)
                .toList();
    }

    public Optional<TaskResponse> getTaskById(Long id, Long userId) {
        return taskRepository.findByIdAndUserId(id, userId)
                .map(TaskResponse::from);
    }

    @Transactional
    public TaskResponse addTask(TaskRequest request, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user no longer exists"));

        TaskStatus status = request.getStatus() != null ? request.getStatus() : TaskStatus.PENDING;

        Task task = new Task();
        task.setTitle(request.getTitle());
        task.setSkill(request.getSkill());
        task.setStatus(status);
        task.setDailyTask(request.isDailyTask());
        task.setCompletedAt(status == TaskStatus.COMPLETED ? LocalDateTime.now() : null);
        task.setUser(user);

        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public TaskResponse updateTask(Long id, TaskRequest request, Long userId) {
        Task existingTask = taskRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found with id: " + id));

        existingTask.setTitle(request.getTitle());
        existingTask.setSkill(request.getSkill());
        existingTask.setDailyTask(request.isDailyTask());

        if (request.getStatus() != null) {
            TaskStatus previousStatus = existingTask.getStatus();
            TaskStatus nextStatus = request.getStatus();
            existingTask.setStatus(nextStatus);

            if (nextStatus == TaskStatus.COMPLETED && previousStatus != TaskStatus.COMPLETED) {
                existingTask.setCompletedAt(LocalDateTime.now());
            } else if (nextStatus != TaskStatus.COMPLETED) {
                existingTask.setCompletedAt(null);
            }
        }

        return TaskResponse.from(taskRepository.save(existingTask));
    }

    @Transactional
    public void deleteTask(Long id, Long userId) {
        Task task = taskRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found with id: " + id));
        taskRepository.delete(task);
    }
}
