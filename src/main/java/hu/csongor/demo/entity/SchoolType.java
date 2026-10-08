package hu.csongor.demo.entity;

import java.util.Set;

// Az intézmény típusa (az iskolak.institution_type oszlopban szövegként tárolva). A front-end ezekhez rendel feliratot.
public final class SchoolType {

    public static final Set<String> ALL = Set.of(
            "ALTALANOS_ISKOLA", "GIMNAZIUM", "TECHNIKUM", "SZAKGIMNAZIUM", "SZAKKEPZO_ISKOLA", "EGYEB");

    private SchoolType() {
    }
}
