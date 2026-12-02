package com.identixia.facesdk

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import java.util.concurrent.Executors

class IdentixiaFaceSdkModule(context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

    private val executor = Executors.newSingleThreadExecutor()
    private val host = FaceEngineHost(context.applicationContext)

    override fun getName(): String = NAME

    override fun onCatalystInstanceDestroy() {
        super.onCatalystInstanceDestroy()
        executor.execute { host.dispose() }
        executor.shutdown()
    }

    @ReactMethod
    fun call(method: String, params: ReadableMap?, promise: Promise) {
        val args = params?.toHashMap()?.mapValues { it.value } ?: emptyMap()
        executor.execute {
            try {
                val out = host.handle(method, args)
                promise.resolve(out)
            } catch (t: Throwable) {
                promise.reject("E_ENGINE", t.message, t)
            }
        }
    }

    companion object {
        const val NAME = "IdentixiaFaceSdk"
    }
}