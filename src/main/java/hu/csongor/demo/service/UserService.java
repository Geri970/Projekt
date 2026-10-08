package hu.csongor.demo.service;

import hu.csongor.demo.dto.response.UserResponse;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.ClubRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class UserService {

    private static final String STUDENT = "DIAK";
    private static final String TEACHER = "TANAR";
    private static final String ADMIN = "SUPERADMIN";

    private final UserRepository userRepository;
    private final ClubRepository clubRepository;

    public UserService(
            UserRepository userRepository,
            ClubRepository clubRepository) {

        this.userRepository = userRepository;
        this.clubRepository = clubRepository;
    }

    // --- Lista (csak tanár / admin kérheti) ---

    public List<UserResponse> getUsers(Integer actorId) {

        requireManager(actorId);

        return userRepository
                .findByIsDeleted(false)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // --- Műveletek: mindegyiknél az actorId a műveletet végző tanár ---

    public UserResponse tiltas(Integer id, Integer actorId) {

        User user = findManageableUser(id, actorId);
        user.setIsBanned(true);
        return save(user);
    }

    public UserResponse feloldas(Integer id, Integer actorId) {

        User user = findManageableUser(id, actorId);
        user.setIsBanned(false);
        return save(user);
    }

    public UserResponse tanarraTesz(Integer id, Integer actorId) {

        User user = findManageableUser(id, actorId);

        if (!STUDENT.equals(user.getRole())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Csak diákot lehet tanárrá tenni!");
        }
        user.setRole(TEACHER);
        return save(user);
    }

    public UserResponse diakkaTesz(Integer id, Integer actorId) {

        User user = findManageableUser(id, actorId);

        if (!TEACHER.equals(user.getRole())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Csak tanárt lehet diákká tenni!");
        }
        requireNoClubs(user);
        user.setRole(STUDENT);
        return save(user);
    }

    public void torles(Integer id, Integer actorId) {

        User user = findManageableUser(id, actorId);

        requireNoClubs(user);
        user.setIsDeleted(true);
        user.setDeletedAt(LocalDateTime.now().withNano(0));
        userRepository.save(user);
    }

    public Map<String, Object> getStats() {

        Map<String, Object> stats = new HashMap<>();

        stats.put("osszes", userRepository.count());
        stats.put("diakok", userRepository.countByRole(STUDENT));
        stats.put("tanarok", userRepository.countByRole(TEACHER));
        stats.put("tiltott", userRepository.countByIsBanned(true));

        return stats;
    }

    // --- Közös ellenőrzések ---

    // Csak tanár vagy admin kezelhet felhasználókat
    private User requireManager(Integer actorId) {

        User actor = userRepository
                .findById(actorId == null ? -1 : actorId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!"));

        if (!TEACHER.equals(actor.getRole()) && !ADMIN.equals(actor.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Ehhez a művelethez tanári jogosultság kell!");
        }
        return actor;
    }

    // A kezelhető felhasználó: létezik, nem a művelet végzője, és admint csak admin módosíthat
    private User findManageableUser(Integer id, Integer actorId) {

        User actor = requireManager(actorId);

        if (actor.getId().equals(id)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Saját magadon nem hajthatod végre ezt a műveletet!");
        }

        User user = userRepository
                .findById(id)
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Felhasználó nem található!"));

        if (ADMIN.equals(user.getRole()) && !ADMIN.equals(actor.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Admin fiókját csak admin módosíthatja!");
        }
        return user;
    }

    // A szakkörrel rendelkező tanár nem válhat diákká és nem törölhető (a szakkörei árván maradnának)
    private void requireNoClubs(User user) {

        if (!clubRepository.findByTeacherIdAndDeletedFalse(user.getId()).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, null, "A tanárnak még vannak szakkörei, előbb töröld őket!");
        }
    }

    private UserResponse save(User user) {

        user.setUpdatedAt(LocalDateTime.now().withNano(0));
        return toResponse(userRepository.save(user));
    }

    private UserResponse toResponse(User user) {

        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                Boolean.TRUE.equals(user.getIsBanned()),
                user.getCreatedAt());
    }
}
