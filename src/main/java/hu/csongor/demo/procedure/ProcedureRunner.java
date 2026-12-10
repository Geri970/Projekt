package hu.csongor.demo.procedure;

import jakarta.persistence.EntityManager;
import jakarta.persistence.ParameterMode;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.StoredProcedureQuery;
import org.springframework.stereotype.Component;

import java.util.List;

// Tárolt eljárások hívása egy helyen. A szolgáltatások nem írnak SQL-t, csak az eljárás nevét és a paramétereit adják meg.
// A paraméterek sorrendje egyezik az eljárás fejlécével. A paraméter típusát az értékéből következtetjük;
// a null érték szövegként megy át (az eljárásokban csak szöveges paraméter lehet null).
// A hívások a hívó service tranzakciójában futnak (írásnál a service legyen @Transactional).
@Component
public class ProcedureRunner {

    @PersistenceContext
    private EntityManager entityManager;

    // Eljárás, amely eredménysorokat ad vissza (SELECT)
    public List<Row> query(String procedure, Object... parameters) {

        return prepare(procedure, parameters).getResultList().stream()
                .map(this::toRow)
                .toList();
    }

    // Eljárás, amely csak módosít (INSERT / UPDATE), eredmény nélkül
    public void execute(String procedure, Object... parameters) {
        prepare(procedure, parameters).execute();
    }

    private StoredProcedureQuery prepare(String procedure, Object[] parameters) {

        StoredProcedureQuery query = entityManager.createStoredProcedureQuery(procedure);
        for (int index = 0; index < parameters.length; index++) {
            Object value = parameters[index];
            query.registerStoredProcedureParameter(index + 1, value == null ? String.class : value.getClass(), ParameterMode.IN);
            query.setParameter(index + 1, value);
        }
        return query;
    }

    // Egy oszlopos eredménynél a sor maga az érték, többnél tömb
    private Row toRow(Object raw) {
        return new Row(raw instanceof Object[] values ? values : new Object[]{raw});
    }
}
