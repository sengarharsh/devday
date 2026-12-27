package com.devday.backend.models;

public enum DSAStatus {
    NEW,
    IN_PROGRESS,
    SOLVED_WITH_HINT,
    SOLVED;

    public boolean isSolved() {
        return this == SOLVED || this == SOLVED_WITH_HINT;
    }
}
