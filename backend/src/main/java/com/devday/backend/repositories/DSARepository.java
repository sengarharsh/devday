package com.devday.backend.repositories;

import com.devday.backend.models.DSA;
import com.devday.backend.models.DSAStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface DSARepository extends JpaRepository<DSA, Long> {

    List<DSA> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<DSA> findByUserIdAndBookmarkedTrueOrderByCreatedAtDesc(Long userId);

    List<DSA> findByUserIdAndStatusInOrderByCreatedAtDesc(Long userId, Collection<DSAStatus> statuses);

    Optional<DSA> findByIdAndUserId(Long id, Long userId);
}
