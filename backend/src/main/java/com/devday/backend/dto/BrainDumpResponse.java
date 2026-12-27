package com.devday.backend.dto;

import com.devday.backend.models.BrainDump;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BrainDumpResponse {
    private Long id;
    private String content;
    private LocalDateTime createdAt;

    public static BrainDumpResponse from(BrainDump brainDump) {
        return BrainDumpResponse.builder()
                .id(brainDump.getId())
                .content(brainDump.getContent())
                .createdAt(brainDump.getCreatedAt())
                .build();
    }
}
