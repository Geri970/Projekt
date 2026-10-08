package hu.csongor.demo.controller;

import hu.csongor.demo.dto.request.SchoolCreateRequest;
import hu.csongor.demo.dto.request.SchoolRejectRequest;
import hu.csongor.demo.dto.response.SchoolRequestResponse;
import hu.csongor.demo.dto.response.SchoolResponse;
import hu.csongor.demo.entity.SchoolStatus;
import hu.csongor.demo.service.SchoolRequestService;
import hu.csongor.demo.service.SchoolService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

// Az iskolák végpontjai. Hibák JSON-ban: { field, message }.
@RestController
@RequestMapping("/api/school")
public class SchoolController {

    private final SchoolService schoolService;
    private final SchoolRequestService requestService;

    public SchoolController(
            SchoolService schoolService,
            SchoolRequestService requestService) {

        this.schoolService = schoolService;
        this.requestService = requestService;
    }

    // Iskola alapítási kérelem (diák), multipart: "data" = JSON (SchoolCreateRequest), "document" = az igazoló fájl.
    // Siker: 201 + a kérelem. Hiba: 400 / 403 / 404 / 409
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<SchoolRequestResponse> createSchool(
            @RequestPart("data") SchoolCreateRequest request,
            @RequestPart("document") MultipartFile document) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(requestService.createRequest(request, document));
    }

    // A felhasználó saját alapítási kérelmei, a legújabb elöl
    @GetMapping("/founder/{userId}")
    public List<SchoolRequestResponse> getFounderRequests(@PathVariable Integer userId) {
        return requestService.getFounderRequests(userId);
    }

    // A saját, függő kérelem visszavonása. Siker: 204. Hiba: 403 / 404 / 409
    @DeleteMapping("/request/{id}")
    public ResponseEntity<Void> withdrawRequest(@PathVariable Integer id, @RequestParam Integer founderId) {
        requestService.withdraw(id, founderId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public List<SchoolResponse> getAllSchools() {
        return schoolService.getAllSchools();
    }

    @GetMapping("/PENDING")
    public List<SchoolResponse> getAllSchoolsPending() {
        return schoolService.getSchoolsByStatus(SchoolStatus.PENDING);
    }

    @GetMapping("/APPROVED")
    public List<SchoolResponse> getAllSchoolsApproved() {
        return schoolService.getSchoolsByStatus(SchoolStatus.APPROVED);
    }

    @GetMapping("/REJECTED")
    public List<SchoolResponse> getAllSchoolsRejected() {
        return schoolService.getSchoolsByStatus(SchoolStatus.REJECTED);
    }

    // Az admin elbírálja a kérelmet. Hiba: 403 (nem admin), 404, 409 (már elbírálva)
    @PutMapping("/{id}/approve")
    public String approveSchool(@PathVariable Integer id, @RequestParam Integer actorId) {
        return schoolService.approveSchool(id, actorId);
    }

    // Törzs: { "reason": "..." } – az indok kötelező (400, field = reason)
    @PutMapping("/{id}/reject")
    public String rejectSchool(
            @PathVariable Integer id,
            @RequestParam Integer actorId,
            @RequestBody SchoolRejectRequest request) {

        return schoolService.rejectSchool(id, actorId, request.reason());
    }

    // Csak admin (actorId). Hiba: 403 / 404
    @DeleteMapping("/{id}")
    public String torles(@PathVariable Integer id, @RequestParam Integer actorId) {
        return schoolService.torles(id, actorId);
    }
}

