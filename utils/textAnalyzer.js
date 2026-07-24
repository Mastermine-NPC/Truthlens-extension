window.TextAnalyzer = {

    MAX_SELECTION_CHARS: 8000,
    MAX_CLAIMS: 24,

    extractClaims(text, options = {}) {
        const input = `${text || ""}`.slice(0, this.MAX_SELECTION_CHARS);
        const language = options.language || document.documentElement?.lang || navigator.language || "es";
        const sentences = DomUtils.segmentSentences(input, language);
        const claims = [];

        sentences.forEach((sentence, sentenceIndex) => {
            this.extractFromSentence(sentence).forEach(part => {
                if (claims.length >= this.MAX_CLAIMS || !this.isEvaluableClaim(part.text)) {
                    return;
                }
                const claim = this.buildClaim(part.text, part.start, part.end, claims.length + 1);
                claim.sourceSentence = sentence.text;
                claim.previousSentence = sentences[sentenceIndex - 1]?.text || "";
                claim.nextSentence = sentences[sentenceIndex + 1]?.text || "";
                claims.push(claim);
            });
        });

        return claims;
    },

    extractFromSentence(sentence) {
        const text = sentence.text;
        const parts = [];
        const boundary = /;\s+|\s+(?:pero|mientras que|aunque)\s+/gi;
        let cursor = 0;
        let match;

        while ((match = boundary.exec(text))) {
            const candidate = this.trimPart(text.slice(cursor, match.index), sentence.start + cursor);
            if (candidate.text) {
                parts.push(candidate);
            }
            cursor = boundary.lastIndex;
        }

        const finalPart = this.trimPart(text.slice(cursor), sentence.start + cursor);
        if (finalPart.text) {
            parts.push(finalPart);
        }
        return parts;
    },

    trimPart(text, start) {
        const leading = text.match(/^[\s,;:–—-]*/)?.[0].length || 0;
        const clean = text.slice(leading).trim();
        return { text: clean, start: start + leading, end: start + leading + clean.length };
    },

    isEvaluableClaim(text) {
        const clean = text.replace(/\s+/g, " ").trim();
        const words = clean.match(/[\p{L}\p{N}%°]+/gu) || [];
        if (words.length < 3 || clean.endsWith("?")) {
            return false;
        }
        if (/^(hola|gracias|bienvenid[oa]s?|por (?:otra|una) parte|sin embargo|además)[.!]*$/i.test(clean)) {
            return false;
        }

        const hasPredicate = /\b(es|son|era|fue|será|puede|podría|debe|debería|tiene|tendrá|hay|cura|elimina|causa|provoca|reduce|aumenta|mejora|empeora|requiere|afirma|demuestra|duplica|funciona|prefiero|creo|opino|parece|recomiendo)\b/i.test(clean);
        const hasVerbalEnding = /\b[\p{L}]+(?:a|e|i|ó|an|en|aron|ieron|aba|ía|ará|erá|irá|ría|rían)\b/iu.test(clean);
        return hasPredicate || hasVerbalEnding;
    },

    buildClaim(originalText, startIndex, endIndex, index) {
        const normalizedClaim = originalText.replace(/\s+/g, " ").trim();
        const claimType = this.detectClaimType(normalizedClaim);
        const domain = this.detectDomain(normalizedClaim);
        return {
            id: `claim-${index}`,
            originalText,
            normalizedClaim,
            claimType,
            domain,
            startIndex,
            endIndex,
            needsEvidence: !["opinion", "recommendation"].includes(claimType)
        };
    },

    detectClaimType(text) {
        const lower = text.toLowerCase();
        if (/\b(creo|opino|me gusta|la mejor|el mejor|prefiero|me parece)\b/.test(lower)) return "opinion";
        if (/\b(recomiendo|deber[ií]as?|conviene|toma|evita|prueba)\b/.test(lower)) return "recommendation";
        if (/\b(?:será|ocurrirá|aumentará|disminuirá|va a|podría ocurrir|se espera)\b/.test(lower)) return "prediction";
        if (/\b(cura|tratamiento|apendicitis|c[aá]ncer|m[eé]dic|salud|enfermedad|s[ií]ntoma|vacuna|suplemento|insomnio)\b/.test(lower)) return "medical";
        if (/\b(cient[ií]fic|estudio|ensayo|evidencia|f[ií]sica|qu[ií]mica|biolog[ií]a|temperatura)\b/.test(lower)) return "scientific";
        return "factual";
    },

    detectDomain(text) {
        const lower = text.toLowerCase();
        if (/\b(apendicitis|insomnio|salud|m[eé]dic|cura|tratamiento|enfermedad|vacuna|suplemento|bebida)\b/.test(lower)) return "health";
        if (/\b(cient[ií]fic|estudio|ensayo|f[ií]sica|qu[ií]mica|biolog[ií]a|hierve)\b/.test(lower)) return "science";
        if (/\b(gobierno|presidente|congreso|elecci[oó]n|partido|pol[ií]tica)\b/.test(lower)) return "politics";
        if (/\b(ingresos|precio|mercado|acciones|bolsa|inflaci[oó]n|financ)\b/.test(lower)) return "finance";
        if (/\b(tecnolog[ií]a|software|algoritmo|internet|inteligencia artificial)\b/.test(lower)) return "technology";
        return "general";
    },

    analyze(sentence) {
        const claims = this.extractClaims(sentence);
        return claims[0]
            ? ScoringEngine.serviceError(claims[0], "El análisis local no determina verdad o falsedad.")
            : null;
    }
};
