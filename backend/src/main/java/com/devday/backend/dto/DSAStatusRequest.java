package com.devday.backend.dto;

import com.devday.backend.models.DSAStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DSAStatusRequest {
    private DSAStatus status;
    private Boolean bookmarked;
}
