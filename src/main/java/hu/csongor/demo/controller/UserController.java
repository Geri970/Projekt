package hu.csongor.demo.controller;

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
            @RequestParam Integer actorId) {

        return userService.getUsers(actorId);
    }

    @GetMapping("/stats")
    public Map<String, Object> getStats() {
        return userService.getStats();
    }

    @PutMapping("/{id}/tiltas")
    public UserResponse tiltas(
            @PathVariable Integer id,
            @RequestParam Integer actorId) {

        return userService.tiltas(id, actorId);
    }

    @PutMapping("/{id}/feloldas")
    public UserResponse feloldas(
            @PathVariable Integer id,
            @RequestParam Integer actorId) {

        return userService.feloldas(id, actorId);
    }

    @PutMapping("/{id}/tanar")
    public UserResponse tanar(
            @PathVariable Integer id,
            @RequestParam Integer actorId) {

        return userService.tanarraTesz(id, actorId);
    }

    @PutMapping("/{id}/diak")
    public UserResponse diak(
            @PathVariable Integer id,
            @RequestParam Integer actorId) {

        return userService.diakkaTesz(id, actorId);
    }

    // Siker: 204 (a törlés "soft delete")
    @DeleteMapping("/{id}/delete")
    public ResponseEntity<Void> torles(
            @PathVariable Integer id,
            @RequestParam Integer actorId) {

        userService.torles(id, actorId);
        return ResponseEntity.noContent().build();
    }
}
