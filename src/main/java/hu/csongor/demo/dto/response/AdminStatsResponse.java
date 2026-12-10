package hu.csongor.demo.dto.response;

import java.util.List;

// Az admin dashboard számai.
//   schoolsWithoutTeacher – a jóváhagyott iskolák, ahol nincs aktív tanár (a dashboard figyelmeztetéséhez)
public record AdminStatsResponse(
        long pendingRequests,
        long activeSchools,
        long users,
        long clubs,
        List<SchoolResponse> schoolsWithoutTeacher) {
}
