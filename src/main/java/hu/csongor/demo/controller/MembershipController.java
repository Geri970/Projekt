package hu.csongor.demo.controller;

import hu.csongor.demo.security.AccessPolicy;
import hu.csongor.demo.security.AuthUser;
import hu.csongor.demo.dto.request.MembershipRequest;
import hu.csongor.demo.dto.response.MembershipResponse;
import hu.csongor.demo.service.MembershipService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Az iskolai csatlakozás végpontjai: kérelem küldése, saját kapcsolatok, visszavonás, az iskola tanárainak döntése.
// Hibák JSON-ban: { field, message }. A felhasználó azonosítója JWT híján a kliens szava.
@RestController
@RequestMapping("/api/membership")
public class MembershipController {

    private final MembershipService membershipService;

    public MembershipController(MembershipService membershipService) {
        this.membershipService = membershipService;
    }

    // Csatlakozási kérelem. Siker: 201 + a kérelem. Hiba: 400 / 403 / 404 / 409
    @PostMapping
    public ResponseEntity<MembershipResponse> requestToJoin(AuthUser me, @RequestBody MembershipRequest request) {
        AccessPolicy.requireSelf(me, request.userId());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(membershipService.requestToJoin(request));
    }

    // A felhasználó iskolai kapcsolatai (kérelmek és tagság), a legújabb elöl
    @GetMapping("/user/{userId}")
    public List<MembershipResponse> getUserMemberships(AuthUser me, @PathVariable Integer userId) {
        AccessPolicy.requireSelf(me, userId);

        return membershipService.getUserMemberships(userId);
    }

    // A saját függő kérelem visszavonása. Siker: 204. Hiba: 403 / 404 / 409
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelRequest(AuthUser me, @PathVariable Integer id, @RequestParam Integer userId) {
        AccessPolicy.requireSelf(me, userId);

        membershipService.cancelRequest(id, userId);
        return ResponseEntity.noContent().build();
    }

    // Kilépés az iskolából. Siker: 204. Hiba: 403 (alapító) / 404
    @DeleteMapping("/leave")
    public ResponseEntity<Void> leave(AuthUser me, @RequestParam Integer userId) {
        AccessPolicy.requireSelf(me, userId);

        membershipService.leave(userId);
        return ResponseEntity.noContent().build();
    }

    // Az iskola függő kérelmei (az iskola tanárainak). Hiba: 403 / 404
    @GetMapping("/school/{schoolId}")
    public List<MembershipResponse> getPendingRequests(AuthUser me, @PathVariable Integer schoolId, @RequestParam Integer actorId) {
        AccessPolicy.requireSelf(me, actorId);

        return membershipService.getPendingRequests(schoolId, actorId);
    }

    @PutMapping("/{id}/approve")
    public MembershipResponse approve(AuthUser me, @PathVariable Integer id, @RequestParam Integer actorId) {
        AccessPolicy.requireSelf(me, actorId);

        return membershipService.decide(id, actorId, true);
    }

    @PutMapping("/{id}/reject")
    public MembershipResponse reject(AuthUser me, @PathVariable Integer id, @RequestParam Integer actorId) {
        AccessPolicy.requireSelf(me, actorId);

        return membershipService.decide(id, actorId, false);
    }
}
