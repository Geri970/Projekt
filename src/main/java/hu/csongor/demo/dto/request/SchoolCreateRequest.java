package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// Iskola alapítási kérelem adatai (a kérés "data" része; az igazoló dokumentum külön "document" fájl-rész).
// A kérelmező (founderId) az admin jóváhagyása után tanár lesz.
@JsonIgnoreProperties(ignoreUnknown = true)
public record SchoolCreateRequest(
        Integer founderId,
        String name,
        String omAzonosito,
        String intezmenyTipus,
        String fenntarto,
        String weboldal,
        String iranyitoszam,
        String varos,
        String utca,
        String titkarsagTelefon,
        String iskolaEmail,
        String igazgatoNev,
        String igazgatohelyettesNev,
        String igazgatoEmail,
        String kerelmezoNev,
        String beosztas,
        String kerelmezoTelefon,
        String kerelmezoEmail,
        Boolean adatkezelesElfogadva,
        Boolean nyilatkozatElfogadva) {

    // A szövegek szélső szóközei nélküli másolat (a hiányzó érték üres szöveg lesz, a jelölőnégyzet false)
    public SchoolCreateRequest trimmed() {
        return new SchoolCreateRequest(
                founderId, text(name), text(omAzonosito), text(intezmenyTipus), text(fenntarto), text(weboldal),
                text(iranyitoszam), text(varos), text(utca), text(titkarsagTelefon), text(iskolaEmail),
                text(igazgatoNev), text(igazgatohelyettesNev), text(igazgatoEmail), text(kerelmezoNev), text(beosztas),
                text(kerelmezoTelefon), text(kerelmezoEmail),
                Boolean.TRUE.equals(adatkezelesElfogadva), Boolean.TRUE.equals(nyilatkozatElfogadva));
    }

    private static String text(String value) {
        return value == null ? "" : value.trim();
    }
}
