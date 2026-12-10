package hu.csongor.demo.controller;

import hu.csongor.demo.security.AccessPolicy;
import hu.csongor.demo.security.AuthUser;
import hu.csongor.demo.dto.request.ReasonRequest;
import hu.csongor.demo.dto.response.UserResponse;
import hu.csongor.demo.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

// A tanári felhasználókezelés végpontjai. Az actorId a műveletet végző tanár azonosítója.
// Hibák: 403 (nem tanár / admin fiókja), 404, 400 (saját fiók, rossz szerepkör), 409 (a tanárnak vannak szakkörei)
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(
            UserService userService) {

        this.userService = userService;
    }

    @GetMapping
    public List<UserResponse> getUsers(
            AuthUser me,
            @RequestParam Integer actorId) {
        AccessPolicy.requireSelf(me, actorId);

        return userService.getUsers(actorId);
    }

    @GetMapping("/stats")
    public Map<String, Object> getStats() {
        return userService.getStats();
    }

    // Törzs (elhagyható): { "reason": "..." }. Az admin tiltásához kötelező (400, field = reason), a tanárnál nem.
    @PutMapping("/{id}/tiltas")
    public UserResponse tiltas(
            AuthUser me,
            @PathVariable Integer id,
            @RequestParam Integer actorId,
            @RequestBody(required = false) ReasonRequest request) {
        AccessPolicy.requireSelf(me, actorId);

        return userService.tiltas(id, actorId, reasonOf(request));
    }

    @PutMapping("/{id}/feloldas")
    public UserResponse feloldas(
            AuthUser me,
            @PathVariable Integer id,
            @RequestParam Integer actorId) {
        AccessPolicy.requireSelf(me, actorId);

        return userService.feloldas(id, actorId);
    }

    @PutMapping("/{id}/tanar")
    public UserResponse tanar(
            AuthUser me,
            @PathVariable Integer id,
            @RequestParam Integer actorId) {
        AccessPolicy.requireSelf(me, actorId);

        return userService.tanarraTesz(id, actorId);
    }

    // Törzs (elhagyható): { "reason": "..." }. Az admin rangmegvonásához kötelező (400, field = reason), a tanárnál nem.
    @PutMapping("/{id}/diak")
    public UserResponse diak(
            AuthUser me,
            @PathVariable Integer id,
            @RequestParam Integer actorId,
            @RequestBody(required = false) ReasonRequest request) {
        AccessPolicy.requireSelf(me, actorId);

        return userService.diakkaTesz(id, actorId, reasonOf(request));
    }

    // Siker: 204 (a törlés "soft delete")
    @DeleteMapping("/{id}/delete")
    public ResponseEntity<Void> torles(
            AuthUser me,
            @PathVariable Integer id,
            @RequestParam Integer actorId) {
        AccessPolicy.requireSelf(me, actorId);

        userService.torles(id, actorId);
        return ResponseEntity.noContent().build();
    }

    private String reasonOf(ReasonRequest request) {
        return request == null ? null : request.reason();
    }
}
