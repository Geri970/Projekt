package hu.csongor.demo.controller;

import hu.csongor.demo.dto.request.NoticeRequest;
import hu.csongor.demo.dto.response.NoticeResponse;
import hu.csongor.demo.service.NoticeService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/hirdetmeny")
public class NoticeController {

    private final NoticeService noticeService;

    public NoticeController(NoticeService noticeService) {
        this.noticeService = noticeService;
    }

    @PostMapping
    public ResponseEntity<NoticeResponse> createHirdetmeny(@RequestBody NoticeRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(noticeService.createHirdetmeny(request));
    }

    @GetMapping
    public List<NoticeResponse> getAllHirdetmenyek() {
        return noticeService.getAllHirdetmenyek();
    }

    @GetMapping("/school/{id}")
    public List<NoticeResponse> getSchoolHirdetmenyek(@PathVariable Integer id) {
        return noticeService.getSchoolHirdetmenyek(id);
    }

    @GetMapping("/teacher/{id}")
    public List<NoticeResponse> getTeacherHirdetmenyek(@PathVariable Integer id) {
        return noticeService.getTeacherHirdetmenyek(id);
    }

    @PutMapping("/{id}")
    public NoticeResponse updateHirdetmeny(@PathVariable Integer id, @RequestBody NoticeRequest request) {
        return noticeService.updateHirdetmeny(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> torles(@PathVariable Integer id, @RequestParam Integer teacherId) {

        noticeService.torles(id, teacherId);
        return ResponseEntity.noContent().build();
    }
}
