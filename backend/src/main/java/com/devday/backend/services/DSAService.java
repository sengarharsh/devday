package com.devday.backend.services;

import com.devday.backend.dto.DSARequest;
import com.devday.backend.dto.DSAResponse;
import com.devday.backend.dto.DSAStatusRequest;
import com.devday.backend.models.DSA;
import com.devday.backend.models.DSAStatus;
import com.devday.backend.models.User;
import com.devday.backend.repositories.DSARepository;
import com.devday.backend.repositories.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class DSAService {

    private static final List<DSAStatus> SOLVED_STATUSES = List.of(
            DSAStatus.SOLVED,
            DSAStatus.SOLVED_WITH_HINT
    );

    private final DSARepository dsaRepository;
    private final UserRepository userRepository;

    public DSAService(DSARepository dsaRepository, UserRepository userRepository) {
        this.dsaRepository = dsaRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public DSAResponse saveQuestion(DSARequest request, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user no longer exists"));

        DSA question = new DSA();
        question.setTitle(request.getTitle());
        question.setQuestionNumber(request.getQuestionNumber());
        question.setTopic(request.getTopic());
        question.setDifficulty(request.getDifficulty());
        question.setProblemStatement(request.getProblemStatement());
        question.setNotes(request.getNotes());
        question.setStatus(request.getStatus() != null ? request.getStatus() : DSAStatus.NEW);
        question.setBookmarked(request.isBookmarked());
        question.setUser(user);

        return DSAResponse.from(dsaRepository.save(question));
    }

    public List<DSAResponse> getAllQuestions(Long userId) {
        return dsaRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(DSAResponse::from)
                .toList();
    }

    public List<DSAResponse> getBookmarkedQuestions(Long userId) {
        return dsaRepository.findByUserIdAndBookmarkedTrueOrderByCreatedAtDesc(userId).stream()
                .map(DSAResponse::from)
                .toList();
    }

    public List<DSAResponse> getSolvedQuestions(Long userId) {
        return dsaRepository.findByUserIdAndStatusInOrderByCreatedAtDesc(userId, SOLVED_STATUSES).stream()
                .map(DSAResponse::from)
                .toList();
    }

    public DSAResponse getQuestionById(Long id, Long userId) {
        DSA question = dsaRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found with id: " + id));
        return DSAResponse.from(question);
    }

    @Transactional
    public DSAResponse updateQuestion(Long id, DSARequest request, Long userId) {
        DSA question = dsaRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found with id: " + id));

        question.setTitle(request.getTitle());
        question.setQuestionNumber(request.getQuestionNumber());
        question.setTopic(request.getTopic());
        question.setDifficulty(request.getDifficulty());
        question.setProblemStatement(request.getProblemStatement());
        question.setNotes(request.getNotes());
        if (request.getStatus() != null) {
            question.setStatus(request.getStatus());
        }
        question.setBookmarked(request.isBookmarked());

        return DSAResponse.from(dsaRepository.save(question));
    }

    @Transactional
    public DSAResponse updateQuestionStatus(Long id, DSAStatusRequest updates, Long userId) {
        DSA question = dsaRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found with id: " + id));

        if (updates.getStatus() != null) {
            question.setStatus(updates.getStatus());
        }
        if (updates.getBookmarked() != null) {
            question.setBookmarked(updates.getBookmarked());
        }

        return DSAResponse.from(dsaRepository.save(question));
    }

    @Transactional
    public void deleteQuestion(Long id, Long userId) {
        DSA question = dsaRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found with id: " + id));
        dsaRepository.delete(question);
    }
}
