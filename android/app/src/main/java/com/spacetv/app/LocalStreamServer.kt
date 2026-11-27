package com.spacetv.app

import android.util.Log
import fi.iki.elonen.NanoHTTPD
import java.io.File
import java.io.FileInputStream
import java.io.InputStream
import java.net.URLDecoder

class LocalStreamServer(port: Int = DEFAULT_PORT) : NanoHTTPD(port) {

    companion object {
        private const val TAG = "LocalStreamServer"
        const val DEFAULT_PORT = 8090
    }

    private var currentFile: File? = null

    override fun serve(session: IHTTPSession): Response {
        val uri = session.uri
        val params = session.parms

        Log.d(TAG, "Request: $uri Params: $params")

        return when {
            uri == "/stream" -> handleStream(params, session)
            uri == "/status" -> handleStatus()
            uri == "/health" -> newFixedLengthResponse(Response.Status.OK, "text/plain", "OK")
            else -> newFixedLengthResponse(Response.Status.NOT_FOUND, "text/plain", "Not Found")
        }
    }

    private fun handleStream(params: Map<String, String>, session: IHTTPSession): Response {
        val filePath = params["file"]?.let { URLDecoder.decode(it, "UTF-8") }
            ?: return newFixedLengthResponse(Response.Status.BAD_REQUEST, "text/plain", "Missing file parameter")

        val file = File(filePath)
        if (!file.exists() || !file.canRead()) {
            return newFixedLengthResponse(Response.Status.NOT_FOUND, "text/plain", "File not found or not readable")
        }

        currentFile = file
        val fileLen = file.length()
        val mimeType = getMimeType(file.name)

        val rangeHeader = session.headers["range"] ?: ""

        return if (rangeHeader.isNotEmpty()) {
            handleRangeRequest(file, fileLen, mimeType, rangeHeader)
        } else {
            serveFullFile(file, fileLen, mimeType)
        }
    }

    private fun handleRangeRequest(file: File, fileLen: Long, mimeType: String, range: String): Response {
        try {
            val rangeValue = range.replace("bytes=", "")
            val parts = rangeValue.split("-")
            val start = parts[0].toLongOrNull() ?: 0L
            val end = if (parts.size > 1 && parts[1].isNotEmpty()) {
                parts[1].toLongOrNull() ?: (fileLen - 1)
            } else {
                fileLen - 1
            }

            val contentLen = end - start + 1
            val inputStream: InputStream = FileInputStream(file)
            inputStream.skip(start)

            val response = newFixedLengthResponse(
                Response.Status.PARTIAL_CONTENT,
                mimeType,
                inputStream,
                contentLen
            )
            response.addHeader("Content-Range", "bytes $start-$end/$fileLen")
            response.addHeader("Accept-Ranges", "bytes")
            response.addHeader("Content-Length", contentLen.toString())
            return response
        } catch (e: Exception) {
            Log.e(TAG, "Error handling range request", e)
            return newFixedLengthResponse(Response.Status.INTERNAL_ERROR, "text/plain", "Error: ${e.message}")
        }
    }

    private fun serveFullFile(file: File, fileLen: Long, mimeType: String): Response {
        return try {
            val inputStream: InputStream = FileInputStream(file)
            val response = newFixedLengthResponse(
                Response.Status.OK,
                mimeType,
                inputStream,
                fileLen
            )
            response.addHeader("Accept-Ranges", "bytes")
            response.addHeader("Content-Length", fileLen.toString())
            response
        } catch (e: Exception) {
            Log.e(TAG, "Error serving file", e)
            newFixedLengthResponse(Response.Status.INTERNAL_ERROR, "text/plain", "Error: ${e.message}")
        }
    }

    private fun handleStatus(): Response {
        val status = mapOf(
            "server" to "SpaceTV Local Stream Server",
            "port" to listeningPort,
            "currentFile" to (currentFile?.name ?: "none"),
            "isAlive" to isAlive.toString()
        )
        return newFixedLengthResponse(Response.Status.OK, "application/json", status.toString())
    }

    private fun getMimeType(fileName: String): String {
        return when {
            fileName.endsWith(".mp4", true) -> "video/mp4"
            fileName.endsWith(".mkv", true) -> "video/x-matroska"
            fileName.endsWith(".avi", true) -> "video/x-msvideo"
            fileName.endsWith(".mov", true) -> "video/quicktime"
            fileName.endsWith(".webm", true) -> "video/webm"
            fileName.endsWith(".flv", true) -> "video/x-flv"
            fileName.endsWith(".wmv", true) -> "video/x-ms-wmv"
            fileName.endsWith(".m4v", true) -> "video/x-m4v"
            fileName.endsWith(".ts", true) -> "video/mp2t"
            else -> "video/octet-stream"
        }
    }
}
