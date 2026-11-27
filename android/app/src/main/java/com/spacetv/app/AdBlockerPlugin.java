package com.spacetv.app;

import android.graphics.Bitmap;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.getcapacitor.Bridge;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@CapacitorPlugin(name = "AdBlocker")
public class AdBlockerPlugin extends Plugin {

    private static final Set<String> BLOCKED_HOSTS = new HashSet<>(Arrays.asList(
        "googlesyndication.com",
        "googleadservices.com",
        "doubleclick.net",
        "adservice.google.com",
        "pagead2.googlesyndication.com",
        "tpc.googlesyndication.com",
        "ads.google.com",
        "aclib.net",
        "adcash.com",
        "ad-maven.com",
        "onesignal.com",
        "clarity.ms",
        "yandex.ru",
        "mc.yandex.com",
        "exoclick.com",
        "propellerads.com",
        "popads.net",
        "popcash.net",
        "hilltopads.com"
    ));

    private static final List<String> BLOCKED_URL_PATTERNS = Arrays.asList(
        "/api/venus",
        "/popunder",
        "/popup",
        "/redirect",
        "/track",
        "/click",
        "/ad/",
        "/ads/",
        "/advert",
        "/sponsor"
    );

    @Override
    public void load() {
        super.load();

        Bridge bridge = getBridge();
        if (bridge == null || bridge.getWebView() == null) return;

        WebView webView = bridge.getWebView();
        WebViewClient originalClient = webView.getWebViewClient();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String url = uri.toString().toLowerCase();
                String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";

                if (BLOCKED_HOSTS.contains(host)) {
                    return true;
                }

                for (String pattern : BLOCKED_URL_PATTERNS) {
                    if (url.contains(pattern)) {
                        return true;
                    }
                }

                if (url.startsWith("javascript:") || url.startsWith("intent:")) {
                    return true;
                }

                // Allow vidlink and our own domains
                if (host.endsWith("vidlink.pro") || host.endsWith("vidsrc.pro")
                    || host.endsWith("bshipella.workers.dev") || host.endsWith("spacetv.app")
                    || host.equals("localhost") || host.equals("127.0.0.1")) {
                    return false;
                }

                // Block all other external URLs (prevents Chrome opens)
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String url = uri.toString().toLowerCase();
                String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";

                if (BLOCKED_HOSTS.contains(host)) {
                    return new WebResourceResponse("text/plain", "utf-8", null);
                }

                for (String pattern : BLOCKED_URL_PATTERNS) {
                    if (url.contains(pattern)) {
                        return new WebResourceResponse("text/plain", "utf-8", null);
                    }
                }

                return originalClient.shouldInterceptRequest(view, request);
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);

                String js = "javascript:(function(){" +
                    "window.open=function(){return null;};" +
                    "setInterval(function(){" +
                    "var ads=document.querySelectorAll('[class*=ad],[id*=ad],[class*=popup],[id*=popup],[class*=overlay],[data-ad],[data-popunder]');" +
                    "ads.forEach(function(el){el.remove();});" +
                    "var fixed=document.querySelectorAll('*');" +
                    "for(var i=0;i<fixed.length;i++){" +
                    "try{var s=window.getComputedStyle(fixed[i]);" +
                    "if(s.position==='fixed'&&parseInt(s.zIndex)>999){fixed[i].remove();}}catch(e){}" +
                    "}" +
                    "},2000);" +
                    "})()";

                view.evaluateJavascript(js, null);
            }
        });
    }
}
