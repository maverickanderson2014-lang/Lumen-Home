package app.lumen.home

import android.app.ActivityOptions
import android.app.Notification
import android.app.PendingIntent
import android.content.ComponentName
import android.graphics.Bitmap
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.os.Build
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.CopyOnWriteArraySet

class NotifService : NotificationListenerService() {

    companion object {
        @Volatile var instance: NotifService? = null
        val listeners = CopyOnWriteArraySet<() -> Unit>()
        val mediaListeners = CopyOnWriteArraySet<() -> Unit>()

        fun fire() { for (l in listeners) try { l() } catch (_: Exception) {} }
        fun fireMedia() { for (l in mediaListeners) try { l() } catch (_: Exception) {} }
    }

    private var msm: MediaSessionManager? = null
    private var controllers: List<MediaController> = emptyList()

    private val controllerCb = object : MediaController.Callback() {
        override fun onPlaybackStateChanged(state: PlaybackState?) = fireMedia()
        override fun onMetadataChanged(metadata: MediaMetadata?) = fireMedia()
        override fun onSessionDestroyed() = fireMedia()
    }

    private val sessionsChanged = MediaSessionManager.OnActiveSessionsChangedListener { list ->
        hook(list ?: emptyList())
        fireMedia()
    }

    override fun onListenerConnected() {
        super.onListenerConnected()
        instance = this
        try {
            val m = getSystemService(MediaSessionManager::class.java)
            msm = m
            val cn = ComponentName(this, NotifService::class.java)
            m.addOnActiveSessionsChangedListener(sessionsChanged, cn)
            hook(m.getActiveSessions(cn))
        } catch (_: Exception) {}
        fire()
        fireMedia()
    }

    override fun onListenerDisconnected() {
        try { msm?.removeOnActiveSessionsChangedListener(sessionsChanged) } catch (_: Exception) {}
        hook(emptyList())
        instance = null
        fire()
        super.onListenerDisconnected()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) = fire()
    override fun onNotificationRemoved(sbn: StatusBarNotification?) = fire()

    private fun hook(list: List<MediaController>) {
        for (c in controllers) try { c.unregisterCallback(controllerCb) } catch (_: Exception) {}
        controllers = list
        for (c in controllers) try { c.registerCallback(controllerCb) } catch (_: Exception) {}
    }

    private fun current(): MediaController? {
        val list = controllers
        return list.firstOrNull { it.playbackState?.state == PlaybackState.STATE_PLAYING }
            ?: list.firstOrNull { it.metadata != null }
    }

    fun list(): JSONArray {
        val arr = JSONArray()
        val all = try { activeNotifications } catch (_: Exception) { null } ?: return arr
        val pm = packageManager
        val labels = HashMap<String, String>()
        for (sbn in all.sortedByDescending { it.postTime }) {
            val n = sbn.notification
            if (sbn.packageName == packageName) continue
            if (n.flags and Notification.FLAG_GROUP_SUMMARY != 0) continue
            val ex = n.extras
            val title = ex.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
            val text = (ex.getCharSequence(Notification.EXTRA_BIG_TEXT)
                ?: ex.getCharSequence(Notification.EXTRA_TEXT))?.toString() ?: ""
            if (title.isBlank() && text.isBlank()) continue
            val label = labels.getOrPut(sbn.packageName) {
                try { pm.getApplicationLabel(pm.getApplicationInfo(sbn.packageName, 0)).toString() } catch (_: Exception) { sbn.packageName }
            }
            val o = JSONObject()
            o.put("key", sbn.key)
            o.put("pkg", sbn.packageName)
            o.put("app", label)
            o.put("title", title)
            o.put("text", text)
            o.put("time", sbn.postTime)
            o.put("ongoing", sbn.isOngoing)
            o.put("clearable", sbn.isClearable)
            o.put("media", n.extras.containsKey(Notification.EXTRA_MEDIA_SESSION))
            arr.put(o)
        }
        return arr
    }

    fun open(key: String): Boolean {
        val sbn = try { activeNotifications?.firstOrNull { it.key == key } } catch (_: Exception) { null } ?: return false
        val pi: PendingIntent = sbn.notification.contentIntent ?: return false
        return try {
            if (Build.VERSION.SDK_INT >= 34) {
                val opts = ActivityOptions.makeBasic()
                opts.setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED)
                pi.send(this, 0, null, null, null, null, opts.toBundle())
            } else {
                pi.send()
            }
            if (sbn.notification.flags and Notification.FLAG_AUTO_CANCEL != 0) {
                try { cancelNotification(key) } catch (_: Exception) {}
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    fun dismiss(key: String) { try { cancelNotification(key) } catch (_: Exception) {} }
    fun dismissAll() { try { cancelAllNotifications() } catch (_: Exception) {} }

    fun media(): JSONObject? {
        val c = current() ?: return null
        val md = c.metadata
        val st = c.playbackState
        val o = JSONObject()
        o.put("pkg", c.packageName)
        o.put("title", md?.getString(MediaMetadata.METADATA_KEY_TITLE) ?: "")
        o.put("artist", md?.getString(MediaMetadata.METADATA_KEY_ARTIST)
            ?: md?.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST) ?: "")
        o.put("album", md?.getString(MediaMetadata.METADATA_KEY_ALBUM) ?: "")
        o.put("playing", st?.state == PlaybackState.STATE_PLAYING)
        o.put("art", mediaArt() != null)
        o.put("duration", md?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0L)
        o.put("position", st?.position ?: 0L)
        return o
    }

    fun mediaArt(): Bitmap? {
        val md = current()?.metadata ?: return null
        val b = md.getBitmap(MediaMetadata.METADATA_KEY_ART)
            ?: md.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART)
            ?: md.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON)
            ?: return null
        if (b.width <= 360) return b
        val h = (b.height * 360f / b.width).toInt().coerceAtLeast(1)
        return Bitmap.createScaledBitmap(b, 360, h, true)
    }

    fun mediaCmd(cmd: String) {
        val t = current()?.transportControls ?: return
        when (cmd) {
            "play" -> t.play()
            "pause" -> t.pause()
            "toggle" -> if (current()?.playbackState?.state == PlaybackState.STATE_PLAYING) t.pause() else t.play()
            "next" -> t.skipToNext()
            "prev" -> t.skipToPrevious()
        }
    }
}
