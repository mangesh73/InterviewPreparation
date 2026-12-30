package com.interviewprep.linkedin;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(InboxController.class)
class InboxControllerTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper mapper;
  @MockitoBean InboxService inbox;

  @Test
  void sendsOneVersionedAnswerSheetToTheSavedPost() throws Exception {
    var answers = new InboxService.PostAnswers(2, "1. First\n\n2. Second");
    var response =
        mapper.createObjectNode().put("answerText", answers.text()).put("answerVersion", 3);
    when(inbox.saveAnswers(42, answers)).thenReturn(response);

    mvc.perform(
            put("/api/v1/linkedin/inbox/{id}/answers", 42)
                .contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsBytes(answers)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.answerText").value(answers.text()))
        .andExpect(jsonPath("$.answerVersion").value(3));
  }
}
