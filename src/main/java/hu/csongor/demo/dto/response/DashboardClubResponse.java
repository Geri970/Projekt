package hu.csongor.demo.dto.response;

public class DashboardClubResponse {

    private Integer id;
    private String name;

    private Long registrations;

    private Double averageRating;

    public DashboardClubResponse(
            Integer id,
            String name,
            Long registrations,
            Double averageRating) {

        this.id = id;
        this.name = name;
        this.registrations = registrations;
        this.averageRating = averageRating;
    }

    public Integer getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public Long getRegistrations() {
        return registrations;
    }

    public Double getAverageRating() {
        return averageRating;
    }
}