package hu.csongor.demo.service;

// Egy eltárolt dokumentum adatai: a lemezen használt név, a megjeleníthető eredeti név és a méret bájtban.
public record StoredDocument(String storedName, String originalName, long size) {
}