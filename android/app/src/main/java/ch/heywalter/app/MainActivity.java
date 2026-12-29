package ch.heywalter.app;

import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {

    private static final long AWAY_MS = 60 * 60 * 1000; // away this long, a later version is used without a restart

    private volatile Site site; // its files, from the phone
    private long leftAt;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    @Override
    protected void load() {
        site = new Site(this);
        super.load();
        bridge.setWebViewClient(new SiteClient(bridge));
        // Capacitor has just started loading with its own client: again, with ours
        bridge.getWebView().loadUrl(bridge.getAppUrl());
    }

    @Override
    public void onStart() {
        super.onStart();
        if (bridge == null) return; // no WebView on this phone
        if (site.hasNewer() && SystemClock.elapsedRealtime() - leftAt > AWAY_MS) {
            site = new Site(this);
            bridge.getWebView().reload(); // the same address: the hike that was open still is
        }
        site.update();
    }

    @Override
    public void onStop() {
        super.onStop();
        leftAt = SystemClock.elapsedRealtime();
    }

    private class SiteClient extends BridgeWebViewClient {

        SiteClient(Bridge bridge) {
            super(bridge);
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            WebResourceResponse answer = site.answer(request);
            return answer != null ? answer : super.shouldInterceptRequest(view, request);
        }
    }
}
