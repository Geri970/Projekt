package hu.csongor.demo.dto.response;

public class DashboardResponse {

    private Long users;
    private Long schools;
    private Long clubs;
    private Long registrations;
    private Long announcements;
    private Long ratings;

    private Double averageRating;

    private DashboardClubResponse mostPopularClub;

    private DashboardClubResponse bestRatedClub;

    public DashboardResponse(
            Long users,
            Long schools,
            Long clubs,
            Long registrations,
            Long announcements,
            Long ratings,
            Double averageRating,
            DashboardClubResponse mostPopularClub,
            DashboardClubResponse bestRatedClub) {

        this.users = users;
        this.schools = schools;
        this.clubs = clubs;
        this.registrations = registrations;
        this.announcements = announcements;
        this.ratings = ratings;
        this.averageRating = averageRating;
        this.mostPopularClub = mostPopularClub;
        this.bestRatedClub = bestRatedClub;
    }
    public Long getUsers() {
        return users;
    }

    public Long getSchools() {
        return schools;
    }

    public Long getClubs() {
        return clubs;
    }

    public Long getRegistrations() {
        return registrations;
    }

    public Long getAnnouncements() {
        return announcements;
    }

    public Long getRatings() {
        return ratings;
    }

    public Double getAverageRating() {
        return averageRating;
    }

    public DashboardClubResponse getMostPopularClub() {
        return mostPopularClub;
    }

    public DashboardClubResponse getBestRatedClub() {
        return bestRatedClub;
    }
}