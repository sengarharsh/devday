package com.devday.backend.dto;

import com.devday.backend.models.DSA;
import com.devday.backend.models.DSAStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DSAResponse {
    private Long id;
    private String title;
    private Integer questionNumber;
    private String topic;
    private String difficulty;
    private String problemStatement;
    private String notes;
    private DSAStatus status;
    private boolean bookmarked;
    private LocalDateTime createdAt;

    public static DSAResponse from(DSA question) {
        return DSAResponse.builder()
                .id(question.getId())
                .title(question.getTitle())
                .questionNumber(question.getQuestionNumber())
                .topic(question.getTopic())
                .difficulty(question.getDifficulty())
                .problemStatement(question.getProblemStatement())
                .notes(question.getNotes())
                .status(question.getStatus())
                .bookmarked(question.isBookmarked())
                .createdAt(question.getCreatedAt())
                .build();
    }
}
