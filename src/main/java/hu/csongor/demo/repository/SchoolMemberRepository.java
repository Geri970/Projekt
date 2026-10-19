package hu.csongor.demo.repository;

import hu.csongor.demo.entity.SchoolMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SchoolMemberRepository
        extends JpaRepository<SchoolMember, Integer> {

    // Egy felhasználó összes iskolai kapcsolata, a legújabb elöl
    List<SchoolMember> findByUserIdOrderByRequestedAtDesc(Integer userId);

    Optional<SchoolMember> findBySchoolIdAndUserId(Integer schoolId, Integer userId);

    boolean existsByUserIdAndStatus(Integer userId, String status);

    // A tanári jogosultság ellenőrzéséhez: aktív tanár-e az adott iskolában
    boolean existsBySchoolIdAndUserIdAndRoleAndStatus(Integer schoolId, Integer userId, String role, String status);

    // Az iskola kérelmei egy állapotban, a legrégebbi elöl
    List<SchoolMember> findBySchoolIdAndStatusOrderByRequestedAtAsc(Integer schoolId, String status);

    // Az iskola aktív tanárainak / diákjainak száma (a csatlakozás oldal kártyáihoz)
    long countBySchoolIdAndRoleAndStatus(Integer schoolId, String role, String status);

    // Az iskola tagjai egy állapotban (pl. az aktív tagok a felhasználólistához)
    List<SchoolMember> findBySchoolIdAndStatus(Integer schoolId, String status);

    // Hányan csatlakoztak egy meghívóval
    long countByInviteId(Integer inviteId);
}

