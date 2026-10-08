package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.ClubRequest;
import hu.csongor.demo.dto.response.ApplicationResponse;
import hu.csongor.demo.dto.response.ClubResponse;
import hu.csongor.demo.entity.*;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;


import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
@Service
public class ClubService {

    private final ClubRepository clubRepository;
    private final ApplicationRepository applicationRepository;
    private final RatingRepository ratingRepository;
    private final UserRepository userRepository;
    private final SchoolResolver schoolResolver;

    public ClubService(
            ClubRepository clubRepository,
            ApplicationRepository applicationRepository,
            UserRepository userRepository,
            RatingRepository ratingRepository,
            SchoolResolver schoolResolver) {

        this.clubRepository = clubRepository;
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.ratingRepository = ratingRepository;
        this.schoolResolver = schoolResolver;
    }
    // --- Szakkör létrehozása, módosítása, törlése (tanári oldal) ---

    private static final int MAX_NAME_LENGTH = 100;
    private static final int MAX_DESCRIPTION_LENGTH = 255;
    private static final int MAX_TIME_LENGTH = 50;
    private static final int MAX_PLACE_LENGTH = 100;
    private static final int MAX_CAPACITY = 500;
    private static final List<String> CATEGORIES = List.of("SZAKKOR", "SPORT");

    public ClubResponse createSzakkor(ClubRequest request) {

        validate(request);
        requireTeacher(request.getTeacherId(), "Csak tanár hozhat létre szakkört!");

        String name = request.getName().trim();
        if (clubRepository.existsByNameAndDeletedFalse(name)) {
            throw new ApiException(HttpStatus.CONFLICT, "name", "Már létezik ilyen nevű szakkör!");
        }

        Club club = new Club();
        club.setSchoolId(schoolResolver.resolve(request.getSchoolId(), request.getTeacherId(), () -> clubRepository
                .findByTeacherIdAndDeletedFalse(request.getTeacherId())
                .stream()
                .map(Club::getSchoolId)
                .filter(Objects::nonNull)
                .findFirst()));
        club.setTeacherId(request.getTeacherId());
        club.setCreatedAt(LocalDateTime.now().withNano(0));
        club.setDeleted(false);
        applyDetails(club, request);

        return toResponse(clubRepository.save(club));
    }

    public ClubResponse updateSzakkor(Integer id, ClubRequest request) {

        validate(request);
        Club club = findOwnClub(id, request.getTeacherId(), "Csak a szakkör tanára módosíthatja!");

        String name = request.getName().trim();
        if (clubRepository.existsByNameAndDeletedFalseAndIdNot(name, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "name", "Már létezik ilyen nevű szakkör!");
        }

        long occupiedSeats = applicationRepository
                .countByClubIdAndStatuszNot(id, ApplicationStatus.REJECTED);
        if (request.getMaxLetszam() < occupiedSeats) {
            throw new ApiException(HttpStatus.CONFLICT, "maxLetszam",
                    "A létszám nem lehet kevesebb a jelenlegi jelentkezők számánál (" + occupiedSeats + ")!");
        }

        applyDetails(club, request);

        return toResponse(clubRepository.save(club));
    }

    public void torles(Integer id, Integer teacherId) {

        Club club = findOwnClub(id, teacherId, "Csak a szakkör tanára törölheti!");

        club.setDeleted(true);
        club.setDeletedAt(LocalDateTime.now().withNano(0));
        clubRepository.save(club);
    }

    // A tanár szakkörei a foglalt helyekkel együtt (a tanári lista ezt használja)
    public List<ClubResponse> getTeacherSzakkorok(Integer teacherId) {

        requireTeacher(teacherId, "Ez a lista csak tanároknak érhető el!");

        return clubRepository
                .findByTeacherIdAndDeletedFalse(teacherId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private void validate(ClubRequest request) {

        requireText(request.getName(), MAX_NAME_LENGTH, "name", "A szakkör neve");
        requireText(request.getLeiras(), MAX_DESCRIPTION_LENGTH, "leiras", "A szakkör leírása");
        requireText(request.getIdopont(), MAX_TIME_LENGTH, "idopont", "A szakkör időpontja");
        requireText(request.getHelyszin(), MAX_PLACE_LENGTH, "helyszin", "A szakkör helyszíne");

        Integer capacity = request.getMaxLetszam();
        if (capacity == null || capacity < 1 || capacity > MAX_CAPACITY) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "maxLetszam",
                    "A maximális létszám 1 és " + MAX_CAPACITY + " között lehet!");
        }

        if (request.getKategoria() != null && !CATEGORIES.contains(request.getKategoria())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "kategoria", "Hibás kategória!");
        }
    }

    private void requireText(String value, int maxLength, String field, String label) {

        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, field, label + " kötelező!");
        }
        if (value.trim().length() > maxLength) {
            throw new ApiException(HttpStatus.BAD_REQUEST, field,
                    label + " legfeljebb " + maxLength + " karakter lehet!");
        }
    }

    private User requireTeacher(Integer teacherId, String forbiddenMessage) {

        User teacher = userRepository
                .findById(teacherId == null ? -1 : teacherId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen tanár!"));

        if (!"TANAR".equals(teacher.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, forbiddenMessage);
        }
        return teacher;
    }

    // A szakkör, ha létezik (nem törölt) és az adott tanáré
    private Club findOwnClub(Integer id, Integer teacherId, String forbiddenMessage) {

        Club club = clubRepository
                .findById(id)
                .filter(found -> !Boolean.TRUE.equals(found.getDeleted()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen szakkör!"));

        if (teacherId == null || !teacherId.equals(club.getTeacherId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, forbiddenMessage);
        }
        return club;
    }

    private void applyDetails(Club club, ClubRequest request) {

        club.setName(request.getName().trim());
        club.setLeiras(request.getLeiras().trim());
        club.setIdopont(request.getIdopont().trim());
        club.setHelyszin(request.getHelyszin().trim());
        club.setMaxLetszam(request.getMaxLetszam());
        club.setKategoria(request.getKategoria() != null ? request.getKategoria() : "SZAKKOR");
        club.setUpdatedAt(LocalDateTime.now().withNano(0));
    }

    public List<ApplicationResponse> getJelentkezok(
            Integer id) {

        List<Application> jelentkezesek =
                applicationRepository.findByClubId(id);

        return jelentkezesek.stream()
                .map(application -> {

                    User user = userRepository
                            .findById(
                                    application.getUserId()
                            )
                            .orElse(null);

                    return new ApplicationResponse(
                            user.getId(),
                            user.getName(),
                            user.getEmail()
                    );
                })
                .toList();
    }
    public List<ClubResponse> getAllSzakkorok() {

        return clubRepository
                .findByDeleted(false)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public ClubResponse getSzakkor(Integer id) {

        Club club = clubRepository
                .findById(id)
                .filter(found -> !Boolean.TRUE.equals(found.getDeleted()))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        null,
                        "Nincs ilyen szakkör!"));

        return toResponse(club);
    }

    // Egy helyen áll össze a ClubResponse (lista és részletek ugyanazt kapja).
    private ClubResponse toResponse(Club club) {

        List<Rating> ratings = ratingRepository
                .findByClubIdAndIsDeletedFalse(club.getId());

        Double atlag = ratings.isEmpty()
                ? null
                : Math.round(ratings.stream()
                .mapToInt(Rating::getStar)
                .average()
                .orElse(0.0) * 10.0) / 10.0;

        String tanarNev = userRepository
                .findById(club.getTeacherId())
                .filter(teacher -> "TANAR".equals(teacher.getRole())
                        && !Boolean.TRUE.equals(teacher.getIsDeleted()))
                .map(User::getName)
                .orElse(null);

        return new ClubResponse(
                club.getId(),
                club.getName(),
                club.getLeiras(),
                club.getIdopont(),
                club.getHelyszin(),
                club.getMaxLetszam(),
                applicationRepository.countByClubIdAndStatuszNot(
                        club.getId(), ApplicationStatus.REJECTED),
                atlag,
                (long) ratings.size(),
                tanarNev,
                club.getKategoria() != null ? club.getKategoria() : "SZAKKOR");
    }
    public List<Club> getSchoolSzakkorok(
            Integer id) {

        return clubRepository.findBySchoolId(id);
    }

}
