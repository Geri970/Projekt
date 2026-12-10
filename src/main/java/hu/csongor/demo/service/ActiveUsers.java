package hu.csongor.demo.service;

import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.procedure.UserData;
import hu.csongor.demo.procedure.UserProcedures;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

// A nem törölt felhasználó megkeresése egy helyen, hogy a service-ekben ne másolódjon a 404-es szabály.
@Component
public class ActiveUsers {

    private final UserProcedures users;

    public ActiveUsers(UserProcedures users) {
        this.users = users;
    }

    // Hiba: 404 (nincs ilyen, vagy törölt fiók)
    public UserData require(Integer id) {

        return users.findActive(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!"));
    }
}
