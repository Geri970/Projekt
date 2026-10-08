package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// Csatlakozási kérelem egy iskolához.
@JsonIgnoreProperties(ignoreUnknown = true)
public record MembershipRequest(
        Integer schoolId,
        Integer userId) {
}
