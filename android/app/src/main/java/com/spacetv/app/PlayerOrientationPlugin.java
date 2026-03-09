package com.spacetv.app;

import android.content.pm.ActivityInfo;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "PlayerOrientation")
public class PlayerOrientationPlugin extends Plugin {
    private void hideSystemBars() {
        if (getActivity() == null) return;

        WindowCompat.setDecorFitsSystemWindows(getActivity().getWindow(), false);
        WindowInsetsControllerCompat controller = new WindowInsetsControllerCompat(getActivity().getWindow(), getActivity().getWindow().getDecorView());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }

    private void showSystemBars() {
        if (getActivity() == null) return;

        WindowCompat.setDecorFitsSystemWindows(getActivity().getWindow(), false);
        WindowInsetsControllerCompat controller = new WindowInsetsControllerCompat(getActivity().getWindow(), getActivity().getWindow().getDecorView());
        controller.show(WindowInsetsCompat.Type.systemBars());
    }

    @PluginMethod
    public void lockLandscape(PluginCall call) {
        if (getActivity() != null) {
            getActivity().runOnUiThread(() -> {
                getActivity().setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                hideSystemBars();
            });
        }
        call.resolve();
    }

    @PluginMethod
    public void unlockOrientation(PluginCall call) {
        if (getActivity() != null) {
            getActivity().runOnUiThread(() -> {
                getActivity().setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                showSystemBars();
            });
        }
        call.resolve();
    }

    @PluginMethod
    public void enterImmersive(PluginCall call) {
        if (getActivity() != null) {
            getActivity().runOnUiThread(this::hideSystemBars);
        }
        call.resolve();
    }

    @PluginMethod
    public void exitImmersive(PluginCall call) {
        if (getActivity() != null) {
            getActivity().runOnUiThread(this::showSystemBars);
        }
        call.resolve();
    }
}
