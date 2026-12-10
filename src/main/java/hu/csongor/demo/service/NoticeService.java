package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.NoticeRequest;
import hu.csongor.demo.dto.response.NoticeResponse;
import hu.csongor.demo.entity.Notice;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.NoticeRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
public class NoticeService {

    private static final int MAX_TITLE_LENGTH = 100;
    private static final int MAX_CONTENT_LENGTH = 1000;
    private static final String DEFAULT_TIPUS = "INFORMACIO";
    private static final List<String> TIPUSOK = List.of("FONTOS", DEFAULT_TIPUS, "ESEMENY");

    private final NoticeRepository noticeRepository;
    private final UserRepository userRepository;
    private final SchoolResolver schoolResolver;

    public NoticeService(
            NoticeRepository noticeRepository,
            UserRepository userRepository,
            SchoolResolver schoolResolver) {

        this.noticeRepository = noticeRepository;
        this.userRepository = userRepository;
        this.schoolResolver = schoolResolver;
    }

    // --- Lekérdezések ---

    public List<NoticeResponse> getAllHirdetmenyek() {
        return toResponses(noticeRepository.findByIsDeletedFalse());
    }

    public List<NoticeResponse> getSchoolHirdetmenyek(Integer schoolId) {
        return toResponses(noticeRepository.findBySchoolIdAndIsDeletedFalse(schoolId));
    }

    public List<NoticeResponse> getTeacherHirdetmenyek(Integer teacherId) {
        return toResponses(noticeRepository.findByTeacherIdAndIsDeletedFalse(teacherId));
    }

    // --- Létrehozás, módosítás, törlés (tanári oldal) ---

    public NoticeResponse createHirdetmeny(NoticeRequest request) {

        validate(request);
        requireTeacher(request.getTeacherId(), "Csak tanár hozhat létre hirdetményt!");

        Notice notice = new Notice();
        notice.setTeacherId(request.getTeacherId());
        notice.setSchoolId(schoolResolver.resolve(request.getSchoolId(), request.getTeacherId(), () -> noticeRepository
                .findByTeacherIdAndIsDeletedFalse(request.getTeacherId())
                .stream()
                .map(Notice::getSchoolId)
                .filter(Objects::nonNull)
                .findFirst()));
        notice.setCreatedAt(LocalDateTime.now().withNano(0));
        notice.setIsDeleted(false);
        copyFields(notice, request);

        return toResponse(noticeRepository.save(notice));
    }

    public NoticeResponse updateHirdetmeny(Integer id, NoticeRequest request) {

        validate(request);
        Notice notice = findOwnNotice(id, request.getTeacherId(), "Csak a létrehozó tanár módosíthatja a hirdetményt!");

        copyFields(notice, request);
        return toResponse(noticeRepository.save(notice));
    }

    // "Soft delete": a sor megmarad, csak töröltnek jelöljük
    public void torles(Integer id, Integer teacherId) {

        Notice notice = findOwnNotice(id, teacherId, "Csak a létrehozó tanár törölheti a hirdetményt!");

        LocalDateTime now = LocalDateTime.now().withNano(0);
        notice.setIsDeleted(true);
        notice.setDeletedAt(now);
        notice.setUpdatedAt(now);
        noticeRepository.save(notice);
    }

    // --- Segédmetódusok ---

    private void validate(NoticeRequest request) {

        checkText("title", request.getTitle(), MAX_TITLE_LENGTH, "A cím");
        checkText("content", request.getContent(), MAX_CONTENT_LENGTH, "A szöveg");

        if (request.getTipus() != null && !TIPUSOK.contains(request.getTipus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "tipus", "A típus FONTOS, INFORMACIO vagy ESEMENY lehet!");
        }
    }

    private void checkText(String field, String value, int maxLength, String label) {

        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, field, label + " megadása kötelező!");
        }
        if (value.trim().length() > maxLength) {
            throw new ApiException(HttpStatus.BAD_REQUEST, field,
                    label + " legfeljebb " + maxLength + " karakter lehet!");
        }
    }

    private void copyFields(Notice notice, NoticeRequest request) {

        notice.setTitle(request.getTitle().trim());
        notice.setContent(request.getContent().trim());
        notice.setTipus(request.getTipus() != null ? request.getTipus() : DEFAULT_TIPUS);
        notice.setUpdatedAt(LocalDateTime.now().withNano(0));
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

    // A hirdetmény, ha létezik (nem törölt) és az adott tanáré
    private Notice findOwnNotice(Integer id, Integer teacherId, String forbiddenMessage) {

        requireTeacher(teacherId, forbiddenMessage);

        Notice notice = noticeRepository
                .findById(id)
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen hirdetmény!"));

        if (!Objects.equals(notice.getTeacherId(), teacherId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, forbiddenMessage);
        }
        return notice;
    }

    private List<NoticeResponse> toResponses(List<Notice> notices) {
        return notices.stream().map(this::toResponse).toList();
    }

    private NoticeResponse toResponse(Notice notice) {
        return new NoticeResponse(
                notice.getId(),
                notice.getTitle(),
                notice.getContent(),
                notice.getTipus() != null ? notice.getTipus() : DEFAULT_TIPUS,
                notice.getTeacherId(),
                notice.getSchoolId(),
                notice.getCreatedAt());
    }
}
