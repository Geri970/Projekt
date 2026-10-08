package hu.csongor.demo.dto.response;

import java.time.LocalDateTime;

// Egy alapítási kérelem teljes adata (a kérelmezőnek és az adminnak; személyes adatot is tartalmaz).
// azonosito: pl. "EDU-K-2026-0142"; cim: pl. "4024 Debrecen, Kossuth utca 12."; a dokumentum fájlnevét a szerver nem adja ki.
public record SchoolRequestResponse(
        Integer id,
        String azonosito,
        String statusz,
        String name,
        String omAzonosito,
        String intezmenyTipus,
        String fenntarto,
        String weboldal,
        String iranyitoszam,
        String varos,
        String utca,
        String cim,
        String titkarsagTelefon,
        String iskolaEmail,
        String igazgatoNev,
        String igazgatohelyettesNev,
        String igazgatoEmail,
        String kerelmezoNev,
        String beosztas,
        String kerelmezoTelefon,
        String kerelmezoEmail,
        String dokumentumNev,
        Long dokumentumMeret,
        String elutasitasOka,
        LocalDateTime createdAt,
        LocalDateTime decidedAt) {
}
