window.MediaMetadataService = {

    TOOL_KEYWORDS: [
        "dall-e", "dalle", "midjourney", "stable-diffusion", "stability",
        "sdxl", "adobe-firefly", "firefly", "ai-generated", "genai"
    ],

    async analyze(mediaType, mediaUrl) {
        const base = this.buildBaseMetadata(mediaType, mediaUrl);
        if (!mediaUrl) {
            return this.notDeterminable(base, "El navegador no entregó una URL para este recurso.");
        }

        if (mediaUrl.startsWith("data:")) {
            return this.classify({
                ...base,
                mime: mediaUrl.slice(5).split(/[;,]/)[0] || "No disponible"
            }, ["La URL data: solo permite identificar el tipo declarado; no demuestra el origen."]);
        }

        if (mediaUrl.startsWith("blob:")) {
            return this.notDeterminable(
                base,
                "Es una URL blob: temporal. TruthLens no descarga su contenido ni puede leer metadatos incrustados desde esta inspección."
            );
        }

        let response;
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 10000);
            try {
                response = await fetch(mediaUrl, {
                    method: "HEAD",
                    cache: "no-store",
                    credentials: "omit",
                    signal: controller.signal
                });
            } finally {
                clearTimeout(timer);
            }
            if (!response.ok) {
                return this.notDeterminable(base, `El servidor rechazó la inspección de cabeceras (HTTP ${response.status}).`);
            }
        } catch {
            return this.notDeterminable(
                base,
                "No se pudieron leer las cabeceras. El recurso puede estar protegido por CORS, autenticación o políticas del sitio."
            );
        }

        const headers = this.headersToObject(response.headers);
        const length = Number(headers["content-length"]);
        const metadata = {
            ...base,
            headers,
            mime: headers["content-type"] || base.mime,
            contentLength: Number.isFinite(length) ? length : null,
            sizeLabel: Number.isFinite(length) ? this.formatBytes(length) : "No disponible",
            lastModified: headers["last-modified"] || "No disponible",
            approximateDate: headers["date"] || headers["last-modified"] || "No disponible"
        };
        return this.classify(metadata);
    },

    buildBaseMetadata(mediaType, mediaUrl) {
        let parsedUrl;
        try {
            parsedUrl = new URL(mediaUrl, window.location.href);
        } catch {
            parsedUrl = null;
        }
        const pathname = parsedUrl?.pathname || "";
        const extensionMatch = pathname.match(/\.([a-z0-9]{1,12})$/i);
        return {
            mediaType,
            mediaUrl,
            shortUrl: this.shortenUrl(mediaUrl),
            origin: parsedUrl?.origin && parsedUrl.origin !== "null" ? parsedUrl.origin : "No disponible",
            extension: extensionMatch?.[1]?.toLowerCase() || "No disponible",
            mime: "No disponible",
            sizeLabel: "No disponible",
            contentLength: null,
            lastModified: "No disponible",
            approximateDate: "No disponible",
            headers: {}
        };
    },

    classify(metadata, initialSignals = []) {
        const signals = [...initialSignals];
        const haystack = [
            metadata.mediaUrl,
            metadata.headers["x-generator"],
            metadata.headers["x-created-by"],
            metadata.headers["content-disposition"]
        ].filter(Boolean).join(" ").toLowerCase();
        const matches = this.TOOL_KEYWORDS.filter(keyword => haystack.includes(keyword));

        matches.forEach(keyword => {
            signals.push(`La URL o una cabecera accesible menciona «${keyword}».`);
        });

        if (metadata.extension === "webp" || `${metadata.mime}`.toLowerCase().includes("webp")) {
            signals.push("WebP es un formato común y no constituye evidencia de generación con IA.");
        }

        const hasNamedTool = matches.length > 0;
        if (!signals.length) {
            signals.push("No hay metadatos accesibles que permitan atribuir el origen.");
        }

        return {
            ...metadata,
            result: hasNamedTool ? "Señal técnica compatible con una herramienta generativa" : "Origen no determinable",
            confidence: hasNamedTool ? Math.min(75, 50 + matches.length * 8) : null,
            signals,
            explanation: hasNamedTool
                ? "La mención técnica es una pista, no una prueba de que el contenido visual haya sido generado por IA. Los nombres y cabeceras pueden modificarse."
                : "La ausencia de metadatos o señales no significa que el archivo sea auténtico. Esta inspección no analiza píxeles, audio ni video y no envía el recurso a servicios externos."
        };
    },

    notDeterminable(base, reason) {
        return {
            ...base,
            result: "Origen no determinable",
            confidence: null,
            signals: [reason],
            explanation: "La ausencia de metadatos no demuestra autenticidad. TruthLens no descarga ni envía el recurso y no realiza análisis visual sin consentimiento explícito."
        };
    },

    headersToObject(headers) {
        const output = {};
        headers.forEach((value, key) => {
            output[key.toLowerCase()] = value;
        });
        return output;
    },

    shortenUrl(url) {
        if (!url) return "No disponible";
        return url.length > 96 ? `${url.slice(0, 72)}…${url.slice(-18)}` : url;
    },

    formatBytes(bytes) {
        if (!Number.isFinite(bytes) || bytes <= 0) return "No disponible";
        const units = ["B", "KB", "MB", "GB"];
        let value = bytes;
        let index = 0;
        while (value >= 1024 && index < units.length - 1) {
            value /= 1024;
            index += 1;
        }
        return `${value.toFixed(value >= 10 ? 1 : 2)} ${units[index]}`;
    }
};
