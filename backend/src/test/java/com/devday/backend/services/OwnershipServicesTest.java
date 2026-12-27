package com.devday.backend.services;

import com.devday.backend.dto.ActivityRequest;
import com.devday.backend.dto.ActivityResponse;
import com.devday.backend.dto.BrainDumpRequest;
import com.devday.backend.dto.BrainDumpResponse;
import com.devday.backend.dto.DSARequest;
import com.devday.backend.dto.DSAResponse;
import com.devday.backend.dto.DSAStatusRequest;
import com.devday.backend.dto.TaskRequest;
import com.devday.backend.dto.TaskResponse;
import com.devday.backend.models.Activity;
import com.devday.backend.models.BrainDump;
import com.devday.backend.models.DSA;
import com.devday.backend.models.DSAStatus;
import com.devday.backend.models.Task;
import com.devday.backend.models.TaskStatus;
import com.devday.backend.models.User;
import com.devday.backend.repositories.ActivityRepository;
import com.devday.backend.repositories.BrainDumpRepository;
import com.devday.backend.repositories.DSARepository;
import com.devday.backend.repositories.TaskRepository;
import com.devday.backend.repositories.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class OwnershipServicesTest {

    private User makeUser(Long id) {
        User user = new User();
        user.setId(id);
        user.setEmail("user" + id + "@example.com");
        user.setPasswordHash("secret-hash");
        return user;
    }

    @Test
    void taskServiceDefaultsToPendingAndEnforcesOwnership() {
        TaskRepository taskRepo = mock(TaskRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        TaskService service = new TaskService(taskRepo, userRepo);

        when(userRepo.findById(99L)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> service.addTask(new TaskRequest("Study", "DSA", null, false), 99L)
        ).getStatusCode());

        User user = makeUser(1L);
        when(userRepo.findById(1L)).thenReturn(Optional.of(user));
        when(taskRepo.save(any(Task.class))).thenAnswer(inv -> {
            Task t = inv.getArgument(0);
            t.setId(10L);
            return t;
        });

        TaskResponse created = service.addTask(new TaskRequest("Study", "DSA", null, false), 1L);
        assertEquals(10L, created.getId());
        assertEquals(TaskStatus.PENDING, created.getStatus());
        assertNull(created.getCompletedAt());

        when(taskRepo.findByIdAndUserId(10L, 2L)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> service.updateTask(10L, new TaskRequest("Hack", "DSA", TaskStatus.COMPLETED, false), 2L)
        ).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> service.deleteTask(10L, 2L)
        ).getStatusCode());
    }

    @Test
    void taskServiceManagesCompletionTimestampAndDailyTaskLifecycle() {
        TaskRepository taskRepo = mock(TaskRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        TaskService service = new TaskService(taskRepo, userRepo);

        Task existing = new Task();
        existing.setId(15L);
        existing.setTitle("Daily DSA");
        existing.setSkill("DSA");
        existing.setDailyTask(true);
        existing.setStatus(TaskStatus.PENDING);
        existing.setUser(makeUser(1L));

        when(taskRepo.findByIdAndUserId(15L, 1L)).thenReturn(Optional.of(existing));
        when(taskRepo.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

        // PENDING -> IN_PROGRESS keeps completedAt null
        TaskResponse inProgress = service.updateTask(15L, new TaskRequest("Daily DSA", "DSA", TaskStatus.IN_PROGRESS, true), 1L);
        assertEquals(TaskStatus.IN_PROGRESS, inProgress.getStatus());
        assertNull(inProgress.getCompletedAt());

        // IN_PROGRESS -> COMPLETED sets completedAt
        TaskResponse completed = service.updateTask(15L, new TaskRequest("Daily DSA", "DSA", TaskStatus.COMPLETED, true), 1L);
        assertEquals(TaskStatus.COMPLETED, completed.getStatus());
        assertNotNull(completed.getCompletedAt());

        // Editing details with null status preserves COMPLETED and completedAt
        LocalDateTime originalTimestamp = LocalDateTime.of(2026, 12, 20, 9, 30);
        existing.setCompletedAt(originalTimestamp);
        TaskResponse edited = service.updateTask(15L, new TaskRequest("Daily DSA Renamed", "Java", null, true), 1L);
        assertEquals(TaskStatus.COMPLETED, edited.getStatus());
        assertEquals(originalTimestamp, edited.getCompletedAt());
        assertEquals("Daily DSA Renamed", edited.getTitle());

        // Staying COMPLETED preserves existing completedAt
        TaskResponse stillCompleted = service.updateTask(15L, new TaskRequest("Daily DSA Renamed", "Java", TaskStatus.COMPLETED, true), 1L);
        assertEquals(TaskStatus.COMPLETED, stillCompleted.getStatus());
        assertEquals(originalTimestamp, stillCompleted.getCompletedAt());

        // Moving COMPLETED -> IN_PROGRESS clears completedAt
        TaskResponse reopened = service.updateTask(15L, new TaskRequest("Daily DSA Renamed", "Java", TaskStatus.IN_PROGRESS, true), 1L);
        assertEquals(TaskStatus.IN_PROGRESS, reopened.getStatus());
        assertNull(reopened.getCompletedAt());
    }

    @Test
    void dsaServiceDefaultsToNewPreservesStatusAndEnforcesOwnership() {
        DSARepository dsaRepo = mock(DSARepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        DSAService service = new DSAService(dsaRepo, userRepo);

        when(userRepo.findById(99L)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> service.saveQuestion(new DSARequest("Two Sum", 1, "Arrays", "easy", null, null, null, false), 99L)
        ).getStatusCode());

        User user = makeUser(1L);
        when(userRepo.findById(1L)).thenReturn(Optional.of(user));
        when(dsaRepo.save(any(DSA.class))).thenAnswer(inv -> {
            DSA q = inv.getArgument(0);
            if (q.getId() == null) {
                q.setId(5L);
            }
            return q;
        });

        DSAResponse saved = service.saveQuestion(
                new DSARequest("Two Sum", 1, "Arrays", "easy", "stmt", "notes", null, false),
                1L
        );
        assertEquals(5L, saved.getId());
        assertEquals(DSAStatus.NEW, saved.getStatus());

        // Verify ownership enforcement for another user
        when(dsaRepo.findByIdAndUserId(5L, 2L)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> service.getQuestionById(5L, 2L)
        ).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> service.updateQuestion(5L, new DSARequest("X", 2, "DP", "hard", null, null, DSAStatus.SOLVED, true), 2L)
        ).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> service.updateQuestionStatus(5L, new DSAStatusRequest(DSAStatus.SOLVED, null), 2L)
        ).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> service.deleteQuestion(5L, 2L)
        ).getStatusCode());
    }

    @Test
    void dsaServiceTreatsBothSolvedStatusesAsSolvedAndPatchesIndependently() {
        DSARepository dsaRepo = mock(DSARepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        DSAService service = new DSAService(dsaRepo, userRepo);

        assertFalse(DSAStatus.NEW.isSolved());
        assertFalse(DSAStatus.IN_PROGRESS.isSolved());
        assertTrue(DSAStatus.SOLVED_WITH_HINT.isSolved());
        assertTrue(DSAStatus.SOLVED.isSolved());

        DSA solvedWithHint = new DSA();
        solvedWithHint.setId(1L);
        solvedWithHint.setTitle("3Sum");
        solvedWithHint.setStatus(DSAStatus.SOLVED_WITH_HINT);
        solvedWithHint.setBookmarked(false);

        DSA solved = new DSA();
        solved.setId(2L);
        solved.setTitle("Two Sum");
        solved.setStatus(DSAStatus.SOLVED);
        solved.setBookmarked(true);

        when(dsaRepo.findByUserIdAndStatusInOrderByCreatedAtDesc(
                1L,
                List.of(DSAStatus.SOLVED, DSAStatus.SOLVED_WITH_HINT)
        )).thenReturn(List.of(solvedWithHint, solved));

        List<DSAResponse> solvedList = service.getSolvedQuestions(1L);
        assertEquals(2, solvedList.size());
        assertEquals(DSAStatus.SOLVED_WITH_HINT, solvedList.get(0).getStatus());
        assertEquals(DSAStatus.SOLVED, solvedList.get(1).getStatus());

        when(dsaRepo.findByIdAndUserId(1L, 1L)).thenReturn(Optional.of(solvedWithHint));
        when(dsaRepo.save(any(DSA.class))).thenAnswer(inv -> inv.getArgument(0));

        // Patching bookmark only preserves SOLVED_WITH_HINT status
        DSAResponse bookmarked = service.updateQuestionStatus(1L, new DSAStatusRequest(null, true), 1L);
        assertTrue(bookmarked.isBookmarked());
        assertEquals(DSAStatus.SOLVED_WITH_HINT, bookmarked.getStatus());

        // Patching status only preserves bookmarked flag
        DSAResponse promoted = service.updateQuestionStatus(1L, new DSAStatusRequest(DSAStatus.SOLVED, null), 1L);
        assertTrue(promoted.isBookmarked());
        assertEquals(DSAStatus.SOLVED, promoted.getStatus());

        // Editing details with null status preserves existing status
        DSAResponse edited = service.updateQuestion(
                1L,
                new DSARequest("3Sum Updated", 15, "Two Pointers", "medium", "stmt", "notes", null, true),
                1L
        );
        assertEquals(DSAStatus.SOLVED, edited.getStatus());
        assertEquals("3Sum Updated", edited.getTitle());
    }

    @Test
    void activityServiceEnforcesOwnershipAndRejectsDeletedUser() {
        ActivityRepository activityRepo = mock(ActivityRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        ActivityService service = new ActivityService(activityRepo, userRepo);

        when(userRepo.findById(99L)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> service.createActivity(new ActivityRequest("DSA", "Practice", "Trees", 30, null), 99L)
        ).getStatusCode());

        User user = makeUser(1L);
        when(userRepo.findById(1L)).thenReturn(Optional.of(user));
        when(activityRepo.save(any(Activity.class))).thenAnswer(inv -> {
            Activity a = inv.getArgument(0);
            a.setId(3L);
            return a;
        });
        ActivityResponse created = service.createActivity(
                new ActivityRequest("DSA", "Practice", "Trees", 30, "notes"),
                1L
        );
        assertEquals(3L, created.getId());

        when(activityRepo.findByIdAndUserId(3L, 2L)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> service.deleteActivity(3L, 2L)
        ).getStatusCode());
    }

    @Test
    void brainDumpServiceEnforcesOwnershipAndRejectsDeletedUser() {
        BrainDumpRepository dumpRepo = mock(BrainDumpRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        BrainDumpService service = new BrainDumpService(dumpRepo, userRepo);

        when(userRepo.findById(99L)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> service.createBrainDump(new BrainDumpRequest("Idea"), 99L)
        ).getStatusCode());

        User user = makeUser(1L);
        when(userRepo.findById(1L)).thenReturn(Optional.of(user));
        when(dumpRepo.save(any(BrainDump.class))).thenAnswer(inv -> {
            BrainDump b = inv.getArgument(0);
            b.setId(9L);
            return b;
        });
        BrainDumpResponse created = service.createBrainDump(new BrainDumpRequest("Idea"), 1L);
        assertEquals(9L, created.getId());

        when(dumpRepo.findByIdAndUserId(9L, 2L)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> service.deleteBrainDump(9L, 2L)
        ).getStatusCode());
    }
}
