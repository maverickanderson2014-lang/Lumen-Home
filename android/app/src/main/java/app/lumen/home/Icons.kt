package app.lumen.home

import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.drawable.AdaptiveIconDrawable
import android.graphics.drawable.Drawable
import android.webkit.WebResourceResponse
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream

object Icons {
    private const val SIZE = 192

    fun file(ctx: Context, pkg: String, cls: String): File {
        val pm = ctx.packageManager
        val upd = try { pm.getPackageInfo(pkg, 0).lastUpdateTime } catch (_: Exception) { 0L }
        val dir = File(ctx.cacheDir, "icons").apply { mkdirs() }
        val name = "${(pkg + "/" + cls).hashCode().toUInt()}_$upd.png"
        val f = File(dir, name)
        if (f.exists() && f.length() > 0) return f
        val d: Drawable = try {
            pm.getActivityIcon(ComponentName(pkg, cls))
        } catch (_: Exception) {
            pm.getApplicationIcon(pkg)
        }
        val bmp = render(d)
        val tmp = File(dir, "$name.${Thread.currentThread().id}.tmp")
        FileOutputStream(tmp).use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
        bmp.recycle()
        if (!tmp.renameTo(f)) tmp.delete()
        return if (f.exists()) f else tmp
    }

    fun render(d: Drawable): Bitmap {
        val n = SIZE
        val out = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888)
        val c = Canvas(out)
        if (d is AdaptiveIconDrawable) {
            // Draw both layers full-bleed as a square; the web side applies the rounded mask.
            val off = n / 4
            val bg = d.background
            if (bg != null) {
                bg.setBounds(-off, -off, n + off, n + off)
                bg.draw(c)
            } else {
                c.drawColor(Color.WHITE)
            }
            val fg = d.foreground
            if (fg != null) {
                fg.setBounds(-off, -off, n + off, n + off)
                fg.draw(c)
            }
            return out
        }
        // Older icons: if the icon already fills a square, draw it edge to edge,
        // otherwise put it on a white tile.
        val probe = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888)
        val pc = Canvas(probe)
        d.setBounds(0, 0, n, n)
        d.draw(pc)
        val k = (n * 0.06).toInt()
        val corners = listOf(
            probe.getPixel(k, k), probe.getPixel(n - 1 - k, k),
            probe.getPixel(k, n - 1 - k), probe.getPixel(n - 1 - k, n - 1 - k)
        )
        val square = corners.all { Color.alpha(it) > 240 }
        if (square) {
            c.drawBitmap(probe, 0f, 0f, null)
        } else {
            c.drawColor(Color.WHITE)
            val pad = (n * 0.12).toInt()
            d.setBounds(pad, pad, n - pad, n - pad)
            d.draw(c)
        }
        probe.recycle()
        return out
    }
}

class IconHandler(private val ctx: Context) : WebViewAssetLoader.PathHandler {
    override fun handle(path: String): WebResourceResponse? {
        return try {
            val p = path.substringBefore('?')
            val i = p.indexOf('/')
            if (i <= 0) return null
            val pkg = p.substring(0, i)
            val cls = p.substring(i + 1).removeSuffix(".png")
            val f = Icons.file(ctx, pkg, cls)
            val r = WebResourceResponse("image/png", null, FileInputStream(f))
            r.responseHeaders = mapOf("Cache-Control" to "max-age=86400")
            r
        } catch (_: Throwable) {
            null
        }
    }
}

class MediaArtHandler : WebViewAssetLoader.PathHandler {
    override fun handle(path: String): WebResourceResponse? {
        return try {
            val bmp = NotifService.instance?.mediaArt() ?: return null
            val bos = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.JPEG, 88, bos)
            val r = WebResourceResponse("image/jpeg", null, ByteArrayInputStream(bos.toByteArray()))
            r.responseHeaders = mapOf("Cache-Control" to "no-store")
            r
        } catch (_: Throwable) {
            null
        }
    }
}
