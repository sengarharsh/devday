package com.devday.backend.dto;

import com.devday.backend.models.Activity;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ActivityResponse {
    private Long id;
    private String type;
    private String title;
    private String topic;
    private Integer duration;
    private String notes;
    private LocalDateTime createdAt;

    public static ActivityResponse from(Activity activity) {
        return ActivityResponse.builder()
                .id(activity.getId())
                .type(activity.getType())
                .title(activity.getTitle())
                .topic(activity.getTopic())
                .duration(activity.getDuration())
                .notes(activity.getNotes())
                .createdAt(activity.getCreatedAt())
                .build();
    }
}
