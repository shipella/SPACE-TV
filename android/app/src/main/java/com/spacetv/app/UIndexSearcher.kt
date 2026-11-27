package com.spacetv.app

import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

class UIndexSearcher {

    companion object {
        private const val TAG = "UIndexSearcher"
        private const val BASE_URL = "https://uindex.org"

        const val CATEGORY_ALL = 0
        const val CATEGORY_MOVIES = 1
        const val CATEGORY_TV = 2
        const val CATEGORY_GAMES = 3
        const val CATEGORY_MUSIC = 4
        const val CATEGORY_SOFTWARE = 5
        const val CATEGORY_ANIME = 7
    }

    data class TorrentResult(
        val title: String,
        val magnetUri: String,
        val size: String,
        val seeds: Int,
        val leeches: Int,
        val detailUrl: String
    )

    fun search(query: String, category: Int = CATEGORY_ALL, page: Int = 1): List<TorrentResult> {
        val results = mutableListOf<TorrentResult>()

        try {
            val encodedQuery = URLEncoder.encode(query, "UTF-8")
            val url = URL("$BASE_URL/search.php?search=$encodedQuery&c=$category&page=$page")

            Log.d(TAG, "Searching: $url")

            val connection = url.openConnection() as HttpURLConnection
            connection.requestMethod = "GET"
            connection.setRequestProperty("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")
            connection.connectTimeout = 10000
            connection.readTimeout = 10000

            val responseCode = connection.responseCode
            if (responseCode != 200) {
                Log.e(TAG, "HTTP error: $responseCode")
                return results
            }

            val reader = BufferedReader(InputStreamReader(connection.inputStream))
            val html = reader.readText()
            reader.close()

            results.addAll(parseSearchResults(html))

            Log.d(TAG, "Found ${results.size} results")
        } catch (e: Exception) {
            Log.e(TAG, "Search failed", e)
        }

        return results
    }

    private fun parseSearchResults(html: String): List<TorrentResult> {
        val results = mutableListOf<TorrentResult>()

        // Find the results table
        val tableStart = html.indexOf("<table", html.indexOf("class=\"table"))
        if (tableStart == -1) {
            Log.w(TAG, "No results table found")
            return results
        }

        val tableEnd = html.indexOf("</table>", tableStart)
        val tableHtml = html.substring(tableStart, tableEnd + 8)

        // Parse each row
        val rowRegex = Regex("<tr[^>]*>(.*?)</tr>", RegexOption.DOT_MATCHES_ALL)
        val rows = rowRegex.findAll(tableHtml)

        for (match in rows) {
            val rowHtml = match.groupValues[1]
            try {
                val result = parseRow(rowHtml)
                if (result != null) {
                    results.add(result)
                }
            } catch (e: Exception) {
                Log.w(TAG, "Failed to parse row", e)
            }
        }

        return results
    }

    private fun parseRow(rowHtml: String): TorrentResult? {
        // Extract title from details.php link
        val titleRegex = Regex("""<a[^>]*href=["']details\.php[^"']*["'][^>]*>(.*?)</a>""")
        val titleMatch = titleRegex.find(rowHtml) ?: return null
        val title = titleMatch.groupValues[1]
            .replace(Regex("<[^>]+>"), "")
            .replace("&amp;", "&")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .replace("&quot;", "\"")
            .trim()

        if (title.isEmpty()) return null

        // Extract magnet link
        val magnetRegex = Regex("""<a[^>]*href=["'](magnet:[^"']+)["']""")
        val magnetMatch = magnetRegex.find(rowHtml) ?: return null
        val magnetUri = java.net.URLDecoder.decode(magnetMatch.groupValues[1], "UTF-8")

        // Extract size
        val sizeRegex = Regex("""<td[^>]*style=["'][^"']*white-space:nowrap[^"']*["'][^>]*>(.*?)</td>""")
        val sizeMatch = sizeRegex.find(rowHtml)
        val size = sizeMatch?.groupValues?.get(1)
            ?.replace(Regex("<[^>]+>"), "")
            ?.trim() ?: "Unknown"

        // Extract seeds and leeches (last two <td> with numbers)
        val numberRegex = Regex("""<td[^>]*>\s*(\d[\d,]*)\s*</td>""")
        val numbers = numberRegex.findAll(rowHtml).map {
            it.groupValues[1].replace(",", "").toIntOrNull() ?: 0
        }.toList()

        val seeds = if (numbers.size >= 1) numbers[numbers.size - 2] else 0
        val leeches = if (numbers.size >= 2) numbers[numbers.size - 1] else 0

        // Extract detail URL
        val detailRegex = Regex("""href=["'](details\.php[^"']+)["']""")
        val detailMatch = detailRegex.find(rowHtml)
        val detailUrl = if (detailMatch != null) {
            "$BASE_URL/${detailMatch.groupValues[1]}"
        } else ""

        return TorrentResult(
            title = title,
            magnetUri = magnetUri,
            size = size,
            seeds = seeds,
            leeches = leeches,
            detailUrl = detailUrl
        )
    }

    fun searchMovies(query: String): List<TorrentResult> = search(query, CATEGORY_MOVIES)
    fun searchTv(query: String): List<TorrentResult> = search(query, CATEGORY_TV)
    fun searchAnime(query: String): List<TorrentResult> = search(query, CATEGORY_ANIME)

    fun getBestResult(results: List<TorrentResult>): TorrentResult? {
        return results
            .filter { it.seeds > 0 }
            .maxByOrNull { it.seeds }
    }

    fun resultsToJson(results: List<TorrentResult>): String {
        val jsonArray = JSONArray()
        for (result in results) {
            val obj = JSONObject().apply {
                put("title", result.title)
                put("magnetUri", result.magnetUri)
                put("size", result.size)
                put("seeds", result.seeds)
                put("leeches", result.leeches)
                put("detailUrl", result.detailUrl)
            }
            jsonArray.put(obj)
        }
        return jsonArray.toString()
    }
}
