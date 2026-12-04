package com.identixia.facesdk

import android.app.Activity
import android.content.Intent
import android.util.Base64
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.identixia.facesdk.ui.flows.FaceFlowActivity
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors

class IdentixiaFaceSdkModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context),
    ActivityEventListener {

    private val executor = Executors.newSingleThreadExecutor()
    private val host = FaceEngineHost(context.applicationContext)
    private var pendingFlowPromise: Promise? = null

    init {
        context.addActivityEventListener(this)
    }

    override fun getName(): String = NAME

    override fun onCatalystInstanceDestroy() {
        super.onCatalystInstanceDestroy()
        context.removeActivityEventListener(this)
        executor.execute { host.dispose() }
        executor.shutdown()
    }

    @ReactMethod
    fun call(method: String, params: ReadableMap?, promise: Promise) {
        val args = params?.toHashMap()?.mapValues { it.value } ?: emptyMap()

        // A ready-made UI flow is an activity: it starts on the UI thread and its outcome
        // arrives in onActivityResult, so it never goes through the engine executor.
        if (method in FLOW_METHODS) {
            startFlow(method, args, promise)
            return
        }

        executor.execute {
            try {
                promise.resolve(host.handle(method, args))
            } catch (t: Throwable) {
                promise.reject("E_ENGINE", t.message, t)
            }
        }
    }

    // ---- ready-made native UI flows ---------------------------------------

    /**
     * Launch one of the SDK's ready-made flows. The Compose UI lives in facesdk-ui, so a
     * React Native app shows exactly the screen the native sample shows.
     */
    private fun startFlow(method: String, args: Map<String, Any?>, promise: Promise) {
        val activity = currentActivity
        if (activity == null) {
            promise.reject("E_NO_ACTIVITY", "A native UI flow needs a foreground activity")
            return
        }
        if (pendingFlowPromise != null) {
            promise.reject("E_FLOW_BUSY", "Another flow is already running")
            return
        }

        val flow = when (method) {
            "startLivenessFlow" -> FaceFlowActivity.FLOW_LIVENESS
            "startActiveLivenessFlow" -> FaceFlowActivity.FLOW_ACTIVE_LIVENESS
            "startVerificationFlow" -> FaceFlowActivity.FLOW_VERIFICATION
            else -> FaceFlowActivity.FLOW_CAPTURE
        }

        pendingFlowPromise = promise
        try {
            activity.startActivityForResult(
                FaceFlowActivity.intent(activity, flow, flowArgs(args)),
                FLOW_REQUEST,
            )
        } catch (t: Throwable) {
            pendingFlowPromise = null
            promise.reject("E_FLOW", t.message ?: "Could not start the flow", t)
        }
    }

    override fun onActivityResult(
        activity: Activity?,
        requestCode: Int,
        resultCode: Int,
        data: Intent?,
    ) {
        if (requestCode != FLOW_REQUEST) return
        val pending = pendingFlowPromise ?: return
        pendingFlowPromise = null

        val raw = data?.getStringExtra(FaceFlowActivity.EXTRA_OUTCOME)
        val payload = if (raw.isNullOrBlank()) {
            JSONObject().put("status", "cancelled").toString()
        } else {
            runCatching { inlineCapturedImage(raw) }.getOrDefault(raw)
        }
        pending.resolve(payload)
    }

    override fun onNewIntent(intent: Intent?) = Unit

    private fun flowArgs(args: Map<String, Any?>): String {
        val obj = JSONObject()
        args.forEach { (key, value) -> if (value != null) obj.put(key, value) }
        return obj.toString()
    }

    /**
     * The capture flow hands back a file path so a full-resolution frame never crosses a
     * Binder transaction. JS wants bytes, so swap it for base64 here and drop the file.
     */
    private fun inlineCapturedImage(outcomeJson: String): String {
        val obj = JSONObject(outcomeJson)
        val value = obj.optJSONObject("value") ?: return outcomeJson
        val path = value.optString("imagePath", "")
        if (path.isBlank()) return outcomeJson
        val file = File(path)
        if (!file.exists()) return outcomeJson
        value.put("imageBase64", Base64.encodeToString(file.readBytes(), Base64.NO_WRAP))
        value.remove("imagePath")
        file.delete()
        return obj.put("value", value).toString()
    }

    companion object {
        const val NAME = "IdentixiaFaceSdk"
        private const val FLOW_REQUEST = 0x1DEA

        private val FLOW_METHODS = setOf(
            "startCaptureFlow",
            "startLivenessFlow",
            "startActiveLivenessFlow",
            "startVerificationFlow",
        )
    }
}
