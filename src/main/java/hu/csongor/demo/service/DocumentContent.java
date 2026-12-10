package hu.csongor.demo.service;

// Egy eltárolt dokumentum tartalma és MIME-típusa (a letöltéshez).
public record DocumentContent(byte[] content, String contentType) {
}
