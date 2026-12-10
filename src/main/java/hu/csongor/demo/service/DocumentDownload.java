package hu.csongor.demo.service;

// Az adminnak kiadott dokumentum: tartalom, MIME-típus és az eredeti (megjeleníthető) fájlnév.
public record DocumentDownload(byte[] content, String contentType, String fileName) {
}
