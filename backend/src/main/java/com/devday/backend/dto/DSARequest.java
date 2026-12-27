package com.devday.backend.dto;

import com.devday.backend.models.DSAStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DSARequest {

    @NotBlank(message = "Title is required")
    @Size(max = 255, message = "Title must not exceed 255 characters")
    private String title;

    @Positive(message = "Question number must be positive")
    private Integer questionNumber;

    @Size(max = 255, message = "Topic must not exceed 255 characters")
    private String topic;

    @Size(max = 50, message = "Difficulty must not exceed 50 characters")
    private String difficulty;

    private String problemStatement;

    private String notes;

    private DSAStatus status;

    private boolean bookmarked;
}
