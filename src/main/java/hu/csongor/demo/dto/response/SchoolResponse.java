package hu.csongor.demo.dto.response;

// Egy iskola nyilvános adatai a listákhoz (nincs benne személyes adat). statusz: "PENDING" / "APPROVED" / "REJECTED".
// intezmenyTipus és omAzonosito a régi iskoláknál null.
public record SchoolResponse(
        Integer id,
        String name,
        String varos,
        String intezmenyTipus,
        String omAzonosito,
        String statusz,
        Long szakkorokSzama,
        Long tanarokSzama,
        Long diakokSzama) {
}
