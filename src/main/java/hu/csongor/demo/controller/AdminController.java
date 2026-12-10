package hu.csongor.demo.controller;

import hu.csongor.demo.security.AccessPolicy;
import hu.csongor.demo.security.AuthUser;
import hu.csongor.demo.dto.response.AdminStatsResponse;
import hu.csongor.demo.dto.response.AuditLogResponse;
import hu.csongor.demo.dto.response.SchoolResponse;
import hu.csongor.demo.service.AdminService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Az admin felület közös adatai.catchek kivezetve Az actorId az admin azonosítója (JWT híján a kliens szava).
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    // Hiba: 403 (nem admin), 404
    @GetMapping("/stats")
    public AdminStatsResponse getStats(AuthUser me, @RequestParam Integer actorId) {
        AccessPolicy.requireAdminActing(me, actorId);

        return adminService.getStats(actorId);
    }

    // Az aktív és a felfüggesztett iskolák. Hiba: 403 (nem admin), 404
    @GetMapping("/schools")
    public List<SchoolResponse> getSchools(AuthUser me, @RequestParam Integer actorId) {
        AccessPolicy.requireAdminActing(me, actorId);

        return adminService.getSchools(actorId);
    }

    // A napló legutóbbi 500 bejegyzése, a legújabb elöl. Hiba: 403 (nem admin), 404
    @GetMapping("/log")
    public List<AuditLogResponse> getLog(AuthUser me, @RequestParam Integer actorId) {
        AccessPolicy.requireAdminActing(me, actorId);

        return adminService.getLog(actorId);
    }
}
