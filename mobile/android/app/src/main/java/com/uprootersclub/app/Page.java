package com.uprootersclub.app;

/** Which file a screen's address is. Lesson addresses have a dot in them (/lesson/IN-L0-0.3/), so the dot alone proves nothing. */
final class Page {

    private Page() {}

    /** The page's file, or null when the address is already a file, or Capacitor's own. */
    static String file(String path) {
        if (path == null || path.isEmpty()) return "/index.html";
        if (path.startsWith("/_capacitor_")) return null;
        if (path.endsWith("/")) return path + "index.html";
        String last = path.substring(path.lastIndexOf('/') + 1);
        int dot = last.lastIndexOf('.');
        boolean named = dot >= 0 && last.substring(dot + 1).matches("[a-z][a-z0-9]*");
        return named ? null : path + "/index.html";
    }
}
