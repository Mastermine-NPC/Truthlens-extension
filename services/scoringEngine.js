window.ScoringEngine = {

    ENUMS: {
        claimType: new Set(["factual", "medical", "scientific", "opinion", "recommendation", "prediction", "other"]),
        domain: new Set(["health", "science", "politics", "finance", "technology", "general", "other"]),
        verifiability: new Set(["verifiable", "partially_verifiable", "non_verifiable"]),
        verdict: new Set(["supported", "misleading", "contradicted", "insufficient_evidence", "opinion", "service_error"]),
        evidenceLevel: new Set(["none", "weak", "moderate", "strong"]),
        harmRisk: new Set(["low", "medium", "high", "critical"])
    },

    normalizeResults(results, claims) {
        if (!Array.isArray(results)) {
            return claims.map(claim => this.serviceError(claim, "La respuesta no contiene una lista de resultados válida."));
        }

        return claims.map((claim, index) => {
            const match = results.find(item =>
                item && (
                    item.claim === claim.originalText
                    || item.sourceSentence === claim.sourceSentence
                )
            );

            if (!match || index >= results.length) {
                return this.serviceError(claim, "El análisis quedó incompleto: el servicio no devolvió esta afirmación.");
            }

            return this.normalize(match, claim);
        });
    },

    normalize(result, claim = {}) {
        if (!result || typeof result !== "object") {
            return this.serviceError(claim, "El resultado recibido no es válido.");
        }

        const requiredEnums = ["claimType", "domain", "verifiability", "verdict", "evidenceLevel", "harmRisk"];
        const invalidField = requiredEnums.find(field => !this.ENUMS[field].has(result[field]));

        if (invalidField) {
            return this.serviceError(claim, `El servicio devolvió un valor inválido en «${invalidField}».`);
        }

        let verdict = result.verdict;
        let evidenceLevel = result.evidenceLevel;
        let confidence = this.normalizeConfidence(result.confidence);
        let harmRisk = result.harmRisk;
        const limitations = this.cleanText(result.limitations) || "TruthLens no realizó verificación externa.";

        if (verdict === "supported" && evidenceLevel === "none") {
            verdict = "insufficient_evidence";
        }

        if (evidenceLevel === "none") {
            confidence = Math.min(confidence, verdict === "misleading" ? 0.82 : 0.65);
        } else if (evidenceLevel === "weak") {
            confidence = Math.min(confidence, 0.78);
        }

        if (verdict === "service_error") {
            confidence = 0;
            harmRisk = "low";
            evidenceLevel = "none";
        }

        const sourceText = this.cleanText(result.sourceSentence)
            || claim.sourceSentence
            || claim.originalText
            || "";

        const normalized = {
            id: claim.id || `claim-${Date.now()}`,
            claim: this.cleanText(result.claim) || claim.originalText || sourceText,
            originalText: claim.originalText || this.cleanText(result.claim) || sourceText,
            sourceSentence: sourceText,
            sentence: sourceText,
            claimType: result.claimType,
            domain: result.domain,
            verifiability: result.verifiability,
            verdict,
            evidenceLevel,
            harmRisk,
            risk: harmRisk,
            confidence,
            reason: this.cleanText(result.reason) || "El servicio no proporcionó una explicación concreta.",
            misleadingBecause: this.cleanText(result.misleadingBecause),
            missingEvidence: Array.isArray(result.missingEvidence)
                ? result.missingEvidence.map(item => this.cleanText(item)).filter(Boolean).slice(0, 6)
                : [],
            limitations,
            incomplete: verdict === "service_error",
            startIndex: claim.startIndex,
            endIndex: claim.endIndex
        };

        normalized.verdictLabel = ColorMapper.getLabel(verdict);
        normalized.categoryLabel = normalized.verdictLabel;
        normalized.evidenceLabel = ColorMapper.getEvidenceLabel(evidenceLevel);
        normalized.riskLabel = verdict === "service_error" ? "No aplica" : ColorMapper.getRiskLabel(harmRisk);
        normalized.claimTypeLabel = ColorMapper.getClaimTypeLabel(result.claimType);
        normalized.domainLabel = ColorMapper.getDomainLabel(result.domain);
        normalized.palette = ColorMapper.getPalette(verdict, harmRisk);
        return normalized;
    },

    normalizeConfidence(value) {
        const number = typeof value === "number" ? value : Number(value);
        if (!Number.isFinite(number)) {
            return 0;
        }
        const ratio = number > 1 ? number / 100 : number;
        return Math.max(0, Math.min(1, ratio));
    },

    serviceError(claim = {}, message = "No se pudo completar el análisis.", code = "service_error") {
        return this.normalize({
            claim: claim.originalText || "",
            sourceSentence: claim.sourceSentence || claim.originalText || "",
            claimType: this.ENUMS.claimType.has(claim.claimType) ? claim.claimType : "other",
            domain: this.ENUMS.domain.has(claim.domain) ? claim.domain : "other",
            verifiability: "partially_verifiable",
            verdict: "service_error",
            evidenceLevel: "none",
            harmRisk: "low",
            confidence: 0,
            reason: message,
            misleadingBecause: "",
            missingEvidence: [],
            limitations: `Análisis incompleto (${code}). Puedes reintentar.`
        }, claim);
    },

    fallbackLocal(claims, reason) {
        return claims.map(claim => this.serviceError(
            claim,
            reason || "El servicio de análisis no está disponible.",
            "local_fallback_disabled"
        ));
    },

    cleanText(value) {
        return typeof value === "string"
            ? value.replace(/\s+/g, " ").trim()
            : "";
    }
};
