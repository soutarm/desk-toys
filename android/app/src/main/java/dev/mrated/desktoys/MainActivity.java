package dev.mrated.desktoys;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.util.Arrays;

/**
 * A frame around the website. The toys come from the site, so they are always the newest, and the site's own sw.js keeps a copy for
 * playing without a connection. The app also carries a copy, in assets/site, for when there has never been a connection.
 */
public class MainActivity extends Activity {
    private static final String HOST = "desktoys.mrated.dev", HOME = "https://" + HOST + "/";
    private static final int CAMERA = 1;

    private WebView web;
    private volatile boolean unreachable;       // the site could not be loaded, so use the copy in the app
    private PermissionRequest asking;           // the page waiting to use the camera

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (Build.VERSION.SDK_INT >= 28) {      // use the part of the screen beside the camera hole as well
            WindowManager.LayoutParams look = getWindow().getAttributes();
            look.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(look);
        }
        open();
    }

    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.wall));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setTextZoom(100);
        settings.setUserAgentString(settings.getUserAgentString() + " DeskToysApp/" + BuildConfig.NUMBER);
        web.addJavascriptInterface(new Feel(), "DeskToysApp");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Permissions());
        setContentView(web);
        web.loadUrl(HOME);
    }

    private static boolean isOurs(Uri address) {
        return "https".equals(address.getScheme()) && HOST.equals(address.getHost());
    }

    private boolean offline() {
        ConnectivityManager net = getSystemService(ConnectivityManager.class);
        return unreachable || net == null || net.getActiveNetwork() == null;
    }

    private class Pages extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri address = request.getUrl();
            if (isOurs(address)) return false;
            if ("https".equals(address.getScheme())) {               // anything else opens in the browser
                try { startActivity(new Intent(Intent.ACTION_VIEW, address)); } catch (ActivityNotFoundException nothingToOpenIt) { /* stay here */ }
            }
            return true;
        }

        // Only reached for what the site's own offline copy did not answer
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (!isOurs(request.getUrl()) || !"GET".equals(request.getMethod()) || !offline()) return null;
            String path = request.getUrl().getPath();
            if (path == null || path.isEmpty() || path.endsWith("/")) path = (path == null || path.isEmpty() ? "/" : path) + "index.html";
            try {
                String type = typeOf(path);
                return new WebResourceResponse(type, type.startsWith("image/png") || type.startsWith("font/") ? null : "utf-8", getAssets().open("site" + path));
            } catch (IOException missing) {
                return null;
            }
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame() && isOurs(request.getUrl()) && !unreachable) {
                unreachable = true;
                view.loadUrl(request.getUrl().toString());
            }
        }

        // Android can close the page to free memory. Start again instead of closing the app.
        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view == web) { open(); view.destroy(); }          // the new page takes the old one's place first
            return true;
        }
    }

    private static String typeOf(String path) {
        switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "woff2": return "font/woff2";
            case "webmanifest": return "application/manifest+json";
            default: return "text/plain";
        }
    }

    private class Permissions extends WebChromeClient {
        @Override
        public void onPermissionRequest(PermissionRequest request) {
            boolean camera = Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE);
            if (!camera || !isOurs(request.getOrigin())) { request.deny(); return; }
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) { allowCamera(request); return; }
            asking = request;
            requestPermissions(new String[] {Manifest.permission.CAMERA}, CAMERA);
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest request) {
            if (request == asking) asking = null;
        }
    }

    private static void allowCamera(PermissionRequest request) {
        request.grant(new String[] {PermissionRequest.RESOURCE_VIDEO_CAPTURE});
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] answers) {
        super.onRequestPermissionsResult(code, names, answers);
        if (code != CAMERA || asking == null) return;
        if (answers.length > 0 && answers[0] == PackageManager.PERMISSION_GRANTED) allowCamera(asking); else asking.deny();
        asking = null;
    }

    /** What the page can reach as window.DeskToysApp. fidget-block/js/input/buzz.js uses it. */
    private class Feel {
        /** Both are lists with commas. times: milliseconds. strengths: 0 to 255, one for each time. */
        @JavascriptInterface
        public void feel(String times, String strengths) {
            Vibrator motor = getSystemService(Vibrator.class);
            if (motor == null || !motor.hasVibrator()) return;
            try {
                String[] t = times.split(","), s = strengths.split(",");
                if (t.length != s.length || t.length > 12) return;
                long[] howLong = new long[t.length];
                int[] howStrong = new int[t.length];
                for (int i = 0; i < t.length; i++) {
                    howLong[i] = Math.max(0, Math.min(500, Long.parseLong(t[i])));
                    howStrong[i] = Math.max(0, Math.min(255, Integer.parseInt(s[i])));
                }
                motor.vibrate(VibrationEffect.createWaveform(howLong, howStrong, -1));
            } catch (IllegalArgumentException notNumbers) { /* nothing to feel */ }
        }
    }

    // The whole screen, without the bars. A swipe from the edge brings them back for a moment.
    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) return;
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars == null) return;
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onBackPressed() {                // from a toy to the desk, and from the desk out of the app
        boolean atDesk = HOME.equals(web.getUrl());         // the home button is a link, so the toys played with are still behind the desk
        if (!atDesk && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); unreachable = false; web.onResume(); }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
