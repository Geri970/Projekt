package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.InviteAcceptRequest;
import hu.csongor.demo.dto.response.InvitePreviewResponse;
import hu.csongor.demo.dto.response.InviteResponse;
import hu.csongor.demo.entity.MembershipStatus;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.entity.School;
import hu.csongor.demo.entity.SchoolInvite;
import hu.csongor.demo.entity.SchoolMember;
import hu.csongor.demo.entity.SchoolStatus;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.SchoolInviteRepository;
import hu.csongor.demo.repository.SchoolMemberRepository;
import hu.csongor.demo.repository.SchoolRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

// Az iskola meghívó linkje: a tanár létrehozza / visszavonja, az érkező diák jóváhagyás nélkül csatlakozik.
// A kód 12 véletlen karakter (SecureRandom), a félreérthető karakterek (0, O, 1, I, L) nélkül.
@Service
public class InviteService {

    private static final int VALID_DAYS = 7;
    private static final String CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 12;
    private static final int CODE_GROUP = 4;

    private final SecureRandom random = new SecureRandom();

    private final SchoolInviteRepository inviteRepository;
    private final SchoolMemberRepository memberRepository;
    private final SchoolRepository schoolRepository;
    private final UserRepository userRepository;
    private final SchoolAccess access;

    public InviteService(
            SchoolInviteRepository inviteRepository,
            SchoolMemberRepository memberRepository,
            SchoolRepository schoolRepository,
            UserRepository userRepository,
            SchoolAccess access) {

        this.inviteRepository = inviteRepository;
        this.memberRepository = memberRepository;
        this.schoolRepository = schoolRepository;
        this.userRepository = userRepository;
        this.access = access;
    }

    // --- Az iskola tanárainak ---

    // Az iskola érvényes meghívója. Hibák: 403, 404 (nincs érvényes meghívó)
    public InviteResponse getCurrent(Integer schoolId, Integer actorId) {

        access.requireSchoolTeacher(actorId, schoolId);
        SchoolInvite invite = findValidInvite(schoolId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs érvényes meghívó link."));
        return toResponse(invite);
    }

    // Új meghívó: a régi érvénytelen lesz. Hibák: 400 (az iskola nincs jóváhagyva), 403, 404
    @Transactional
    public InviteResponse create(Integer schoolId, Integer actorId) {

        access.requireSchoolTeacher(actorId, schoolId);
        School school = access.findActiveSchool(schoolId);
        if (!SchoolStatus.isApproved(school.getStatusz())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Csak jóváhagyott iskolához lehet meghívót készíteni!");
        }

        LocalDateTime now = LocalDateTime.now().withNano(0);
        revokeAll(schoolId, now);

        SchoolInvite invite = new SchoolInvite();
        invite.setSchoolId(schoolId);
        invite.setCode(generateUniqueCode());
        invite.setCreatedBy(actorId);
        invite.setCreatedAt(now);
        invite.setExpiresAt(now.plusDays(VALID_DAYS));
        return toResponse(inviteRepository.save(invite));
    }

    // A meghívó visszavonása. Siker: nincs tartalom. Hibák: 403, 404
    @Transactional
    public void revoke(Integer schoolId, Integer actorId) {

        access.requireSchoolTeacher(actorId, schoolId);
        revokeAll(schoolId, LocalDateTime.now().withNano(0));
    }

    // --- A meghívott diák ---

    // A fogadó oldal adatai (nyilvános). Hiba: 404 (érvénytelen, visszavont vagy lejárt meghívó)
    public InvitePreviewResponse preview(String code) {

        SchoolInvite invite = findUsableInvite(code);
        School school = access.findActiveSchool(invite.getSchoolId());
        String invitedBy = userRepository.findById(invite.getCreatedBy()).map(User::getName).orElse(null);

        return new InvitePreviewResponse(
                school.getId(),
                school.getName(),
                school.getVaros(),
                memberRepository.countBySchoolIdAndRoleAndStatus(school.getId(), Role.TEACHER, MembershipStatus.ACTIVE),
                memberRepository.countBySchoolIdAndRoleAndStatus(school.getId(), Role.STUDENT, MembershipStatus.ACTIVE),
                invitedBy,
                invite.getExpiresAt());
    }

    // Csatlakozás a meghívóval: azonnal aktív tag. Hibák: 403 (nem diák), 404, 409 (már tag / függő kérelme van)
    @Transactional
    public void accept(String code, InviteAcceptRequest request) {

        SchoolInvite invite = findUsableInvite(code);
        School school = access.findActiveSchool(invite.getSchoolId());
        if (!SchoolStatus.isApproved(school.getStatusz())) {
            throw new ApiException(HttpStatus.NOT_FOUND, null, "A meghívó érvénytelen vagy lejárt.");
        }

        User user = access.findActiveUser(request.userId());
        if (!Role.STUDENT.equals(user.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Meghívóval csak diák csatlakozhat iskolához!");
        }
        if (memberRepository.existsByUserIdAndStatus(user.getId(), MembershipStatus.ACTIVE)) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Már tagja vagy egy iskolának!");
        }
        if (memberRepository.existsByUserIdAndStatus(user.getId(), MembershipStatus.PENDING)) {
            throw new ApiException(HttpStatus.CONFLICT, null,
                    "Van függő csatlakozási kérelmed. Vond vissza, és utána fogadd el a meghívót!");
        }
        if (schoolRepository.existsByFounderIdAndStatuszIgnoreCaseAndIsDeletedFalse(user.getId(), SchoolStatus.PENDING)) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Az iskola-kérelmed még elbírálásra vár!");
        }

        LocalDateTime now = LocalDateTime.now().withNano(0);
        SchoolMember member = memberRepository
                .findBySchoolIdAndUserId(school.getId(), user.getId())
                .orElseGet(SchoolMember::new);
        member.setSchoolId(school.getId());
        member.setUserId(user.getId());
        member.setRole(Role.STUDENT);
        member.setFounder(false);
        member.setStatus(MembershipStatus.ACTIVE);
        member.setRequestedAt(now);
        member.setDecidedAt(now);
        member.setDecidedBy(invite.getCreatedBy());
        member.setInviteId(invite.getId());
        memberRepository.save(member);

        user.setSchoolId(school.getId());
        user.setUpdatedAt(now);
        userRepository.save(user);
    }

    // --- Segédmetódusok ---

    private Optional<SchoolInvite> findValidInvite(Integer schoolId) {

        LocalDateTime now = LocalDateTime.now();
        return inviteRepository
                .findBySchoolIdAndRevokedAtIsNull(schoolId)
                .stream()
                .filter(invite -> invite.isValidAt(now))
                .findFirst();
    }

    private SchoolInvite findUsableInvite(String code) {

        String normalized = code == null ? "" : code.trim().toUpperCase();
        return inviteRepository
                .findByCode(normalized)
                .filter(invite -> invite.isValidAt(LocalDateTime.now()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "A meghívó érvénytelen vagy lejárt."));
    }

    private void revokeAll(Integer schoolId, LocalDateTime now) {

        inviteRepository.findBySchoolIdAndRevokedAtIsNull(schoolId).forEach(invite -> {
            invite.setRevokedAt(now);
            inviteRepository.save(invite);
        });
    }

    private InviteResponse toResponse(SchoolInvite invite) {

        return new InviteResponse(
                invite.getCode(),
                invite.getCreatedAt(),
                invite.getExpiresAt(),
                memberRepository.countByInviteId(invite.getId()));
    }

    // Pl. K7X9-Q2MA-4RT8; ütközés esetén újat sorsol
    private String generateUniqueCode() {

        String code;
        do {
            StringBuilder builder = new StringBuilder();
            for (int index = 0; index < CODE_LENGTH; index++) {
                if (index > 0 && index % CODE_GROUP == 0) {
                    builder.append('-');
                }
                builder.append(CODE_ALPHABET.charAt(random.nextInt(CODE_ALPHABET.length())));
            }
            code = builder.toString();
        } while (inviteRepository.existsByCode(code));
        return code;
    }
}
