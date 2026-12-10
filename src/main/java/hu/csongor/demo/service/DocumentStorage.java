package hu.csongor.demo.service;

import hu.csongor.demo.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

// Az igazoló dokumentumok tárolása a lemezen. Biztonsági szabályok:
//   - legfeljebb 5 MB;
//   - a típust a fájl tartalma (az első bájtok) dönti el, nem a kliens által küldött név vagy típus: csak PDF, PNG, JPEG;
//   - a lemezen véletlen nevet kap (UUID + a felismert kiterjesztés), így a kliens nem tud útvonalat vagy felülírást kierőszakolni;
//   - a mappa nem szolgálódik ki közvetlenül (a letöltés csak admin végponton át lesz lehetséges).
@Component
public class DocumentStorage {

    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final int MAX_ORIGINAL_NAME_LENGTH = 100;
    private static final String FIELD = "document";

    private final Path root;

    public DocumentStorage(@Value("${edusphere.upload-dir:uploads/school-documents}") String directory) {
        this.root = Path.of(directory).toAbsolutePath().normalize();
    }

    // Hibák: 400 (üres, túl nagy vagy nem engedélyezett típus; field = "document")
    public StoredDocument store(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, FIELD, "Tölts fel igazoló dokumentumot");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, FIELD, "A fájl legfeljebb 5 MB lehet");
        }

        String extension = detectExtension(file);
        String storedName = UUID.randomUUID() + extension;

        try {
            Files.createDirectories(root);
            try (InputStream content = file.getInputStream()) {
                Files.copy(content, root.resolve(storedName));
            }
        } catch (IOException exception) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, FIELD, "A fájl mentése nem sikerült");
        }
        return new StoredDocument(storedName, cleanOriginalName(file.getOriginalFilename()), file.getSize());
    }

    // A mentett fájl törlése (visszavonáskor, vagy ha a kérelem mentése közben hiba történt). Nem dob hibát.
    public void delete(String storedName) {

        if (storedName == null || storedName.isBlank()) {
            return;
        }
        try {
            Files.deleteIfExists(root.resolve(storedName).normalize());
        } catch (IOException ignored) {
            // a maradék fájl nem akadályozza a működést
        }
    }

    // A mentett fájl tartalma és típusa (a típus a kiterjesztésből jön, amit mi adtunk a mentéskor). Hiba: 404
    public DocumentContent load(String storedName) {

        if (storedName == null || storedName.isBlank()) {
            throw new ApiException(HttpStatus.NOT_FOUND, null, "A dokumentum nem található!");
        }
        Path file = root.resolve(storedName).normalize();
        if (!file.startsWith(root) || !Files.isRegularFile(file)) {
            throw new ApiException(HttpStatus.NOT_FOUND, null, "A dokumentum nem található!");
        }
        try {
            return new DocumentContent(Files.readAllBytes(file), contentTypeOf(storedName));
        } catch (IOException exception) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, null, "A dokumentum olvasása nem sikerült");
        }
    }

    private String contentTypeOf(String storedName) {

        if (storedName.endsWith(".pdf")) {
            return "application/pdf";
        }
        return storedName.endsWith(".png") ? "image/png" : "image/jpeg";
    }

    // A fájl első bájtjai alapján: PDF, PNG vagy JPEG, különben 400
    private String detectExtension(MultipartFile file) {

        byte[] head = new byte[8];
        int read;
        try (InputStream content = file.getInputStream()) {
            read = content.readNBytes(head, 0, head.length);
        } catch (IOException exception) {
            throw new ApiException(HttpStatus.BAD_REQUEST, FIELD, "A fájl nem olvasható");
        }

        if (startsWith(head, read, new int[]{0x25, 0x50, 0x44, 0x46, 0x2D})) {
            return ".pdf";
        }
        if (startsWith(head, read, new int[]{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A})) {
            return ".png";
        }
        if (startsWith(head, read, new int[]{0xFF, 0xD8, 0xFF})) {
            return ".jpg";
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, FIELD, "Csak PDF, PNG vagy JPG fájl tölthető fel");
    }

    private boolean startsWith(byte[] head, int read, int[] signature) {

        if (read < signature.length) {
            return false;
        }
        for (int index = 0; index < signature.length; index++) {
            if ((head[index] & 0xFF) != signature[index]) {
                return false;
            }
        }
        return true;
    }

    // Csak a megjelenítéshez: útvonal nélküli, ártalmatlan karakterekből álló, rövid név
    private String cleanOriginalName(String originalName) {

        String name = originalName == null ? "" : originalName;
        name = name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
        name = name.replaceAll("[^\\p{L}\\p{N}._ -]", "_").trim();
        if (name.isEmpty()) {
            name = "dokumentum";
        }
        return name.length() > MAX_ORIGINAL_NAME_LENGTH ? name.substring(0, MAX_ORIGINAL_NAME_LENGTH) : name;
    }
}
