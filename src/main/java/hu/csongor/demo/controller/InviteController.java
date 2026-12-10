package hu.csongor.demo.controller;

import hu.csongor.demo.security.AccessPolicy;
import hu.csongor.demo.security.AuthUser;
import hu.csongor.demo.dto.request.InviteAcceptRequest;
import hu.csongor.demo.dto.response.InvitePreviewResponse;
import hu.csongor.demo.dto.response.InviteResponse;
import hu.csongor.demo.service.InviteService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// Az iskola meghívó linkje. Az /school/{id} végpontok az iskola tanárainak szólnak (actorId a kliens szava, JWT híján),
// a /{code} végpontok a meghívott diáknak. Hibák JSON-ban: { field, message }.
@RestController
@RequestMapping("/api/invite")
public class InviteController {

    private final InviteService inviteService;

    public InviteController(InviteService inviteService) {
        this.inviteService = inviteService;
    }

    // Az iskola érvényes meghívója. Hiba: 403 / 404 (nincs érvényes meghívó)
    @GetMapping("/school/{schoolId}")
    public InviteResponse getCurrent(AuthUser me, @PathVariable Integer schoolId, @RequestParam Integer actorId) {
        AccessPolicy.requireSelf(me, actorId);

        return inviteService.getCurrent(schoolId, actorId);
    }

    // Új meghívó (a régi érvénytelen lesz). Siker: 201
    @PostMapping("/school/{schoolId}")
    public ResponseEntity<InviteResponse> create(AuthUser me, @PathVariable Integer schoolId, @RequestParam Integer actorId) {
        AccessPolicy.requireSelf(me, actorId);

        return ResponseEntity.status(HttpStatus.CREATED).body(inviteService.create(schoolId, actorId));
    }

    // A meghívó visszavonása. Siker: 204
    @DeleteMapping("/school/{schoolId}")
    public ResponseEntity<Void> revoke(AuthUser me, @PathVariable Integer schoolId, @RequestParam Integer actorId) {
        AccessPolicy.requireSelf(me, actorId);

        inviteService.revoke(schoolId, actorId);
        return ResponseEntity.noContent().build();
    }

    // A fogadó oldal nyilvános adatai. Hiba: 404 (érvénytelen / lejárt)
    @GetMapping("/{code}")
    public InvitePreviewResponse preview(@PathVariable String code) {
        return inviteService.preview(code);
    }

    // Csatlakozás a meghívóval. Siker: 204. Hiba: 403 / 404 / 409
    @PostMapping("/{code}/accept")
    public ResponseEntity<Void> accept(AuthUser me, @PathVariable String code, @RequestBody InviteAcceptRequest request) {
        AccessPolicy.requireSelf(me, request.userId());

        inviteService.accept(code, request);
        return ResponseEntity.noContent().build();
    }
}
