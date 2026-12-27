package com.devday.backend.services;

import com.devday.backend.dto.ActivityRequest;
import com.devday.backend.dto.ActivityResponse;
import com.devday.backend.models.Activity;
import com.devday.backend.models.User;
import com.devday.backend.repositories.ActivityRepository;
import com.devday.backend.repositories.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

@Service
public class ActivityService {

    private final ActivityRepository activityRepository;
    private final UserRepository userRepository;

    public ActivityService(ActivityRepository activityRepository, UserRepository userRepository) {
        this.activityRepository = activityRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ActivityResponse createActivity(ActivityRequest request, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user no longer exists"));

        Activity activity = new Activity();
        activity.setType(request.getType());
        activity.setTitle(request.getTitle());
        activity.setTopic(request.getTopic());
        activity.setDuration(request.getDuration());
        activity.setNotes(request.getNotes());
        activity.setUser(user);

        return ActivityResponse.from(activityRepository.save(activity));
    }

    public List<ActivityResponse> getAllActivities(Long userId) {
        return activityRepository.findByUserId(userId).stream()
                .map(ActivityResponse::from)
                .toList();
    }

    public Optional<ActivityResponse> getActivityById(Long id, Long userId) {
        return activityRepository.findByIdAndUserId(id, userId)
                .map(ActivityResponse::from);
    }

    @Transactional
    public void deleteActivity(Long id, Long userId) {
        Activity activity = activityRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found with id: " + id));
        activityRepository.delete(activity);
    }
}
