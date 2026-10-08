package hu.csongor.demo.dto.response;

import java.time.LocalDateTime;

public class NoticeResponse {

    private final Integer id;
    private final String title;
    private final String content;
    private final String tipus;
    private final Integer teacherId;
    private final Integer schoolId;
    private final LocalDateTime createdAt;

    public NoticeResponse(
            Integer id,
            String title,
            String content,
            String tipus,
            Integer teacherId,
            Integer schoolId,
            LocalDateTime createdAt) {

        this.id = id;
        this.title = title;
        this.content = content;
        this.tipus = tipus;
        this.teacherId = teacherId;
        this.schoolId = schoolId;
        this.createdAt = createdAt;
    }

    public Integer getId() { return id; }

    public String getTitle() { return title; }

    public String getContent() { return content; }

    public String getTipus() { return tipus; }

    public Integer getTeacherId() { return teacherId; }

    public Integer getSchoolId() { return schoolId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
}
