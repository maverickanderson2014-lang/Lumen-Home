package app.lumen.home

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (c.getSharedPreferences("lumen", Context.MODE_PRIVATE).getBoolean("lockLook", false)) {
            LockLookService.start(c)
        }
    }
}
