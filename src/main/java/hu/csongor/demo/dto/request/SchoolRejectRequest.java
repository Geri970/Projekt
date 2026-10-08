package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// Az admin elutasításának indoka (a kérelmező ezt látja).
@JsonIgnoreProperties(ignoreUnknown = true)
public record SchoolRejectRequest(String reason) {
}
