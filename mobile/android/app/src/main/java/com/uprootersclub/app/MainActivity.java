package com.uprootersclub.app;

import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.util.Map;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        bridge.setWebViewClient(new Pages());
    }

    /** Every screen is its own page (library/index.html). Capacitor alone would open the front page for all of them. */
    private class Pages extends BridgeWebViewClient {

        Pages() {
            super(MainActivity.this.bridge);
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String page = "localhost".equals(url.getHost()) ? Page.file(url.getPath()) : null;
            if (page == null) return super.shouldInterceptRequest(view, request);
            return super.shouldInterceptRequest(view, new At(request, url.buildUpon().path(page).build()));
        }
    }

    /** The same request, for another file. */
    private record At(WebResourceRequest from, Uri url) implements WebResourceRequest {
        @Override public Uri getUrl() { return url; }
        @Override public boolean isForMainFrame() { return from.isForMainFrame(); }
        @Override public boolean isRedirect() { return from.isRedirect(); }
        @Override public boolean hasGesture() { return from.hasGesture(); }
        @Override public String getMethod() { return from.getMethod(); }
        @Override public Map<String, String> getRequestHeaders() { return from.getRequestHeaders(); }
    }
}
