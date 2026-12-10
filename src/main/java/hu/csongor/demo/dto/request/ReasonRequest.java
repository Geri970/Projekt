package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// Egy admin művelet indoka (felfüggesztés, tiltás, rangmegvonás). A napló rögzíti.
@JsonIgnoreProperties(ignoreUnknown = true)
public record ReasonRequest(String reason) {
}
