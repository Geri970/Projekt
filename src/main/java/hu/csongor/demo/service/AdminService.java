package hu.csongor.demo.service;

import hu.csongor.demo.dto.response.AdminStatsResponse;
import hu.csongor.demo.dto.response.AuditLogResponse;
import hu.csongor.demo.dto.response.SchoolResponse;
import hu.csongor.demo.entity.SchoolStatus;
import hu.csongor.demo.repository.ClubRepository;
import hu.csongor.demo.repository.SchoolRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

// Az admin dashboard adatai. Csak admin kérheti.
@Service
public class AdminService {

    private final SchoolAccess access;
    private final SchoolService schoolService;
    private final SchoolRepository schoolRepository;
    private final UserRepository userRepository;
    private final ClubRepository clubRepository;
    private final AuditService audit;

    public AdminService(
            SchoolAccess access,
            SchoolService schoolService,
            SchoolRepository schoolRepository,
            UserRepository userRepository,
            ClubRepository clubRepository,
            AuditService audit) {

        this.access = access;
        this.schoolService = schoolService;
        this.schoolRepository = schoolRepository;
        this.userRepository = userRepository;
        this.clubRepository = clubRepository;
        this.audit = audit;
    }

    // Hibák: 403 (nem admin), 404
    public AdminStatsResponse getStats(Integer actorId) {

        access.requireAdmin(actorId);

        List<SchoolResponse> approved = schoolService.getSchoolsByStatus(SchoolStatus.APPROVED);
        List<SchoolResponse> withoutTeacher = approved.stream()
                .filter(school -> school.tanarokSzama() == 0)
                .toList();

        return new AdminStatsResponse(
                schoolRepository.findByStatuszIgnoreCaseAndIsDeletedFalse(SchoolStatus.PENDING).size(),
                approved.size(),
                userRepository.findByIsDeleted(false).size(),
                clubRepository.findByDeletedFalse().size(),
                withoutTeacher);
    }

    // Az aktív és a felfüggesztett iskolák (számlálókkal), az Iskolák oldalnak. Hibák: 403 (nem admin), 404
    public List<SchoolResponse> getSchools(Integer actorId) {

        access.requireAdmin(actorId);

        List<SchoolResponse> schools = new ArrayList<>(schoolService.getSchoolsByStatus(SchoolStatus.APPROVED));
        schools.addAll(schoolService.getSchoolsByStatus(SchoolStatus.SUSPENDED));
        return schools;
    }

    // A napló legutóbbi bejegyzései (legfeljebb 500), a legújabb elöl. Hibák: 403 (nem admin), 404
    public List<AuditLogResponse> getLog(Integer actorId) {

        access.requireAdmin(actorId);
        return audit.getLatest();
    }
}
