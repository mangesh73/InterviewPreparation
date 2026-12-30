package com.interviewprep;

import com.interviewprep.shared.LocalUser;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Profile;

@SpringBootApplication
public class Hub {
  public static void main(String[] args) {
    SpringApplication.run(Hub.class, args);
  }

  @Bean
  @Profile("!prod & (local | test)")
  LocalUser user() {
    return new LocalUser(1);
  }
}
