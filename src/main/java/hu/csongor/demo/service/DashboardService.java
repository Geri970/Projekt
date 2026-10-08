package hu.csongor.demo.service;

import hu.csongor.demo.dto.response.DashboardClubResponse;
import hu.csongor.demo.dto.response.DashboardResponse;

import hu.csongor.demo.entity.Club;
import hu.csongor.demo.entity.Rating;

import hu.csongor.demo.repository.ApplicationRepository;
import hu.csongor.demo.repository.ClubRepository;
import hu.csongor.demo.repository.NoticeRepository;
import hu.csongor.demo.repository.RatingRepository;
import hu.csongor.demo.repository.SchoolRepository;
import hu.csongor.demo.repository.UserRepository;

import org.springframework.stereotype.Service;

@Service
public class DashboardService {

    private final UserRepository userRepository;
    private final SchoolRepository schoolRepository;
    private final ClubRepository clubRepository;
    private final ApplicationRepository applicationRepository;
    private final NoticeRepository noticeRepository;
    private final RatingRepository ratingRepository;

    public DashboardService(
            UserRepository userRepository,
            SchoolRepository schoolRepository,
            ClubRepository clubRepository,
            ApplicationRepository applicationRepository,
            NoticeRepository noticeRepository,
            RatingRepository ratingRepository) {

        this.userRepository = userRepository;
        this.schoolRepository = schoolRepository;
        this.clubRepository = clubRepository;
        this.applicationRepository = applicationRepository;
        this.noticeRepository = noticeRepository;
        this.ratingRepository = ratingRepository;
    }
    public DashboardResponse getDashboard() {

        double averageRating =
                ratingRepository.findByIsDeletedFalse()
                        .stream()
                        .mapToInt(Rating::getStar)
                        .average()
                        .orElse(0.0);

        averageRating =
                Math.round(averageRating * 10.0)
                        / 10.0;

        Club mostPopularClubEntity =
                clubRepository.findByDeletedFalse()
                        .stream()
                        .max((a, b) -> Long.compare(

                                applicationRepository
                                        .countByClubId(
                                                a.getId()
                                        ),

                                applicationRepository
                                        .countByClubId(
                                                b.getId()
                                        )
                        ))
                        .orElse(null);

        DashboardClubResponse mostPopularClub =
                null;

        if (mostPopularClubEntity != null) {

            mostPopularClub =
                    new DashboardClubResponse(

                            mostPopularClubEntity.getId(),

                            mostPopularClubEntity.getName(),

                            applicationRepository
                                    .countByClubId(
                                            mostPopularClubEntity
                                                    .getId()
                                    ),

                            null
                    );
        }

        Club bestRatedClubEntity =
                clubRepository.findByDeletedFalse()
                        .stream()
                        .max((a, b) -> {

                            double aAvg =
                                    ratingRepository
                                            .findByClubIdAndIsDeletedFalse(
                                                    a.getId()
                                            )
                                            .stream()
                                            .mapToInt(
                                                    Rating::getStar
                                            )
                                            .average()
                                            .orElse(0.0);

                            double bAvg =
                                    ratingRepository
                                            .findByClubIdAndIsDeletedFalse(
                                                    b.getId()
                                            )
                                            .stream()
                                            .mapToInt(
                                                    Rating::getStar
                                            )
                                            .average()
                                            .orElse(0.0);


                            return Double.compare(
                                    aAvg,
                                    bAvg
                            );
                        })
                        .orElse(null);

        DashboardClubResponse bestRatedClub =
                null;

        if (bestRatedClubEntity != null) {

            double clubAverage =
                    ratingRepository
                            .findByClubIdAndIsDeletedFalse(
                                    bestRatedClubEntity.getId()
                            )
                            .stream()
                            .mapToInt(
                                    Rating::getStar
                            )
                            .average()
                            .orElse(0.0);

            clubAverage =
                    Math.round(clubAverage * 10.0)
                            / 10.0;

            bestRatedClub =
                    new DashboardClubResponse(

                            bestRatedClubEntity.getId(),

                            bestRatedClubEntity.getName(),

                            null,

                            clubAverage
                    );
        }

        return new DashboardResponse(

                userRepository.count(),

                schoolRepository.count(),

                clubRepository.count(),

                applicationRepository.count(),

                noticeRepository.count(),

                ratingRepository.count(),

                averageRating,

                mostPopularClub,

                bestRatedClub
        );
    }
}