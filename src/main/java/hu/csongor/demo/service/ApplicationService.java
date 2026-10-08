package hu.csongor.demo.service;

import hu.csongor.demo.entity.Club;
import hu.csongor.demo.entity.Application;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.dto.request.ApplicationRequest;
import hu.csongor.demo.dto.request.StatusUpdateRequest;
import hu.csongor.demo.dto.response.TeacherApplicationResponse;
import hu.csongor.demo.entity.ApplicationStatus;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.ApplicationRepository;
import org.springframework.http.HttpStatus;
import hu.csongor.demo.repository.ClubRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ApplicationService {

    private static final String UNKNOWN_NAME = "Ismeretlen";

    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final ClubRepository clubRepository;

    public ApplicationService(
            ApplicationRepository applicationRepository,
            UserRepository userRepository,
            ClubRepository clubRepository) {

        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.clubRepository = clubRepository;
    }

    // Hibák: 404 (nincs ilyen felhasználó / szakkör), 403 (tiltott felhasználó), 409 (már jelentkezett / betelt)
    public Application jelentkezes(ApplicationRequest request) {

        if (request.getUserId() == null || request.getClubId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Hiányzó felhasználó vagy szakkör!");
        }

        User user = userRepository
                .findById(request.getUserId())
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!"));

        if (Boolean.TRUE.equals(user.getIsBanned())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "A felhasználó tiltva van!");
        }

        Club club = clubRepository
                .findById(request.getClubId())
                .filter(found -> !Boolean.TRUE.equals(found.getDeleted()))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, null, "Nincs ilyen szakkör!"));

        if (applicationRepository.existsByUserIdAndClubId(user.getId(), club.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Már jelentkeztél erre a szakkörre!");
        }

        if (countOccupiedSeats(club.getId()) >= club.getMaxLetszam()) {
            throw new ApiException(HttpStatus.CONFLICT, null, "A szakkör betelt!");
        }

        Application application = new Application();
        application.setUserId(user.getId());
        application.setClubId(club.getId());
        application.setStatusz(ApplicationStatus.PENDING); // a tanár dönt róla
        application.setJelentkezesDatum(LocalDateTime.now().withNano(0));

        return applicationRepository.save(application);
    }

    public List<Application>
    getAllJelentkezes() {

        return applicationRepository
                .findAll();
    }

    public Map<String, Long> getJelentkezokSzama(Integer id) {

        Map<String, Long> map = new HashMap<>();

        map.put(
                "jelentkezok",
                applicationRepository.countByClubId(id)
        );

        return map;
    }

    public List<Application> getUserJelentkezesek(Integer id) {
        return applicationRepository.findByUserId(id);
    }

    public List<Application> getSzakkorJelentkezoi(Integer id) {
        return applicationRepository.findByClubId(id);
    }

    // Hibák: 404 (nincs ilyen jelentkezés), 403 (nem a saját jelentkezése)
    // TODO: a userId-t JWT bevezetése után a tokenből kell venni, nem a kérésből.
    public void torles(Integer id, Integer userId) {

        Application application = applicationRepository
                .findById(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, null, "Nincs ilyen jelentkezés!"));

        if (!application.getUserId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Ez nem a te jelentkezésed!");
        }

        applicationRepository.delete(application);
    }

    // A tanár szakköreire érkezett jelentkezések, a legfrissebb elöl.
    // Hibák: 404 (nincs ilyen felhasználó), 403 (nem tanár)
    public List<TeacherApplicationResponse> getTeacherApplications(Integer teacherId) {

        User teacher = userRepository
                .findById(teacherId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!"));

        if (!"TANAR".equals(teacher.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Ez a lista csak tanároknak érhető el!");
        }

        List<Club> clubs = clubRepository.findByTeacherIdAndDeletedFalse(teacherId);
        List<Integer> clubIds = clubs.stream().map(Club::getId).toList();
        if (clubIds.isEmpty()) {
            return List.of();
        }

        return applicationRepository
                .findByClubIdIn(clubIds)
                .stream()
                .sorted(Comparator.comparing(Application::getJelentkezesDatum).reversed())
                .map(this::toTeacherResponse)
                .toList();
    }

    // A tanár elfogadja vagy elutasítja a jelentkezést.
    // Hibák: 400 (hibás állapot), 404 (nincs ilyen jelentkezés), 403 (nem az ő szakköre),
    // 409 (elutasított jelentkezést nem lehet visszaállítani, ha a szakkör közben betelt)
    // TODO: a teacherId-t JWT bevezetése után a tokenből kell venni.
    public TeacherApplicationResponse updateStatus(Integer id, StatusUpdateRequest request) {

        if (!ApplicationStatus.isValid(request.getStatusz())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "statusz", "Hibás állapot!");
        }

        Application application = applicationRepository
                .findById(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, null, "Nincs ilyen jelentkezés!"));

        Club club = clubRepository
                .findById(application.getClubId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, null, "Nincs ilyen szakkör!"));

        if (request.getTeacherId() == null || !request.getTeacherId().equals(club.getTeacherId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Csak a szakkör tanára döntheti el a jelentkezést!");
        }

        boolean wasRejected = ApplicationStatus.REJECTED.equals(application.getStatusz());
        boolean willTakeSeat = !ApplicationStatus.REJECTED.equals(request.getStatusz());
        if (wasRejected && willTakeSeat && countOccupiedSeats(club.getId()) >= club.getMaxLetszam()) {
            throw new ApiException(HttpStatus.CONFLICT, null, "A szakkör betelt, a jelentkezés nem állítható vissza!");
        }

        application.setStatusz(request.getStatusz());
        return toTeacherResponse(applicationRepository.save(application));
    }

    // A foglalt helyek száma: az elutasított jelentkezés nem foglal helyet
    private long countOccupiedSeats(Integer clubId) {
        return applicationRepository.countByClubIdAndStatuszNot(clubId, ApplicationStatus.REJECTED);
    }

    private TeacherApplicationResponse toTeacherResponse(Application application) {

        User student = userRepository.findById(application.getUserId()).orElse(null);
        Club club = clubRepository.findById(application.getClubId()).orElse(null);

        return new TeacherApplicationResponse(
                application.getId(),
                application.getClubId(),
                club != null ? club.getName() : UNKNOWN_NAME,
                application.getUserId(),
                student != null ? student.getName() : UNKNOWN_NAME,
                student != null ? student.getEmail() : "",
                application.getStatusz(),
                application.getJelentkezesDatum());
    }
}