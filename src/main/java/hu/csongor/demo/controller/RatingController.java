package hu.csongor.demo.controller;

import hu.csongor.demo.security.AccessPolicy;
import hu.csongor.demo.security.AuthUser;
import hu.csongor.demo.dto.response.RatingResponse;
import hu.csongor.demo.dto.request.RatingRequest;
import org.springframework.http.HttpStatus;
import hu.csongor.demo.repository.RatingRepository;
import hu.csongor.demo.service.RatingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
//catchek kivezetve
@RestController
@RequestMapping("/api/rating")
public class RatingController {
    private final RatingService ratingService;
    public  RatingController(RatingService ratingService) {
        this.ratingService = ratingService;
    }
    @PostMapping
    public ResponseEntity<RatingResponse> createRating(AuthUser me, @RequestBody RatingRequest request){
        AccessPolicy.requireSelf(me, request.getUserId());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ratingService.createRating(request));
    }
    @GetMapping
    public List<RatingResponse> getAllRatings(AuthUser me){
        AccessPolicy.requireAdmin(me);

        return ratingService.getAllRatings();
    }
    @GetMapping("/szakkor/{id}")
    public List<RatingResponse> getRatingsByClubId(
            @PathVariable Integer id){

        return ratingService
                .getRatingsByClubId(id);
    }
    @GetMapping("/teacher/{teacherId}")
    public List<RatingResponse> getTeacherRatings(
            AuthUser me,
            @PathVariable Integer teacherId){
        AccessPolicy.requireSelf(me, teacherId);

        return ratingService
                .getTeacherRatings(teacherId);
    }
    @GetMapping("/atlag/{id}")
    public Double getAtlagErtekeles(
            @PathVariable Integer id){

        return ratingService
                .getAtlagErtekeles(id);
    }
    @DeleteMapping("/{id}")
    public String torles(
            AuthUser me,
            @PathVariable Integer id){

        return ratingService.torles(id, me.id());
    }
    @GetMapping("/user/{id}")
    public List<RatingResponse> getUserRatings(
            AuthUser me,
            @PathVariable Integer id){
        AccessPolicy.requireSelfOrStaff(me, id);

        return ratingService
                .getUserRatings(id);
    }
}
