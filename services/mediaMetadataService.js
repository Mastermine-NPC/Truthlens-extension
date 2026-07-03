window.MediaMetadataService = {

    AI_KEYWORDS: [
        "dalle",
        "dall-e",
        "openai",
        "midjourney",
        "stable-diffusion",
        "stability",
        "sdxl",
        "flux",
        "runway",
        "pika",
        "kling",
        "sora",
        "veo",
        "synthesia",
        "elevenlabs",
        "suno",
        "udio",
        "ai-generated",
        "generated",
        "genai",
        "adobe firefly"
    ],

    METADATA_KEYWORDS: [
        "software",
        "creatortool",
        "generator",
        "ai",
        "stable diffusion",
        "midjourney",
        "openai",
        "dall",
        "firefly",
        "runway",
        "synthesia",
        "elevenlabs"
    ],

    async analyze(mediaType, mediaUrl) {

        const base =
            this.buildBaseMetadata(
                mediaType,
                mediaUrl
            );

        if (!mediaUrl) {
            return this.notVerifiable(
                base,
                "El navegador no entregó una URL para este recurso."
            );
        }

        let response;

        try {
            response =
                await fetch(
                    mediaUrl,
                    {
                        method: "HEAD",
                        cache: "no-store"
                    }
                );

            if (!response.ok) {
                throw new Error(
                    `HTTP ${response.status}`
                );
            }

        } catch (headError) {

            try {
                const controller =
                    new AbortController();

                response =
                    await fetch(
                        mediaUrl,
                        {
                            method: "GET",
                            cache: "no-store",
                            signal: controller.signal
                        }
                    );

                controller.abort();

                if (!response.ok) {
                    throw new Error(
                        `HTTP ${response.status}`
                    );
                }

            } catch (getError) {

                console.warn(
                    "TruthLens: media metadata fetch failed.",
                    headError,
                    getError
                );

                return this.notVerifiable(
                    base,
                    "No se pudo leer el recurso desde la página. Es probable que el servidor lo bloquee por CORS, permisos, credenciales o política de origen."
                );
            }
        }

        const headers =
            this.headersToObject(
                response.headers
            );

        const contentType =
            headers["content-type"]
            || base.mime
            || "No disponible";

        const contentLength =
            Number(
                headers["content-length"]
            );

        const metadata = {
            ...base,
            mime:
                contentType,
            contentType,
            contentLength:
                Number.isFinite(contentLength)
                    ? contentLength
                    : null,
            sizeLabel:
                Number.isFinite(contentLength)
                    ? this.formatBytes(
                        contentLength
                    )
                    : "No disponible",
            lastModified:
                headers["last-modified"]
                || "No disponible",
            approximateDate:
                headers["date"]
                || headers["last-modified"]
                || "No disponible",
            headers
        };

        return this.classify(
            metadata
        );
    },

    buildBaseMetadata(mediaType, mediaUrl) {

        let parsedUrl = null;

        try {
            parsedUrl =
                new URL(
                    mediaUrl,
                    window.location.href
                );
        } catch {
            parsedUrl = null;
        }

        const pathname =
            parsedUrl?.pathname
            || "";

        const extension =
            pathname.includes(".")
                ? pathname
                    .split(".")
                    .pop()
                    .toLowerCase()
                    .slice(0, 12)
                : "No disponible";

        return {
            mediaType,
            mediaUrl,
            shortUrl:
                this.shortenUrl(
                    mediaUrl
                ),
            origin:
                parsedUrl?.origin
                || "No disponible",
            extension,
            mime:
                "No disponible",
            sizeLabel:
                "No disponible",
            contentLength:
                null,
            lastModified:
                "No disponible",
            approximateDate:
                "No disponible",
            headers: {}
        };
    },

    classify(metadata) {

        const signals = [];
        let score = 0;

        const urlText =
            `${metadata.mediaUrl || ""}`
                .toLowerCase();

        this.AI_KEYWORDS.forEach(keyword => {

            if (urlText.includes(keyword)) {
                score += 28;
                signals.push(
                    `La URL o nombre de archivo contiene "${keyword}".`
                );
            }
        });

        const headersText =
            Object.entries(metadata.headers)
                .map(([key, value]) =>
                    `${key}: ${value}`
                )
                .join("\n")
                .toLowerCase();

        this.METADATA_KEYWORDS.forEach(keyword => {

            if (headersText.includes(keyword)) {
                score += 22;
                signals.push(
                    `Los headers disponibles contienen una pista relacionada con "${keyword}".`
                );
            }
        });

        if (
            metadata.extension === "webp"
            || `${metadata.mime}`
                .toLowerCase()
                .includes("webp")
        ) {
            score += 8;
            signals.push(
                "El recurso usa WebP. Es común en muchas plataformas, incluidas algunas generativas, pero no prueba IA."
            );
        }

        if (!signals.length) {
            signals.push(
                "No se encontraron palabras clave o headers claramente asociados con herramientas generativas."
            );
        }

        let result =
            "Sin señales claras";

        if (score >= 58) {
            result =
                "Probable generación o edición con IA";
        } else if (score >= 25) {
            result =
                "Sospechoso";
        }

        const confidence =
            result === "Sin señales claras"
                ? 58
                : Math.min(
                    88,
                    35 + score
                );

        return {
            ...metadata,
            result,
            confidence,
            signals,
            explanation:
                "Este análisis se basa solo en URL, tipo de archivo y headers accesibles desde el navegador. Los metadatos pueden eliminarse o modificarse; por eso no prueba de forma definitiva si el recurso fue generado por IA."
        };
    },

    notVerifiable(base, reason) {

        return {
            ...base,
            result:
                "No verificable",
            confidence:
                0,
            signals: [
                reason
            ],
            explanation:
                "TruthLens no sube archivos a servidores externos. Sin acceso local a los metadatos, no es responsable inferir origen o generación IA."
        };
    },

    headersToObject(headers) {

        const output = {};

        headers.forEach(
            (value, key) => {
                output[key.toLowerCase()] =
                    value;
            }
        );

        return output;
    },

    shortenUrl(url) {

        if (!url) {
            return "No disponible";
        }

        return url.length > 96
            ? `${url.slice(0, 72)}...${url.slice(-18)}`
            : url;
    },

    formatBytes(bytes) {

        if (!bytes) {
            return "No disponible";
        }

        const units = [
            "B",
            "KB",
            "MB",
            "GB"
        ];

        let value = bytes;
        let unitIndex = 0;

        while (
            value >= 1024
            && unitIndex < units.length - 1
        ) {
            value /= 1024;
            unitIndex += 1;
        }

        return `${value.toFixed(
            value >= 10 ? 1 : 2
        )} ${units[unitIndex]}`;
    }
};
