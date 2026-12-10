package hu.csongor.demo.controller;

import hu.csongor.demo.security.AccessPolicy;
import hu.csongor.demo.security.AuthUser;
import hu.csongor.demo.dto.request.ApplicationRequest;
import hu.csongor.demo.dto.request.StatusUpdateRequest;
import hu.csongor.demo.dto.response.TeacherApplicationResponse;
import hu.csongor.demo.entity.Application;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import hu.csongor.demo.service.ApplicationService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
//catchek kivezetve
@RestController
@RequestMapping("/api/jelentkezes")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping
    public ResponseEntity<Application> jelentkezes(AuthUser me, @RequestBody ApplicationRequest request) {
        AccessPolicy.requireSelf(me, request.getUserId());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(applicationService.jelentkezes(request));
    }

    @GetMapping
    public List<Application> getAllJelentkezes(AuthUser me) {
        AccessPolicy.requireAdmin(me);

        return applicationService.getAllJelentkezes();
    }

    @GetMapping("/szakkor/{id}/db")
    public Map<String, Long> getJelentkezokSzama(@PathVariable Integer id) {
        return applicationService.getJelentkezokSzama(id);
    }

    @GetMapping("/user/{id}")
    public List<Application> getUserJelentkezesek(AuthUser me, @PathVariable Integer id) {
        AccessPolicy.requireSelfOrStaff(me, id);

        return applicationService.getUserJelentkezesek(id);
    }

    @GetMapping("/szakkor/{id}")
    public List<Application> getSzakkorJelentkezoi(AuthUser me, @PathVariable Integer id) {
        AccessPolicy.requireTeacherOrAdmin(me);

        return applicationService.getSzakkorJelentkezoi(id);
    }

    // A tanár szakköreire érkezett jelentkezések (a tanári oldal listája)
    // Hiba: 404 (nincs ilyen felhasználó), 403 (nem tanár)
    @GetMapping("/teacher/{teacherId}")
    public List<TeacherApplicationResponse> getTeacherApplications(AuthUser me, @PathVariable Integer teacherId) {
        AccessPolicy.requireSelf(me, teacherId);

        return applicationService.getTeacherApplications(teacherId);
    }

    // A tanár elfogadja / elutasítja a jelentkezést. Siker: 200 + a frissített jelentkezés
    // Hiba: 400 (hibás állapot), 403 (nem az ő szakköre), 404, 409 (betelt) JSON-nal: { field, message }
    @PutMapping("/{id}/status")
    public TeacherApplicationResponse updateStatus(
            AuthUser me,
            @PathVariable Integer id,
            @RequestBody StatusUpdateRequest request) {
        AccessPolicy.requireSelf(me, request.getTeacherId());

        return applicationService.updateStatus(id, request);
    }

    // Siker: 204 No Content. Hiba: 404 vagy 403, JSON-nal: { field, message }
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> torles(
            AuthUser me,
            @PathVariable Integer id,
            @RequestParam("userId") Integer userId) {
        AccessPolicy.requireSelf(me, userId);

        applicationService.torles(id, userId);
        return ResponseEntity.noContent().build();
    }
}
