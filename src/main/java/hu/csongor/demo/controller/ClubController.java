package hu.csongor.demo.controller;

import hu.csongor.demo.security.AccessPolicy;
import hu.csongor.demo.security.AuthUser;
import hu.csongor.demo.entity.*;
import hu.csongor.demo.dto.request.ClubRequest;
import hu.csongor.demo.dto.response.ClubResponse;
import hu.csongor.demo.dto.response.ApplicationResponse;
import hu.csongor.demo.service.ClubService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/szakkor")
public class ClubController {

    private final ClubService clubService;

    public ClubController(
            ClubService clubService) {

        this.clubService = clubService;
    }



    @GetMapping
    public List<ClubResponse> getAllSzakkorok() {

        return clubService.getAllSzakkorok();
    }
    @GetMapping("/{id}")
    public ClubResponse getSzakkor(
            @PathVariable Integer id) {

        return clubService.getSzakkor(id);
    }
    // Új szakkör (tanár). Siker: 201 + a szakkör. Hiba: 400 (field + message), 403, 404, 409 (foglalt név)
    @PostMapping
    public ResponseEntity<ClubResponse> createSzakkor(
            AuthUser me,
            @RequestBody ClubRequest request) {
        AccessPolicy.requireSelf(me, request.getTeacherId());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(clubService.createSzakkor(request));
    }

    // A tanár szakkörei a foglalt helyek számával. Hiba: 404 (nincs ilyen felhasználó), 403 (nem tanár)
    @GetMapping("/teacher/{id}")
    public List<ClubResponse> getTeacherSzakkorok(
            @PathVariable Integer id) {

        return clubService.getTeacherSzakkorok(id);
    }
    @GetMapping("/school/{id}")
    public List<Club> getSchoolSzakkorok(
            @PathVariable Integer id) {

        return clubService.getSchoolSzakkorok(id);
    }
    @GetMapping("/{id}/applicants")
    public List<ApplicationResponse> getJelentkezok(
            AuthUser me,
            @PathVariable Integer id) {
        AccessPolicy.requireTeacherOrAdmin(me);

        return clubService.getJelentkezok(id);
    }
    // Törlés (csak a szakkör tanára). Siker: 204. Hiba: 403, 404
    @DeleteMapping("/{id}/del")
    public ResponseEntity<Void> torles(
            AuthUser me,
            @PathVariable Integer id,
            @RequestParam Integer teacherId) {
        AccessPolicy.requireSelf(me, teacherId);

        clubService.torles(id, teacherId);
        return ResponseEntity.noContent().build();
    }

    // Módosítás (csak a szakkör tanára). Siker: 200 + a szakkör. Hiba: 400, 403, 404, 409
    @PutMapping("/{id}/update")
    public ClubResponse updateSzakkor(
            AuthUser me,
            @PathVariable Integer id,
            @RequestBody ClubRequest request) {
        AccessPolicy.requireSelf(me, request.getTeacherId());

        return clubService.updateSzakkor(id, request);
    }
}
