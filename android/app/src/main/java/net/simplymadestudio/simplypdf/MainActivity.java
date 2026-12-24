package net.simplymadestudio.simplypdf;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.content.res.Resources;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.splashscreen.SplashScreenViewProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    private static final String TAG = "SimplyPDF";
    static final String PREFS = "simply-pdf-chrome";

    /** Longest the launch screen waits for the web app (a safety net, never normally reached). */
    private static final long MAX_LAUNCH_HOLD_MS = 6000;
    /** Longest to wait for the WebView to confirm it can show the page. */
    private static final long MAX_DRAW_WAIT_MS = 500;
    private static final long LAUNCH_FADE_MS = 220;

    private final Handler main = new Handler(Looper.getMainLooper());
    /** Android's own launch screen, once it has been handed to us. */
    private SplashScreenViewProvider systemLaunch;
    /** Our copy of it, underneath, for launches where Android shows none. */
    private View launchCover;
    private boolean launchDone = false;
    private int chromeColor;
    private boolean chromeDark;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The launch, with nothing blank or black in it:
        //   1. Android shows its launch screen (the app icon on the theme colour).
        //   2. Our first frame is a copy of it (launchCover), and Android hands us
        //      its own launch screen on top. Both stay while the WebView starts
        //      and warms up underneath.
        //   3. The page says it's ready, the WebView confirms it can show it
        //      (markWebReady), the launch screen fades, the animation starts.
        // Don't go back to setKeepOnScreenCondition: it stops the window drawing,
        // so the WebView couldn't warm up and showed a blank frame when released.
        SplashScreen splash = SplashScreen.installSplashScreen(this);

        registerPlugin(AppThemePlugin.class);
        loadSavedChrome();

        super.onCreate(savedInstanceState);

        addLaunchCover();
        splash.setOnExitAnimationListener(this::holdSystemLaunch);
        main.postDelayed(this::endLaunch, MAX_LAUNCH_HOLD_MS);

        paintChrome();
        // Capacitor's SystemBars plugin styles the bars from the phone's
        // light/dark mode once it loads (posted to the main thread). Post ours
        // after it, so the app's own theme wins.
        bridge.executeOnMainThread(this::paintChrome);

        // If the WebView's renderer dies (usually out of memory on a very large
        // PDF), Android closes the whole app unless someone handles it. Handle it:
        // throw the dead WebView away and start the screen again, so the person
        // lands back on the home screen instead of watching the app vanish.
        bridge.addWebViewListener(
            new WebViewListener() {
                @Override
                public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                    Log.w(TAG, "WebView renderer gone (crashed=" + detail.didCrash() + "); recreating the screen");
                    if (view.getParent() instanceof ViewGroup) {
                        ((ViewGroup) view.getParent()).removeView(view);
                    }
                    view.destroy();
                    runOnUiThread(MainActivity.this::recreate);
                    return true;
                }
            }
        );
    }

    @Override
    public void onResume() {
        super.onResume();
        paintChrome();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        // SystemBars re-applies the phone's light/dark style on a configuration
        // change (e.g. the phone switching to dark mode); put the app theme back.
        super.onConfigurationChanged(newConfig);
        paintChrome();
    }

    @Override
    public void onDestroy() {
        main.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    /**
     * Called by AppThemePlugin (main thread) once the page's first frame is ready.
     * Waits until the WebView can really show it, then ends the launch screen and
     * runs {@code shown}, which starts the launch animation.
     */
    void markWebReady(Runnable shown) {
        final boolean[] done = { false };
        Runnable go = () -> {
            if (done[0]) return;
            done[0] = true;
            endLaunch();
            shown.run();
        };
        WebView web = bridge == null ? null : bridge.getWebView();
        if (web == null) {
            go.run();
            return;
        }
        web.postVisualStateCallback(
            1,
            new WebView.VisualStateCallback() {
                @Override
                public void onComplete(long requestId) {
                    // The next draw holds the page: let that draw happen first.
                    web.invalidate();
                    web.postOnAnimation(() -> web.postOnAnimation(go));
                }
            }
        );
        main.postDelayed(go, MAX_DRAW_WAIT_MS);
    }

    /** Same picture as Android's launch screen: the mark on its round tile, on the theme colour. */
    private void addLaunchCover() {
        float dp = getResources().getDisplayMetrics().density;
        GradientDrawable tile = new GradientDrawable();
        tile.setShape(GradientDrawable.OVAL);
        tile.setColor(getColor(R.color.ic_launcher_background));
        View circle = new View(this);
        circle.setBackground(tile);
        ImageView mark = new ImageView(this);
        mark.setImageResource(R.mipmap.ic_launcher_foreground);

        FrameLayout cover = new FrameLayout(this);
        cover.setBackgroundColor(chromeColor);
        cover.setClickable(true); // nothing underneath can be tapped yet
        cover.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        // Android's launch icon sizes: a 160 dp circle, the 240 dp icon canvas over it.
        cover.addView(circle, new FrameLayout.LayoutParams(Math.round(160 * dp), Math.round(160 * dp), Gravity.CENTER));
        cover.addView(mark, new FrameLayout.LayoutParams(Math.round(240 * dp), Math.round(240 * dp), Gravity.CENTER));
        launchCover = cover;
        ((ViewGroup) getWindow().getDecorView()).addView(
            cover,
            new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        );
    }

    /** Android's launch screen is ours now: keep it until the page can be shown. */
    private void holdSystemLaunch(SplashScreenViewProvider provider) {
        systemLaunch = provider;
        paintChrome(); // the hand-over resets the bar icons
        if (launchDone) fadeSystemLaunch();
    }

    /** Fades the launch screen into the page underneath. Runs once. */
    private void endLaunch() {
        if (launchDone) return;
        launchDone = true;
        if (systemLaunch != null) {
            // Identical pictures: drop the copy, fade the one on top.
            removeLaunchCover();
            fadeSystemLaunch();
        } else if (launchCover != null) {
            launchCover.animate().alpha(0f).setDuration(LAUNCH_FADE_MS).withLayer().withEndAction(this::removeLaunchCover).start();
        }
    }

    private void fadeSystemLaunch() {
        final SplashScreenViewProvider provider = systemLaunch;
        systemLaunch = null;
        if (provider == null) return;
        provider
            .getView()
            .animate()
            .alpha(0f)
            .setDuration(LAUNCH_FADE_MS)
            .withLayer()
            .withEndAction(() -> {
                provider.remove();
                paintChrome(); // removing it can reset the bar icons too
            })
            .start();
    }

    private void removeLaunchCover() {
        View cover = launchCover;
        launchCover = null;
        if (cover != null && cover.getParent() instanceof ViewGroup) ((ViewGroup) cover.getParent()).removeView(cover);
    }

    /**
     * Called by AppThemePlugin whenever the app theme is applied. Saves it, so the
     * next launch starts in the same colour, and paints the window and bars now.
     */
    void setChrome(int color, boolean dark, String theme) {
        chromeColor = color;
        chromeDark = dark;
        paintChrome();
        // The web app reports its theme on every launch. Only write and only
        // tell Android about the launch screen when something actually changed:
        // that keeps calls into the system out of the launch path entirely.
        SharedPreferences prefs = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean themeChanged = !theme.equals(prefs.getString("theme", null));
        if (themeChanged || prefs.getInt("color", 0) != color || prefs.getBoolean("dark", !dark) != dark) {
            prefs.edit().putInt("color", color).putBoolean("dark", dark).putString("theme", theme).apply();
        }
        if (themeChanged) rememberLaunchScreen(theme);
    }

    private void loadSavedChrome() {
        SharedPreferences prefs = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean phoneDark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        if (!prefs.contains("color") || "system".equals(prefs.getString("theme", "system"))) {
            // Nothing saved yet, or "Match device", which follows the phone and may
            // have changed since last time: the app's own default, Paper or Midnight Slate.
            chromeColor = phoneDark ? 0xFF303D59 : 0xFFEBECEE;
            chromeDark = phoneDark;
        } else {
            chromeColor = prefs.getInt("color", 0xFFEBECEE);
            chromeDark = prefs.getBoolean("dark", false);
        }
    }

    /**
     * Window, WebView and system bars all in the app theme colour, with status
     * and navigation bar icons that stay readable on it.
     */
    @SuppressWarnings("deprecation")
    private void paintChrome() {
        Window window = getWindow();
        window.setBackgroundDrawable(new ColorDrawable(chromeColor));
        window.getDecorView().setBackgroundColor(chromeColor);
        if (bridge != null && bridge.getWebView() != null) {
            bridge.getWebView().setBackgroundColor(chromeColor);
        }
        if (launchCover != null) launchCover.setBackgroundColor(chromeColor);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
        bars.setAppearanceLightStatusBars(!chromeDark);
        bars.setAppearanceLightNavigationBars(!chromeDark);
        // Android 14 and older draw the bars in their own colour (15+ draws the app behind them).
        if (Build.VERSION.SDK_INT < 35) {
            window.setStatusBarColor(chromeColor);
            window.setNavigationBarColor(chromeColor);
        }
    }

    /** Android 13+: show this theme's launch screen colour next time the app opens. */
    private void rememberLaunchScreen(String theme) {
        if (Build.VERSION.SDK_INT < 33) return;
        int id = "system".equals(theme) ? 0 : getResources().getIdentifier("SplashTheme." + theme, "style", getPackageName());
        try {
            getSplashScreen().setSplashScreenTheme(id == 0 ? Resources.ID_NULL : id);
        } catch (RuntimeException e) {
            Log.w(TAG, "Could not set the launch screen theme", e);
        }
    }
}
