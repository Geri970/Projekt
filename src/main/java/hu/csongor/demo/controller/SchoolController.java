package hu.csongor.demo.controller;

import hu.csongor.demo.security.AccessPolicy;
import hu.csongor.demo.security.AuthUser;
import hu.csongor.demo.dto.request.ReasonRequest;
import hu.csongor.demo.dto.request.SchoolCreateRequest;
import hu.csongor.demo.dto.request.SchoolRejectRequest;
import hu.csongor.demo.dto.response.SchoolRequestResponse;
import hu.csongor.demo.dto.response.SchoolResponse;
import hu.csongor.demo.entity.SchoolStatus;
import hu.csongor.demo.service.DocumentDownload;
import hu.csongor.demo.service.SchoolRequestService;
import hu.csongor.demo.service.SchoolService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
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
            AuthUser me,
            @RequestPart("data") SchoolCreateRequest request,
            @RequestPart("document") MultipartFile document) {
        AccessPolicy.requireSelf(me, request.founderId());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(requestService.createRequest(request, document));
    }

    // A felhasználó saját alapítási kérelmei, a legújabb elöl
    @GetMapping("/founder/{userId}")
    public List<SchoolRequestResponse> getFounderRequests(AuthUser me, @PathVariable Integer userId) {
        AccessPolicy.requireSelf(me, userId);

        return requestService.getFounderRequests(userId);
    }

    // Az összes alapítási kérelem teljes adatokkal (csak admin, actorId). Hiba: 403 / 404
    @GetMapping("/requests")
    public List<SchoolRequestResponse> getAllRequests(AuthUser me, @RequestParam Integer actorId) {
        AccessPolicy.requireAdminActing(me, actorId);

        return requestService.getAllRequests(actorId);
    }

    // Az igazoló dokumentum (csak admin). A böngésző megnyitja, nem futtatja: a típus rögzített, és nosniff van beállítva.
    @GetMapping("/request/{id}/document")
    public ResponseEntity<byte[]> getDocument(AuthUser me, @PathVariable Integer id, @RequestParam Integer actorId) {
        AccessPolicy.requireAdminActing(me, actorId);

        DocumentDownload document = requestService.getDocument(id, actorId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(document.contentType()))
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(document.fileName()).build().toString())
                .body(document.content());
    }

    // A saját, függő kérelem visszavonása. Siker: 204. Hiba: 403 / 404 / 409
    @DeleteMapping("/request/{id}")
    public ResponseEntity<Void> withdrawRequest(AuthUser me, @PathVariable Integer id, @RequestParam Integer founderId) {
        AccessPolicy.requireSelf(me, founderId);

        requestService.withdraw(id, founderId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public List<SchoolResponse> getAllSchools(AuthUser me) {
        AccessPolicy.requireAdmin(me);

        return schoolService.getAllSchools();
    }

    @GetMapping("/PENDING")
    public List<SchoolResponse> getAllSchoolsPending(AuthUser me) {
        AccessPolicy.requireAdmin(me);

        return schoolService.getSchoolsByStatus(SchoolStatus.PENDING);
    }

    @GetMapping("/APPROVED")
    public List<SchoolResponse> getAllSchoolsApproved() {
        return schoolService.getSchoolsByStatus(SchoolStatus.APPROVED);
    }

    @GetMapping("/REJECTED")
    public List<SchoolResponse> getAllSchoolsRejected(AuthUser me) {
        AccessPolicy.requireAdmin(me);

        return schoolService.getSchoolsByStatus(SchoolStatus.REJECTED);
    }

    // Az admin elbírálja a kérelmet. Hiba: 403 (nem admin), 404, 409 (már elbírálva)
    @PutMapping("/{id}/approve")
    public String approveSchool(AuthUser me, @PathVariable Integer id, @RequestParam Integer actorId) {
        AccessPolicy.requireAdminActing(me, actorId);

        return schoolService.approveSchool(id, actorId);
    }

    // Törzs: { "reason": "..." } – az indok kötelező (400, field = reason)
    @PutMapping("/{id}/reject")
    public String rejectSchool(
            AuthUser me,
            @PathVariable Integer id,
            @RequestParam Integer actorId,
            @RequestBody SchoolRejectRequest request) {
        AccessPolicy.requireAdminActing(me, actorId);

        return schoolService.rejectSchool(id, actorId, request.reason());
    }

    // Az admin felfüggeszti az aktív iskolát. Törzs: { "reason": "..." } (kötelező, 400 field = reason). Hiba: 403 / 404 / 409
    @PutMapping("/{id}/suspend")
    public String suspendSchool(
            AuthUser me,
            @PathVariable Integer id,
            @RequestParam Integer actorId,
            @RequestBody ReasonRequest request) {
        AccessPolicy.requireAdminActing(me, actorId);

        return schoolService.suspendSchool(id, actorId, request.reason());
    }

    // A felfüggesztés feloldása (admin). Hiba: 403 / 404 / 409
    @PutMapping("/{id}/unsuspend")
    public String unsuspendSchool(AuthUser me, @PathVariable Integer id, @RequestParam Integer actorId) {
        AccessPolicy.requireAdminActing(me, actorId);

        return schoolService.unsuspendSchool(id, actorId);
    }

    // Csak admin (actorId). Hiba: 403 / 404
    @DeleteMapping("/{id}")
    public String torles(AuthUser me, @PathVariable Integer id, @RequestParam Integer actorId) {
        AccessPolicy.requireAdminActing(me, actorId);

        return schoolService.torles(id, actorId);
    }
}
