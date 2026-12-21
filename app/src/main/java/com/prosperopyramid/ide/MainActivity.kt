package com.prosperopyramid.ide

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import java.io.OutputStream
import java.util.Base64

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView

    private var pendingZipData: ByteArray? = null

    private val createZipFile =
        registerForActivityResult(
            ActivityResultContracts.CreateDocument("application/zip")
        ) { uri: Uri? ->

            if (uri != null) {
                writeZipFile(uri)
            }

            pendingZipData = null
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)

        setContentView(webView)

        configureWebView()

        webView.loadUrl("file:///android_asset/index.html")
    }

    private fun configureWebView() {

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true

            allowFileAccess = true
            allowContentAccess = false

            allowFileAccessFromFileURLs = false
            allowUniversalAccessFromFileURLs = false

            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
        }

        webView.webChromeClient = WebChromeClient()

        webView.webViewClient = object : WebViewClient() {

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {

                val uri = request?.url ?: return true

                // 只允许应用自身的本地页面继续加载。
                if (uri.scheme == "file" &&
                    uri.host == null &&
                    uri.path?.startsWith("/android_asset/") == true
                ) {
                    return false
                }

                // 外部 HTTPS 链接交给系统浏览器。
                if (uri.scheme == "https") {
                    val intent = Intent(Intent.ACTION_VIEW, uri)
                    startActivity(intent)
                }

                return true
            }
        }

        webView.addJavascriptInterface(
            AndroidBridge(),
            "AndroidBridge"
        )
    }

    inner class AndroidBridge {

        @JavascriptInterface
        fun saveZip(fileName: String, base64Data: String) {

            runOnUiThread {

                try {
                    val safeName = fileName
                        .replace(Regex("[^a-zA-Z0-9._-]"), "_")
                        .ifBlank { "prospero-project.zip" }

                    val bytes = Base64.getDecoder().decode(base64Data)

                    pendingZipData = bytes

                    createZipFile.launch(safeName)

                } catch (exception: Exception) {

                    Toast.makeText(
                        this@MainActivity,
                        "导出失败：${exception.message}",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
        }

        @JavascriptInterface
        fun showMessage(message: String) {

            runOnUiThread {

                Toast.makeText(
                    this@MainActivity,
                    message.take(200),
                    Toast.LENGTH_SHORT
                ).show()
            }
        }
    }

    private fun writeZipFile(uri: Uri) {

        val data = pendingZipData ?: return

        try {

            val output: OutputStream? =
                contentResolver.openOutputStream(uri)

            output?.use {
                it.write(data)
                it.flush()
            }

            Toast.makeText(
                this,
                "项目 ZIP 导出成功",
                Toast.LENGTH_LONG
            ).show()

        } catch (exception: Exception) {

            Toast.makeText(
                this,
                "保存失败：${exception.message}",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    override fun onDestroy() {

        webView.removeJavascriptInterface("AndroidBridge")
        webView.destroy()

        super.onDestroy()
    }
}
