package hu.csongor.demo.security;

import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Set;
import java.util.regex.Pattern;

// Minden /api kérés belépője: a nyilvános végpontokon kívül érvényes "Authorization: Bearer <token>" fejléc kell.
// A tokenhez tartozó fiókot minden kérésnél az adatbázisból olvassa, így a tiltás vagy törlés azonnal érvényes,
// a lejáratig nem marad "élő" token egy letiltott felhasználónál.
@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String USER_ATTRIBUTE = "edusphere.authUser";

    private static final String BEARER_PREFIX = "Bearer ";
    private static final Set<String> PUBLIC_POST_PATHS = Set.of("/api/auth/register", "/api/auth/login", "/api/auth/2fa/verify");
    // A meghívó előnézete belépés nélkül is megnyílik (a vendég látja, melyik iskolába hívták); a csatlakozáshoz már belépés kell
    private static final Pattern INVITE_PREVIEW_PATH = Pattern.compile("^/api/invite/[A-Za-z0-9-]+$");

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public AuthInterceptor(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {

        if (HttpMethod.OPTIONS.matches(request.getMethod()) || isPublic(request)) {
            return true;
        }

        Integer userId = jwtService.verify(readToken(request))
                .orElseThrow(() -> unauthorized("A munkamenet lejárt, jelentkezz be újra"));

        User user = userRepository.findById(userId).orElse(null);
        if (user == null || Boolean.TRUE.equals(user.getIsDeleted())) {
            throw unauthorized("A munkamenet lejárt, jelentkezz be újra");
        }
        if (Boolean.TRUE.equals(user.getIsBanned())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "A fiókodat letiltották. Fordulj a tanárodhoz vagy az adminisztrátorhoz.");
        }

        request.setAttribute(USER_ATTRIBUTE, new AuthUser(user.getId(), user.getRole()));
        return true;
    }

    private boolean isPublic(HttpServletRequest request) {
        String path = request.getRequestURI();
        if (HttpMethod.POST.matches(request.getMethod())) {
            return PUBLIC_POST_PATHS.contains(path);
        }
        return HttpMethod.GET.matches(request.getMethod()) && INVITE_PREVIEW_PATH.matcher(path).matches();
    }

    private String readToken(HttpServletRequest request) {

        String header = request.getHeader("Authorization");
        return header != null && header.startsWith(BEARER_PREFIX) ? header.substring(BEARER_PREFIX.length()).trim() : null;
    }

    private ApiException unauthorized(String message) {
        return new ApiException(HttpStatus.UNAUTHORIZED, null, message);
    }
}
