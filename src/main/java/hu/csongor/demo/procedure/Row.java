package hu.csongor.demo.procedure;

import java.time.LocalDateTime;
import java.util.Date;

// Egy eredménysor a tárolt eljárásból. Az oszlopokat sorszám szerint olvassuk (0-tól), a SELECT sorrendjében.
// A JDBC-illesztő az azonos SQL-típust is többféle Java típusként adhatja (pl. TINYINT: Boolean vagy Integer), ezért a
// metódusok átalakítanak. Az SQL NULL értéke Java null.
public class Row {

    private final Object[] values;

    public Row(Object[] values) {
        this.values = values;
    }

    public Integer integer(int index) {
        return values[index] == null ? null : ((Number) values[index]).intValue();
    }

    public Long longValue(int index) {
        return values[index] == null ? null : ((Number) values[index]).longValue();
    }

    public String string(int index) {
        return values[index] == null ? null : values[index].toString();
    }

    // Az SQL logikai érték 0/1 szám vagy Boolean lehet
    public boolean bool(int index) {

        Object value = values[index];
        if (value instanceof Boolean flag) {
            return flag;
        }
        return value != null && ((Number) value).intValue() != 0;
    }

    public LocalDateTime dateTime(int index) {

        Object value = values[index];
        if (value == null) {
            return null;
        }
        if (value instanceof LocalDateTime dateTime) {
            return dateTime;
        }
        if (value instanceof java.sql.Timestamp timestamp) {
            return timestamp.toLocalDateTime();
        }
        if (value instanceof Date date) {
            return new java.sql.Timestamp(date.getTime()).toLocalDateTime();
        }
        throw new IllegalStateException("Ismeretlen időtípus: " + value.getClass());
    }
}
