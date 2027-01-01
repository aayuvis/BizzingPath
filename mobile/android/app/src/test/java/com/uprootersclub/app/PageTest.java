package com.uprootersclub.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class PageTest {

    @Test
    public void screensOpenTheirOwnPage() {
        assertEquals("/index.html", Page.file("/"));
        assertEquals("/library/index.html", Page.file("/library/"));
        assertEquals("/library/index.html", Page.file("/library"));
        assertEquals("/lesson/IN-L0-0.3/index.html", Page.file("/lesson/IN-L0-0.3/"));
        assertEquals("/lesson/IN-L0-0.3/index.html", Page.file("/lesson/IN-L0-0.3"));
    }

    @Test
    public void filesStayFiles() {
        assertNull(Page.file("/lesson/IN-L0-0.3.txt"));
        assertNull(Page.file("/art/one.webp"));
        assertNull(Page.file("/fonts/a.woff2"));
        assertNull(Page.file("/_capacitor_file_/a"));
    }
}
