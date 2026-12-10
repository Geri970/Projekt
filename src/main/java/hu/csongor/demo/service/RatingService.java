package hu.csongor.demo.service;

import hu.csongor.demo.dto.response.RatingResponse;
import hu.csongor.demo.entity.ApplicationStatus;
import hu.csongor.demo.entity.Club;
import hu.csongor.demo.entity.Rating;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.dto.request.RatingRequest;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.ApplicationRepository;
import hu.csongor.demo.repository.RatingRepository;
import org.springframework.http.HttpStatus;
import hu.csongor.demo.repository.ClubRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class RatingService {
    private static final int MIN_STAR = 1;
    private static final int MAX_STAR = 5;
    private static final int MAX_OPINION_LENGTH = 255; // ratings.opinion VARCHAR(255)
    private static final String UNKNOWN_NAME = "Ismeretlen";

    private final RatingRepository ratingRepository;
    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final ClubRepository clubRepository;

    public RatingService(
            RatingRepository ratingRepository,
            UserRepository userRepository,
            ClubRepository clubRepository,
            ApplicationRepository applicationRepository) {

        this.ratingRepository = ratingRepository;
        this.userRepository = userRepository;
        this.clubRepository = clubRepository;
        this.applicationRepository = applicationRepository;
    }

    // Hibák: 404 (nincs felhasználó / szakkör), 400 (hibás csillag / vélemény),
    // 403 (nincs jóváhagyott jelentkezése a szakkörre), 409 (már értékelte)
    public RatingResponse createRating(RatingRequest request) {

        if (request.getUserId() == null || request.getClubId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Hiányzó felhasználó vagy szakkör!");
        }

        User user = userRepository
                .findById(request.getUserId())
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!"));

        Club club = clubRepository
                .findById(request.getClubId())
                .filter(found -> !Boolean.TRUE.equals(found.getDeleted()))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, null, "Nincs ilyen szakkör!"));

        if (request.getStar() == null
                || request.getStar() < MIN_STAR
                || request.getStar() > MAX_STAR) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "star",
                    "Az értékelés csak 1 és 5 között lehet!");
        }

        String opinion = request.getOpinion() == null ? "" : request.getOpinion().trim();
        if (opinion.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "opinion", "Vélemény megadása kötelező!");
        }
        if (opinion.length() > MAX_OPINION_LENGTH) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "opinion",
                    "A vélemény legfeljebb " + MAX_OPINION_LENGTH + " karakter lehet!");
        }

        // Csak jóváhagyott jelentkezés esetén lehet értékelni (a függőben lévő és az elutasított nem elég)
        if (!applicationRepository.existsByUserIdAndClubIdAndStatusz(
                user.getId(), club.getId(), ApplicationStatus.APPROVED)) {
            throw new ApiException(HttpStatus.FORBIDDEN, null,
                    "Csak olyan szakkört értékelhetsz, amire a jelentkezésedet jóváhagyták!");
        }

        if (ratingRepository.existsByUserIdAndClubIdAndIsDeletedFalse(user.getId(), club.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Már értékelted ezt a szakkört!");
        }

        Rating rating = new Rating();
        rating.setUserId(user.getId());
        rating.setClubId(club.getId());
        rating.setStar(request.getStar());
        rating.setOpinion(opinion);
        rating.setCreatedAt(LocalDateTime.now().withNano(0));
        rating.setUpdatedAt(LocalDateTime.now().withNano(0));
        rating.setIsDeleted(false);

        return toResponse(ratingRepository.save(rating));
    }

    public List<RatingResponse> getAllRatings() {

        return ratingRepository
                .findByIsDeletedFalse()
                .stream()
                .map(this::toResponse)
                .toList();
    }
    public List<RatingResponse> getRatingsByClubId(
            Integer clubId) {

        return ratingRepository
                .findByClubIdAndIsDeletedFalse(
                        clubId
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }
    // A tanár szakköreinek értékelései (a tanári Statisztikák oldal csillageloszlásához és véleményeihez)
    public List<RatingResponse> getTeacherRatings(Integer teacherId) {

        User teacher = userRepository
                .findById(teacherId == null ? -1 : teacherId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen tanár!"));
        if (!"TANAR".equals(teacher.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Ez a lista csak tanároknak érhető el!");
        }

        List<Integer> clubIds = clubRepository
                .findByTeacherIdAndDeletedFalse(teacherId)
                .stream()
                .map(Club::getId)
                .toList();
        if (clubIds.isEmpty()) {
            return List.of();
        }

        return ratingRepository
                .findByClubIdInAndIsDeletedFalse(clubIds)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public Double getAtlagErtekeles(
            Integer clubId) {

        List<Rating> ratings =
                ratingRepository
                        .findByClubIdAndIsDeletedFalse(
                                clubId
                        );

        if(ratings.isEmpty()) {
            return 0.0;
        }

        double osszeg = ratings.stream()
                .mapToInt(Rating::getStar)
                .sum();

        return osszeg / ratings.size();
    }
    // Az értékelést a gazdája vagy az admin törölheti. Hiba: 403
    public String torles(
            Integer id,
            Integer actorId){

        Rating rating = ratingRepository
                .findById(id)
                .orElse(null);

        if(rating == null){
            return "Nincs ilyen értékelés!";
        }

        User actor = userRepository.findById(actorId).orElse(null);
        boolean allowed = rating.getUserId().equals(actorId)
                || (actor != null && Role.ADMIN.equals(actor.getRole()));
        if (!allowed) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Csak a saját értékelésedet törölheted!");
        }

        rating.setIsDeleted(true);

        rating.setDeletedAt(
                LocalDateTime.now().withNano(0)
        );

        rating.setUpdatedAt(
                LocalDateTime.now().withNano(0)
        );

        ratingRepository.save(rating);

        return "Értékelés törölve!";
    }
    public List<RatingResponse> getUserRatings(
            Integer userId) {

        return ratingRepository
                .findByUserIdAndIsDeletedFalse(
                        userId
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Egy helyen áll össze a RatingResponse (minden lekérdezés ugyanazt adja)
    private RatingResponse toResponse(Rating rating) {

        String userName = userRepository
                .findById(rating.getUserId())
                .map(User::getName)
                .orElse(UNKNOWN_NAME);

        String clubName = clubRepository
                .findById(rating.getClubId())
                .map(Club::getName)
                .orElse(UNKNOWN_NAME);

        return new RatingResponse(
                rating.getId(),
                rating.getClubId(),
                rating.getStar(),
                rating.getOpinion(),
                userName,
                clubName,
                rating.getCreatedAt());
    }
}
