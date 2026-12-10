package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// A meghívó elfogadása: ki csatlakozik (JWT híján a kliens szava).
@JsonIgnoreProperties(ignoreUnknown = true)
public record InviteAcceptRequest(Integer userId) {
}

