window.AIService = {

    ENDPOINT: "https://api.groq.com/openai/v1/chat/completions",
    CACHE_TTL_MS: 5 * 60 * 1000,
    MAX_CLAIMS_PER_BATCH: 6,
    cache: new Map(),

    async analyze(input, options = {}) {
        const payload = Array.isArray(input) ? { claims: input } : (input || {});
        const claims = Array.isArray(payload.claims) ? payload.claims : [];

        if (!claims.length) {
            return [];
        }

        const config = window.TruthLensConfig || {};
        const configError = this.validateConfig(config);
        if (configError) {
            return ScoringEngine.fallbackLocal(claims, configError);
        }

        this.pruneCache();
        const cacheKey = this.makeCacheKey(payload);
        if (!options.force && this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey).promise;
        }

        const promise = this.analyzeBatches(payload, config);
        this.cache.set(cacheKey, { createdAt: Date.now(), promise });

        try {
            return await promise;
        } catch (error) {
            this.cache.delete(cacheKey);
            return claims.map(claim => ScoringEngine.serviceError(
                claim,
                this.userMessageForError(error),
                error.code || "request_failed"
            ));
        }
    },

    async analyzeBatches(payload, config) {
        const claims = payload.claims;
        const output = [];

        for (let index = 0; index < claims.length; index += this.MAX_CLAIMS_PER_BATCH) {
            const batchClaims = claims.slice(index, index + this.MAX_CLAIMS_PER_BATCH);
            const batchPayload = { ...payload, claims: batchClaims };
            const rawResults = await this.requestWithModelFallback(batchPayload, config);
            output.push(...ScoringEngine.normalizeResults(rawResults, batchClaims));
        }

        return output;
    },

    async requestWithModelFallback(payload, config) {
        const models = Array.isArray(config.MODELS)
            ? config.MODELS.filter(model => typeof model === "string" && model.trim())
            : [config.MODEL].filter(Boolean);

        let lastError = null;

        for (let index = 0; index < models.length; index += 1) {
            try {
                return await this.requestModel(payload, models[index], config);
            } catch (error) {
                lastError = error;
                const hasNext = index < models.length - 1;
                if (!hasNext || !this.shouldTryNextModel(error)) {
                    throw error;
                }
            }
        }

        throw lastError || this.makeError("No hay un modelo configurado.", "invalid_config");
    },

    async requestModel(payload, model, config) {
        const controller = new AbortController();
        const timeoutMs = Number.isFinite(Number(config.TIMEOUT_MS))
            ? Math.max(5000, Math.min(60000, Number(config.TIMEOUT_MS)))
            : 25000;
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        let response;
        try {
            response = await fetch(this.ENDPOINT, {
                method: "POST",
                signal: controller.signal,
                headers: {
                    "Authorization": `Bearer ${config.API_KEY.trim()}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model,
                    messages: [
                        { role: "system", content: this.systemPrompt() },
                        { role: "user", content: PromptBuilder.build(payload) }
                    ],
                    temperature: 0.1,
                    response_format: { type: "json_object" }
                })
            });
        } catch (error) {
            if (error?.name === "AbortError") {
                throw this.makeError("La solicitud superó el tiempo máximo.", "timeout");
            }
            throw this.makeError("No hay conexión con el servicio de análisis.", "network");
        } finally {
            clearTimeout(timer);
        }

        if (!response.ok) {
            let providerCode = "";
            try {
                const body = await response.json();
                providerCode = `${body?.error?.code || body?.error?.type || ""}`;
            } catch {
                providerCode = "";
            }
            const error = this.httpError(response.status);
            error.providerCode = providerCode;
            throw error;
        }

        let raw;
        try {
            raw = await response.json();
        } catch {
            throw this.makeError("El servicio devolvió una respuesta ilegible.", "invalid_response");
        }

        const content = raw?.choices?.[0]?.message?.content;
        if (typeof content !== "string" || !content.trim()) {
            throw this.makeError("El servicio devolvió una respuesta vacía.", "invalid_response");
        }

        const parsed = this.parseJsonResponse(content);
        if (!parsed || !Array.isArray(parsed.results)) {
            throw this.makeError("El JSON no cumple el formato esperado.", "invalid_json");
        }
        return parsed.results;
    },

    validateConfig(config) {
        if (typeof config.API_KEY !== "string" || !config.API_KEY.trim() || /REEMPLAZA|YOUR_|TU_API/i.test(config.API_KEY)) {
            return "Falta configurar la API key. TruthLens no analizó el texto.";
        }
        const models = Array.isArray(config.MODELS) ? config.MODELS : [config.MODEL];
        if (!models.some(model => typeof model === "string" && model.trim())) {
            return "Falta configurar un modelo compatible. TruthLens no analizó el texto.";
        }
        return "";
    },

    parseJsonResponse(content) {
        const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
        try {
            return JSON.parse(cleaned);
        } catch {
            throw this.makeError("El servicio devolvió JSON inválido.", "invalid_json");
        }
    },

    systemPrompt() {
        return "Eres un asistente de análisis prudente. No realizas verificación externa, no inventas evidencia y devuelves exclusivamente JSON válido en español.";
    },

    httpError(status) {
        const messages = {
            400: ["La solicitud fue rechazada por su formato o por el modelo configurado.", "bad_request"],
            401: ["La API key no es válida.", "unauthorized"],
            403: ["La API key no tiene permiso para usar este servicio o modelo.", "forbidden"],
            429: ["Se alcanzó el límite de solicitudes. Espera un momento y reintenta.", "rate_limited"]
        };
        const [message, code] = messages[status]
            || (status >= 500
                ? ["El proveedor está temporalmente indisponible.", "provider_unavailable"]
                : ["El servicio rechazó la solicitud.", `http_${status}`]);
        const error = this.makeError(message, code);
        error.status = status;
        return error;
    },

    shouldTryNextModel(error) {
        return error?.status === 404
            || (error?.status === 400
                && /model|decommission|not_found/i.test(error.providerCode || ""));
    },

    userMessageForError(error) {
        return error?.message || "No se pudo completar el análisis. Puedes reintentar.";
    },

    makeError(message, code) {
        const error = new Error(message);
        error.code = code;
        return error;
    },

    makeCacheKey(payload) {
        const raw = JSON.stringify({
            text: payload.text || payload.paragraph || "",
            claims: (payload.claims || []).map(claim => claim.originalText),
            language: payload.language || "",
            url: payload.url || ""
        });
        let hash = 2166136261;
        for (let index = 0; index < raw.length; index += 1) {
            hash ^= raw.charCodeAt(index);
            hash = Math.imul(hash, 16777619);
        }
        return `${hash >>> 0}:${raw.length}`;
    },

    pruneCache() {
        const cutoff = Date.now() - this.CACHE_TTL_MS;
        this.cache.forEach((entry, key) => {
            if (entry.createdAt < cutoff) {
                this.cache.delete(key);
            }
        });
    }
};
