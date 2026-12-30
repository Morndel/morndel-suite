package uk.morndel.core
object LicenseVerifier {
    fun fnv1aCode(body: String): String {
        var h = 2166136261L
        for (ch in body) { h = h xor ch.code.toLong(); h = (h * 16777619L) and 0xffffffffL }
        return h.toString(36).uppercase().padStart(6, '0').take(4)
    }
    fun isValidDirectKey(key: String): Boolean {
        val parts = key.trim().uppercase().split("-")
        return parts.size == 4 && parts[0] == "MPASS" && parts[3] == fnv1aCode("${parts[0]}-${parts[1]}-${parts[2]}")
    }
}
