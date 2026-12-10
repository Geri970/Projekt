package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// A profil "Rólam" részének módosítása. Minden mező elhagyható (null vagy üres = törlés). Jelszó nem kell hozzá,
// mert nem érinti a belépést. Az iskola nem itt változik (iskolai tagság: /api/membership).
//   avatar, avatarColor – az előre megadott készletből választott kulcsok
//   className           – az osztály jele (pl. "13.B"), csak diáknál
@JsonIgnoreProperties(ignoreUnknown = true)
public record AboutUpdateRequest(
        String bio,
        String avatar,
        String avatarColor,
        String className) {

}
