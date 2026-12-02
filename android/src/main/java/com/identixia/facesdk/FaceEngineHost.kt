package com.identixia.facesdk

import android.content.Context
import com.identixia.facesdk.engine.*
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

class FaceEngineHost(private val appContext: Context) {
    private val activeSessions = mutableMapOf<String, ActiveLivenessSession>()
    private val trackers = mutableMapOf<String, FaceTrackingSession>()
    private val gallery = FaceGallery()

    fun dispose() {
        runBlocking { IdentixiaFaceSdk.close() }
        activeSessions.values.forEach { runCatching { it.cancel() } }
        trackers.values.forEach { runCatching { it.close() } }
        activeSessions.clear(); trackers.clear()
    }

    fun handle(method: String, args: Map<String, Any?> = emptyMap()): Any? = when (method) {
"initialize" -> {
                        val licenseKey = args?.get("licenseKey")?.toString().orEmpty()
                        val threadCount = (args?.get("threadCount") as? Number)?.toInt() ?: 0
                        val status = runBlocking {
                            IdentixiaFaceSdk.initialize(
                                appContext,
                                FaceSdkConfig(licenseKey = licenseKey, threadCount = threadCount),
                            )
                        }
                        EngineJson.status().plus("initialized" to (status == SdkStatus.READY))
                    }

                    "close" -> {
                        runBlocking { IdentixiaFaceSdk.close() }
                        null
                    }

                    "getStatus" -> EngineJson.status()
                    "getLicense" -> EngineJson.license()
                    "getCapabilities" -> EngineJson.capabilities()
                    "getVersionInfo" -> EngineJson.versionInfo()

                    "getMachineCode" -> {
                        val code = runBlocking { IdentixiaFaceSdk.machineCode(appContext) }
                        code
                    }

                    "detect", "detectLargest" -> {
                        val options = EngineJson.detectOptions(args["options"]?.toString())
                        val list = detectFaces(args, options)
                        if (method == "detectLargest") {
                            val first = list.firstOrNull()
                            first
                        } else {
                            list
                        }
                    }

                    "extractTemplate" -> {
                        val faceIndex = (args["faceIndex"] as? Number)?.toInt() ?: 0
                        val options = EngineJson.detectOptions(args["options"]?.toString())
                        ImageLoader.open(appContext, args["imageBase64"]?.toString(), null).use { image ->
                            val faces = runBlocking { FaceDetector.detect(image, options) }
                            val face = faces.getOrNull(faceIndex)
                                ?: throw FaceSdkException(FaceSdkError.INVALID_IMAGE, "Face index out of range")
                            val template = runBlocking { FaceRecognizer.extractTemplate(image, face) }
                            EngineJson.templateB64(template)
                        }
                    }

                    "compare" -> {
                        val probe = EngineJson.templateFromB64(args["probeTemplate"]?.toString().orEmpty())
                        val ref = EngineJson.templateFromB64(args["referenceTemplate"]?.toString().orEmpty())
                        val score = runBlocking { FaceRecognizer.compare(probe, ref) }
                        score.toDouble()
                    }

                    "verify" -> {
                        val threshold = (args["matchThreshold"] as? Number)?.toFloat() ?: 0.80f
                        val reference = EngineJson.templateFromB64(args["referenceTemplate"]?.toString().orEmpty())
                        ImageLoader.open(appContext, args["probeImageBase64"]?.toString(), null).use { image ->
                            val vr = runBlocking {
                                FaceRecognizer.verify(
                                    probeImage = image,
                                    reference = reference,
                                    policy = VerificationPolicy(matchThreshold = threshold),
                                )
                            }
                            EngineJson.verificationResult(vr)
                        }
                    }

                    "checkLiveness" -> {
                        ImageLoader.open(appContext, args["imageBase64"]?.toString(), null).use { image ->
                            val lr = runBlocking { PassiveLivenessEvaluator.evaluate(image) }
                            EngineJson.livenessResult(lr)
                        }
                    }

                    "idvCheck" -> {
                        val threshold = (args["matchThreshold"] as? Number)?.toFloat() ?: 0.80f
                        val requireLiveness = args["requireLiveness"] as? Boolean ?: true
                        val reference = EngineJson.templateFromB64(args["referenceTemplate"]?.toString().orEmpty())
                        ImageLoader.open(appContext, args["probeImageBase64"]?.toString(), null).use { image ->
                            val idv = runBlocking {
                                FaceIdvCheck.verifyAgainstTemplate(
                                    probeImage = image,
                                    reference = reference,
                                    verificationPolicy = VerificationPolicy(matchThreshold = threshold),
                                    requireLiveness = requireLiveness,
                                )
                            }
                            EngineJson.idvResult(idv)
                        }
                    }

                    "identify" -> {
                        val threshold = (args["matchThreshold"] as? Number)?.toFloat() ?: 0.80f
                        val max = (args["maxCandidates"] as? Number)?.toInt() ?: 5
                        gallery.clear()
                        val subjects = JSONArray(args["gallery"]?.toString().orEmpty().ifBlank { "[]" })
                        for (i in 0 until subjects.length()) {
                            val sub = subjects.getJSONObject(i)
                            val id = sub.getString("subjectId")
                            val tag = sub.optString("tag", "")
                            val templates = mutableListOf<FaceTemplate>()
                            val arr = sub.optJSONArray("templates") ?: JSONArray()
                            for (t in 0 until arr.length()) {
                                templates += EngineJson.templateFromB64(arr.getString(t))
                            }
                            gallery.add(GallerySubject(id, templates, tag))
                        }
                        ImageLoader.open(appContext, args["probeImageBase64"]?.toString(), null).use { image ->
                            val ir = runBlocking {
                                gallery.identify(
                                    probeImage = image,
                                    policy = VerificationPolicy(matchThreshold = threshold),
                                    maxCandidates = max,
                                )
                            }
                            EngineJson.identificationResult(ir)
                        }
                    }

                    "activeLivenessStart" -> {
                        val id = UUID.randomUUID().toString()
                        val session = ActiveLivenessSession(ActiveLivenessPolicy.DEFAULT)
                        session.start()
                        activeSessions[id] = session
                        id
                    }

                    "activeLivenessSubmitFrame" -> {
                        val id = args["sessionId"]?.toString().orEmpty()
                        val session = activeSessions[id]
                            ?: throw IllegalStateException("Unknown active liveness session")
                        ImageLoader.open(appContext, args["imageBase64"]?.toString(), null).use { image ->
                            val state = session.submit(image)
                            EngineJson.activeState(state)
                        }
                    }

                    "activeLivenessCancel" -> {
                        val id = (args)?.get("sessionId")?.toString().orEmpty()
                        activeSessions.remove(id)?.cancel()
                        null
                    }

                    "activeLivenessGetState" -> {
                        val id = (args)?.get("sessionId")?.toString().orEmpty()
                        val session = activeSessions[id]
                            ?: throw IllegalStateException("Unknown active liveness session")
                        EngineJson.activeState(session.state.value)
                    }

                    "activeLivenessGetResult" -> {
                        val id = (args)?.get("sessionId")?.toString().orEmpty()
                        val session = activeSessions[id]
                            ?: throw IllegalStateException("Unknown active liveness session")
                        EngineJson.activeResult(session.result())
                    }

                    "trackerCreate" -> {
                        val tracker = FaceTrackingSession.create()
                            ?: throw IllegalStateException("Could not create tracker")
                        val id = UUID.randomUUID().toString()
                        trackers[id] = tracker
                        id
                    }

                    "trackerFeed" -> {
                        val id = args["trackerId"]?.toString().orEmpty()
                        val tracker = trackers[id] ?: throw IllegalStateException("Unknown tracker")
                        ImageLoader.open(appContext, args["imageBase64"]?.toString(), null).use { image ->
                            val hits = tracker.feed(image)
                            hits.map(EngineJson::trackedFace)
                        }
                    }

                    "trackerSetName" -> {
                        val tracker = trackers[args["trackerId"]?.toString().orEmpty()]
                            ?: throw IllegalStateException("Unknown tracker")
                        tracker.setName(
                            (args["trackId"] as Number).toLong(),
                            args["name"]?.toString().orEmpty(),
                        )
                        null
                    }

                    "trackerName" -> {
                        val tracker = trackers[args["trackerId"]?.toString().orEmpty()]
                            ?: throw IllegalStateException("Unknown tracker")
                        val name = tracker.name((args["trackId"] as Number).toLong())
                        name
                    }

                    "trackerLock" -> {
                        trackers[args["trackerId"]?.toString().orEmpty()]
                            ?.lock((args["trackId"] as Number).toLong())
                        null
                    }

                    "trackerUnlock" -> {
                        trackers[args["trackerId"]?.toString().orEmpty()]
                            ?.unlock((args["trackId"] as Number).toLong())
                        null
                    }

                    "trackerPurge" -> {
                        trackers[args["trackerId"]?.toString().orEmpty()]
                            ?.purge((args["trackId"] as Number).toLong())
                        null
                    }

                    "trackerTemplateFor" -> {
                        val tracker = trackers[args["trackerId"]?.toString().orEmpty()]
                            ?: throw IllegalStateException("Unknown tracker")
                        val template = tracker.templateFor((args["trackId"] as Number).toLong())
                        template?.let(EngineJson::templateB64).orEmpty()
                    }

                    "trackerMatch" -> {
                        val tracker = trackers[args["trackerId"]?.toString().orEmpty()]
                            ?: throw IllegalStateException("Unknown tracker")
                        val template = EngineJson.templateFromB64(args["template"]?.toString().orEmpty())
                        val threshold = (args["threshold"] as? Number)?.toFloat() ?: 0.8f
                        val max = (args["maxCount"] as? Number)?.toInt() ?: 5
                        val hits = tracker.match(template, maxCount = max, threshold = threshold)
                        hits.map(EngineJson::trackCandidate)
                    }

                    "trackerSave" -> {
                        val tracker = trackers[args["trackerId"]?.toString().orEmpty()]
                            ?: throw IllegalStateException("Unknown tracker")
                        val path = args["filePath"]?.toString().orEmpty()
                        val ok = tracker.save(File(path))
                        ok
                    }

                    "trackerLoad" -> {
                        val tracker = trackers[args["trackerId"]?.toString().orEmpty()]
                            ?: throw IllegalStateException("Unknown tracker")
                        val code = tracker.load(File(args["filePath"]?.toString().orEmpty()))
                        code
                    }

                    "trackerClose" -> {
                        val id = (args)?.get("trackerId")?.toString().orEmpty()
                        trackers.remove(id)?.close()
                        null
                    }
        else -> throw UnsupportedOperationException(method)
    }

    private fun detectFaces(
        args: Map<String, Any?>,
        options: DetectOptions,
    ): List<Map<String, Any?>> {
        ImageLoader.open(appContext, args["imageBase64"]?.toString(), null).use { image ->
            val faces = runBlocking { FaceDetector.detect(image, options) }
            return faces.map(EngineJson::observation)
        }
    }
}
