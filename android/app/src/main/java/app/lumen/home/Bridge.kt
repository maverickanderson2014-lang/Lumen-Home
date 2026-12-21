package app.lumen.home

import android.Manifest
import android.app.Activity
import android.app.ActivityOptions
import android.app.NotificationManager
import android.bluetooth.BluetoothManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.location.Location
import android.location.LocationManager
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.BatteryManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.AlarmClock
import android.provider.CalendarContract
import android.provider.MediaStore
import android.provider.Settings
import android.provider.Telephony
import android.telephony.TelephonyManager
import android.view.inputmethod.InputMethodManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject

class Bridge(private val act: Activity, private val wv: WebView) {

    private val ctx: Context = act.applicationContext
    private val ui = Handler(Looper.getMainLooper())
    private val pm: PackageManager = ctx.packageManager
    private val prefs = ctx.getSharedPreferences("lumen", Context.MODE_PRIVATE)

    @Volatile var insetsJson: String = "{\"top\":28,\"bottom\":20,\"kb\":0}"
    @Volatile private var torchOn = false
    private var torchId: String? = null

    private val torchCb = object : CameraManager.TorchCallback() {
        override fun onTorchModeChanged(cameraId: String, enabled: Boolean) {
            if (cameraId == torchId) {
                torchOn = enabled
                js("status", "0")
            }
        }
    }

    init {
        try {
            val cm = ctx.getSystemService(CameraManager::class.java)
            torchId = cm.cameraIdList.firstOrNull {
                cm.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
            }
            cm.registerTorchCallback(torchCb, ui)
        } catch (_: Exception) {}
    }

    fun release() {
        try { ctx.getSystemService(CameraManager::class.java).unregisterTorchCallback(torchCb) } catch (_: Exception) {}
    }

    fun js(type: String, json: String) {
        ui.post {
            try {
                wv.evaluateJavascript("window.onNative&&window.onNative(" + JSONObject.quote(type) + "," + json + ")", null)
            } catch (_: Exception) {}
        }
    }

    private fun start(i: Intent): Boolean {
        return try {
            act.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            true
        } catch (_: Exception) {
            false
        }
    }

    private val d: Float get() = act.resources.displayMetrics.density

    // ---------- apps ----------

    @JavascriptInterface
    fun apps(): String {
        val arr = JSONArray()
        val main = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val list = try { pm.queryIntentActivities(main, 0) } catch (_: Exception) { emptyList() }
        for (ri in list) {
            val ai = ri.activityInfo ?: continue
            if (ai.packageName == ctx.packageName) continue
            val o = JSONObject()
            o.put("id", ai.packageName + "/" + ai.name)
            o.put("pkg", ai.packageName)
            o.put("cls", ai.name)
            o.put("label", ri.loadLabel(pm)?.toString() ?: ai.packageName)
            val app = ai.applicationInfo
            o.put("cat", if (Build.VERSION.SDK_INT >= 26) app.category else -1)
            o.put("sys", (app.flags and ApplicationInfo.FLAG_SYSTEM) != 0)
            try {
                val pi = pm.getPackageInfo(ai.packageName, 0)
                o.put("installed", pi.firstInstallTime)
                o.put("updated", pi.lastUpdateTime)
            } catch (_: Exception) {
                o.put("installed", 0)
                o.put("updated", 0)
            }
            arr.put(o)
        }
        return arr.toString()
    }

    private fun pkgFor(i: Intent): String? {
        return try {
            val r = pm.resolveActivity(i, PackageManager.MATCH_DEFAULT_ONLY)
            val p = r?.activityInfo?.packageName
            if (p != null && p != "android" && !p.contains("resolver")) p
            else pm.queryIntentActivities(i, 0).firstOrNull()?.activityInfo?.packageName
        } catch (_: Exception) { null }
    }

    private fun selector(cat: String) = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, cat)

    @JavascriptInterface
    fun defaults(): String {
        val o = JSONObject()
        o.put("phone", pkgFor(Intent(Intent.ACTION_DIAL)))
        o.put("sms", try { Telephony.Sms.getDefaultSmsPackage(ctx) } catch (_: Exception) { null })
        o.put("browser", pkgFor(Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com"))))
        o.put("camera", pkgFor(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)))
        o.put("music", pkgFor(selector(Intent.CATEGORY_APP_MUSIC)))
        o.put("mail", pkgFor(selector(Intent.CATEGORY_APP_EMAIL)))
        o.put("maps", pkgFor(selector(Intent.CATEGORY_APP_MAPS)))
        o.put("photos", pkgFor(selector(Intent.CATEGORY_APP_GALLERY)))
        o.put("calendar", pkgFor(selector(Intent.CATEGORY_APP_CALENDAR)))
        o.put("contacts", pkgFor(selector(Intent.CATEGORY_APP_CONTACTS)))
        o.put("calculator", pkgFor(selector(Intent.CATEGORY_APP_CALCULATOR)))
        o.put("clock", pkgFor(Intent(AlarmClock.ACTION_SHOW_ALARMS)))
        o.put("settings", pkgFor(Intent(Settings.ACTION_SETTINGS)))
        o.put("store", pkgFor(selector(Intent.CATEGORY_APP_MARKET)))
        return o.toString()
    }

    @JavascriptInterface
    fun launch(pkg: String, cls: String, x: Float, y: Float, w: Float, h: Float) {
        ui.post {
            val opts = try {
                ActivityOptions.makeScaleUpAnimation(wv, (x * d).toInt(), (y * d).toInt(),
                    (w * d).toInt().coerceAtLeast(1), (h * d).toInt().coerceAtLeast(1)).toBundle()
            } catch (_: Exception) { null }
            val i = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
                .setComponent(ComponentName(pkg, cls))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
            try {
                act.startActivity(i, opts)
            } catch (_: Exception) {
                val li = pm.getLaunchIntentForPackage(pkg)
                if (li != null) try { act.startActivity(li.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), opts) } catch (_: Exception) {}
            }
        }
    }

    @JavascriptInterface
    fun appInfo(pkg: String) {
        ui.post { start(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$pkg"))) }
    }

    @JavascriptInterface
    fun uninstall(pkg: String) {
        ui.post { start(Intent(Intent.ACTION_DELETE, Uri.parse("package:$pkg"))) }
    }

    @JavascriptInterface
    fun openUrl(url: String) {
        ui.post { start(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
    }

    @JavascriptInterface
    fun special(kind: String) {
        ui.post {
            val ok = when (kind) {
                "camera" -> start(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA))
                "securecamera" -> start(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA_SECURE)) ||
                    start(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA))
                "timer" -> start(Intent(AlarmClock.ACTION_SHOW_TIMERS)) || start(Intent(AlarmClock.ACTION_SHOW_ALARMS))
                "alarm" -> start(Intent(AlarmClock.ACTION_SHOW_ALARMS))
                "calculator" -> start(selector(Intent.CATEGORY_APP_CALCULATOR))
                "dial" -> start(Intent(Intent.ACTION_DIAL))
                "calendar" -> start(selector(Intent.CATEGORY_APP_CALENDAR))
                "music" -> start(selector(Intent.CATEGORY_APP_MUSIC))
                else -> false
            }
            if (!ok) js("toast", JSONObject.quote("That app isn't available on this phone."))
        }
    }

    // ---------- feel ----------

    @JavascriptInterface
    fun haptic(kind: String) {
        try {
            val v: Vibrator = if (Build.VERSION.SDK_INT >= 31) {
                ctx.getSystemService(VibratorManager::class.java).defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                ctx.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            }
            if (!v.hasVibrator()) return
            if (Build.VERSION.SDK_INT >= 29) {
                val e = when (kind) {
                    "heavy" -> VibrationEffect.EFFECT_HEAVY_CLICK
                    "medium", "success" -> VibrationEffect.EFFECT_CLICK
                    "double" -> VibrationEffect.EFFECT_DOUBLE_CLICK
                    else -> VibrationEffect.EFFECT_TICK
                }
                v.vibrate(VibrationEffect.createPredefined(e))
            } else {
                val ms = when (kind) { "heavy" -> 30L; "medium", "success" -> 18L; else -> 8L }
                v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
            }
        } catch (_: Exception) {}
    }

    @JavascriptInterface
    fun showKeyboard() {
        ui.postDelayed({
            try {
                wv.requestFocus()
                ctx.getSystemService(InputMethodManager::class.java).showSoftInput(wv, InputMethodManager.SHOW_IMPLICIT)
            } catch (_: Exception) {}
        }, 60)
    }

    @JavascriptInterface
    fun hideKeyboard() {
        ui.post {
            try { ctx.getSystemService(InputMethodManager::class.java).hideSoftInputFromWindow(wv.windowToken, 0) } catch (_: Exception) {}
        }
    }

    @JavascriptInterface
    fun insets(): String = insetsJson

    @JavascriptInterface
    fun navBarLight(light: Boolean) {
        ui.post { (act as? MainActivity)?.setNavLight(light) }
    }

    @JavascriptInterface
    fun version(): String = try { pm.getPackageInfo(ctx.packageName, 0).versionName ?: "" } catch (_: Exception) { "" }

    @JavascriptInterface
    fun isLockScreen(): Boolean = act is LockActivity

    // ---------- status ----------

    @JavascriptInterface
    fun status(): String {
        val o = JSONObject()
        try {
            val b = ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
            if (b != null) {
                val lvl = b.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
                val sc = b.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
                val st = b.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
                o.put("battery", if (lvl >= 0 && sc > 0) (lvl * 100 / sc) else 100)
                o.put("charging", st == BatteryManager.BATTERY_STATUS_CHARGING || st == BatteryManager.BATTERY_STATUS_FULL)
            }
        } catch (_: Exception) {}
        try {
            val cm = ctx.getSystemService(ConnectivityManager::class.java)
            val caps = cm.getNetworkCapabilities(cm.activeNetwork)
            o.put("onWifi", caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true)
            o.put("onCell", caps?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) == true)
            o.put("online", caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true)
        } catch (_: Exception) {}
        try {
            val wm = ctx.getSystemService(WifiManager::class.java)
            o.put("wifi", wm.isWifiEnabled)
            @Suppress("DEPRECATION")
            val rssi = wm.connectionInfo?.rssi ?: -100
            @Suppress("DEPRECATION")
            o.put("wifiLevel", WifiManager.calculateSignalLevel(rssi, 4))
        } catch (_: Exception) {}
        try {
            val tm = ctx.getSystemService(TelephonyManager::class.java)
            o.put("carrier", tm.networkOperatorName ?: "")
            o.put("hasSim", tm.simState == TelephonyManager.SIM_STATE_READY)
            if (Build.VERSION.SDK_INT >= 28) o.put("signal", tm.signalStrength?.level ?: 0)
        } catch (_: Exception) {}
        try {
            val bt = ctx.getSystemService(BluetoothManager::class.java)?.adapter
            o.put("bt", bt?.isEnabled == true)
        } catch (_: Exception) {}
        try {
            val am = ctx.getSystemService(AudioManager::class.java)
            val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
            o.put("volume", am.getStreamVolume(AudioManager.STREAM_MUSIC).toDouble() / max)
            o.put("ringer", am.ringerMode)
        } catch (_: Exception) {}
        try {
            val br = Settings.System.getInt(act.contentResolver, Settings.System.SCREEN_BRIGHTNESS, 128)
            o.put("brightness", Math.sqrt((br.coerceIn(0, 255) / 255.0)))
            o.put("autoBrightness", Settings.System.getInt(act.contentResolver, Settings.System.SCREEN_BRIGHTNESS_MODE, 0) == 1)
            o.put("rotationLocked", Settings.System.getInt(act.contentResolver, Settings.System.ACCELEROMETER_ROTATION, 1) == 0)
            o.put("airplane", Settings.Global.getInt(act.contentResolver, Settings.Global.AIRPLANE_MODE_ON, 0) == 1)
        } catch (_: Exception) {}
        try {
            val nm = ctx.getSystemService(NotificationManager::class.java)
            o.put("dnd", nm.currentInterruptionFilter > NotificationManager.INTERRUPTION_FILTER_ALL)
            o.put("dndAccess", nm.isNotificationPolicyAccessGranted)
        } catch (_: Exception) {}
        try {
            val lm = ctx.getSystemService(LocationManager::class.java)
            if (Build.VERSION.SDK_INT >= 28) o.put("locationOn", lm.isLocationEnabled)
        } catch (_: Exception) {}
        o.put("torch", torchOn)
        o.put("hasTorch", torchId != null)
        o.put("canWrite", Settings.System.canWrite(ctx))
        o.put("notifAccess", NotificationManagerCompat.getEnabledListenerPackages(ctx).contains(ctx.packageName))
        o.put("overlay", Settings.canDrawOverlays(ctx))
        o.put("lockLook", prefs.getBoolean("lockLook", false))
        o.put("isDefault", isDefaultHome())
        o.put("dark", (act.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES)
        o.put("locPerm", act.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED)
        o.put("calPerm", act.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED)
        o.put("sdk", Build.VERSION.SDK_INT)
        o.put("model", Build.MODEL ?: "")
        return o.toString()
    }

    private fun isDefaultHome(): Boolean {
        return try {
            val r = pm.resolveActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), PackageManager.MATCH_DEFAULT_ONLY)
            r?.activityInfo?.packageName == ctx.packageName
        } catch (_: Exception) { false }
    }

    // ---------- controls ----------

    @JavascriptInterface
    fun setTorch(on: Boolean): Boolean {
        val id = torchId ?: return false
        return try {
            ctx.getSystemService(CameraManager::class.java).setTorchMode(id, on)
            torchOn = on
            true
        } catch (_: Exception) { false }
    }

    @JavascriptInterface
    fun setVolume(f: Double) {
        try {
            val am = ctx.getSystemService(AudioManager::class.java)
            val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
            am.setStreamVolume(AudioManager.STREAM_MUSIC, Math.round(f.coerceIn(0.0, 1.0) * max).toInt(), 0)
        } catch (_: Exception) {}
    }

    @JavascriptInterface
    fun setBrightness(f: Double): String {
        if (!Settings.System.canWrite(ctx)) {
            ui.post { askWriteSettings() }
            return "perm"
        }
        return try {
            val cr = act.contentResolver
            Settings.System.putInt(cr, Settings.System.SCREEN_BRIGHTNESS_MODE, Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL)
            val v = (f.coerceIn(0.0, 1.0) * f.coerceIn(0.0, 1.0) * 255).toInt().coerceIn(1, 255)
            Settings.System.putInt(cr, Settings.System.SCREEN_BRIGHTNESS, v)
            "ok"
        } catch (_: Exception) { "fail" }
    }

    private fun askWriteSettings() {
        start(Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:" + ctx.packageName)))
    }

    @JavascriptInterface
    fun toggleRotation(): String {
        if (!Settings.System.canWrite(ctx)) {
            ui.post { askWriteSettings() }
            return "perm"
        }
        return try {
            val cr = act.contentResolver
            val cur = Settings.System.getInt(cr, Settings.System.ACCELEROMETER_ROTATION, 1)
            Settings.System.putInt(cr, Settings.System.ACCELEROMETER_ROTATION, if (cur == 1) 0 else 1)
            "ok"
        } catch (_: Exception) { "fail" }
    }

    @JavascriptInterface
    fun toggleDnd(): String {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        if (!nm.isNotificationPolicyAccessGranted) {
            ui.post { start(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)) }
            return "perm"
        }
        return try {
            val on = nm.currentInterruptionFilter > NotificationManager.INTERRUPTION_FILTER_ALL
            nm.setInterruptionFilter(if (on) NotificationManager.INTERRUPTION_FILTER_ALL else NotificationManager.INTERRUPTION_FILTER_PRIORITY)
            "ok"
        } catch (_: Exception) { "fail" }
    }

    @JavascriptInterface
    fun panel(name: String) {
        ui.post {
            val q = Build.VERSION.SDK_INT >= 29
            val ok = when (name) {
                "wifi" -> (q && start(Intent(Settings.Panel.ACTION_WIFI))) || start(Intent(Settings.ACTION_WIFI_SETTINGS))
                "internet", "cell" -> (q && start(Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY))) ||
                    start(Intent(Settings.ACTION_WIRELESS_SETTINGS))
                "bt" -> start(Intent(Settings.ACTION_BLUETOOTH_SETTINGS))
                "volume" -> (q && start(Intent(Settings.Panel.ACTION_VOLUME))) || start(Intent(Settings.ACTION_SOUND_SETTINGS))
                "nfc" -> (q && start(Intent(Settings.Panel.ACTION_NFC))) || start(Intent(Settings.ACTION_NFC_SETTINGS))
                "airplane" -> start(Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS))
                "display" -> start(Intent(Settings.ACTION_DISPLAY_SETTINGS))
                "battery" -> start(Intent(Intent.ACTION_POWER_USAGE_SUMMARY)) || start(Intent(Settings.ACTION_SETTINGS))
                "location" -> start(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
                "sound" -> start(Intent(Settings.ACTION_SOUND_SETTINGS))
                "home" -> start(Intent(Settings.ACTION_HOME_SETTINGS)) || start(Intent(Settings.ACTION_SETTINGS))
                "notifAccess" -> start(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
                "dndAccess" -> start(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
                "overlay" -> start(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + ctx.packageName)))
                "write" -> { askWriteSettings(); true }
                "appinfo" -> start(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.packageName)))
                else -> start(Intent(Settings.ACTION_SETTINGS))
            }
            if (!ok) start(Intent(Settings.ACTION_SETTINGS))
        }
    }

    // ---------- notifications & media ----------

    @JavascriptInterface
    fun notifications(): String = NotifService.instance?.list()?.toString() ?: "[]"

    @JavascriptInterface
    fun openNotif(key: String) {
        ui.post {
            val lock = act as? LockActivity
            if (lock != null) lock.unlock { NotifService.instance?.open(key) }
            else NotifService.instance?.open(key)
        }
    }

    @JavascriptInterface
    fun dismissNotif(key: String) { NotifService.instance?.dismiss(key) }

    @JavascriptInterface
    fun dismissAll() { NotifService.instance?.dismissAll() }

    @JavascriptInterface
    fun media(): String = NotifService.instance?.media()?.toString() ?: "null"

    @JavascriptInterface
    fun mediaCmd(cmd: String) { ui.post { try { NotifService.instance?.mediaCmd(cmd) } catch (_: Exception) {} } }

    // ---------- data ----------

    @JavascriptInterface
    fun location(): String {
        if (act.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) return ""
        return try {
            val lm = ctx.getSystemService(LocationManager::class.java)
            var best: Location? = null
            for (p in listOf(LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER, LocationManager.GPS_PROVIDER)) {
                val l = try { lm.getLastKnownLocation(p) } catch (_: Exception) { null } ?: continue
                if (best == null || l.time > best.time) best = l
            }
            val b = best ?: return ""
            JSONObject().put("lat", b.latitude).put("lon", b.longitude).put("time", b.time).toString()
        } catch (_: Exception) { "" }
    }

    @JavascriptInterface
    fun events(days: Int): String {
        if (act.checkSelfPermission(Manifest.permission.READ_CALENDAR) != PackageManager.PERMISSION_GRANTED) return "perm"
        val arr = JSONArray()
        try {
            val now = System.currentTimeMillis()
            val start = now - 6 * 3600 * 1000L
            val end = now + days.coerceIn(1, 30) * 86400000L
            val uri = CalendarContract.Instances.CONTENT_URI.buildUpon()
            android.content.ContentUris.appendId(uri, start)
            android.content.ContentUris.appendId(uri, end)
            val proj = arrayOf(
                CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END,
                CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.DISPLAY_COLOR, CalendarContract.Instances.EVENT_LOCATION
            )
            ctx.contentResolver.query(uri.build(), proj, null, null, CalendarContract.Instances.BEGIN + " ASC")?.use { c ->
                while (c.moveToNext() && arr.length() < 12) {
                    val endT = c.getLong(2)
                    if (endT < now) continue
                    val o = JSONObject()
                    o.put("title", c.getString(0) ?: "(No title)")
                    o.put("begin", c.getLong(1))
                    o.put("end", endT)
                    o.put("allDay", c.getInt(3) == 1)
                    o.put("color", c.getInt(4))
                    o.put("where", c.getString(5) ?: "")
                    arr.put(o)
                }
            }
        } catch (_: Exception) {}
        return arr.toString()
    }

    @JavascriptInterface
    fun requestPerm(name: String) {
        val p = when (name) {
            "location" -> Manifest.permission.ACCESS_COARSE_LOCATION
            "calendar" -> Manifest.permission.READ_CALENDAR
            "notifications" -> if (Build.VERSION.SDK_INT >= 33) Manifest.permission.POST_NOTIFICATIONS else null
            else -> null
        } ?: return
        ui.post { try { act.requestPermissions(arrayOf(p), 11) } catch (_: Exception) {} }
    }

    // ---------- lock screen look ----------

    @JavascriptInterface
    fun setLockLook(on: Boolean): String {
        if (on && !Settings.canDrawOverlays(ctx)) {
            prefs.edit().putBoolean("lockLook", false).apply()
            ui.post { start(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + ctx.packageName))) }
            return "overlay"
        }
        prefs.edit().putBoolean("lockLook", on).apply()
        ui.post {
            if (on) LockLookService.start(ctx) else ctx.stopService(Intent(ctx, LockLookService::class.java))
        }
        return "ok"
    }

    @JavascriptInterface
    fun unlock() {
        ui.post { (act as? LockActivity)?.unlock(null) }
    }

    @JavascriptInterface
    fun unlockThen(kind: String, arg: String) {
        ui.post {
            val lock = act as? LockActivity ?: return@post
            lock.unlock {
                when (kind) {
                    "camera" -> start(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA))
                    "url" -> start(Intent(Intent.ACTION_VIEW, Uri.parse(arg)))
                    else -> {}
                }
            }
        }
    }

}
