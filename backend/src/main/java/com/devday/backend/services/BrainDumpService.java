package com.devday.backend.services;

import com.devday.backend.dto.BrainDumpRequest;
import com.devday.backend.dto.BrainDumpResponse;
import com.devday.backend.models.BrainDump;
import com.devday.backend.models.User;
import com.devday.backend.repositories.BrainDumpRepository;
import com.devday.backend.repositories.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class BrainDumpService {

    private final BrainDumpRepository brainDumpRepository;
    private final UserRepository userRepository;

    public BrainDumpService(BrainDumpRepository brainDumpRepository, UserRepository userRepository) {
        this.brainDumpRepository = brainDumpRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public BrainDumpResponse createBrainDump(BrainDumpRequest request, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user no longer exists"));

        BrainDump brainDump = new BrainDump();
        brainDump.setContent(request.getContent());
        brainDump.setUser(user);

        return BrainDumpResponse.from(brainDumpRepository.save(brainDump));
    }

    public List<BrainDumpResponse> getAllBrainDumps(Long userId) {
        return brainDumpRepository.findByUserId(userId).stream()
                .map(BrainDumpResponse::from)
                .toList();
    }

    @Transactional
    public void deleteBrainDump(Long id, Long userId) {
        BrainDump brainDump = brainDumpRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Brain dump not found with id: " + id));
        brainDumpRepository.delete(brainDump);
    }
}
