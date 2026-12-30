package com.interviewprep.questions;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface QuestionRepository extends JpaRepository<Question, Long> {
  Optional<Question> findByScopeAndNormalized(String scope, String normalized);

  Optional<Question> findByCode(String code);
}
