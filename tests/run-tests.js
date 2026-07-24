const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");

function load(files, extras = {}) {
    const sandbox = {
        console,
        setTimeout,
        clearTimeout,
        URL,
        Intl,
        AbortController,
        Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 },
        NodeFilter: {},
        document: { documentElement: { lang: "es" } },
        navigator: { language: "es" },
        location: { href: "https://example.test/articulo" },
        ...extras
    };
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    files.forEach(file => {
        vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox, { filename: file });
    });
    return sandbox;
}

async function run() {
    {
        console.log("Prueba: segmentación y extracción");
        const ctx = load(["utils/domUtils.js", "utils/textAnalyzer.js"]);
        const segments = ctx.DomUtils.splitSentences("El valor es 3.14. La Dra. Pérez llegó. Funciona bien.");
        assert.equal(segments.length, 3);
        const claims = ctx.TextAnalyzer.extractClaims(
            "Hola. La manzanilla cura el insomnio crónico. El agua es la mejor bebida."
        );
        assert.equal(claims.length, 2);
        assert.equal(claims[0].previousSentence, "Hola.");
        assert.equal(claims[1].claimType, "opinion");
    }

    {
        console.log("Prueba: fallback de segmentación");
        const fallbackIntl = {};
        const ctx = load(["utils/domUtils.js"], { Intl: fallbackIntl });
        const segments = ctx.DomUtils.splitSentences("El valor es 3.14. El Dr. Pérez llegó. Todo terminó.");
        assert.equal(segments.length, 3);
    }

    {
        console.log("Prueba: normalización");
        const ctx = load(["utils/colorMapper.js", "services/scoringEngine.js"]);
        const claim = {
            id: "claim-1",
            originalText: "Parece razonable.",
            sourceSentence: "Parece razonable.",
            claimType: "factual",
            domain: "general"
        };
        const normalized = ctx.ScoringEngine.normalize({
            claim: claim.originalText,
            sourceSentence: claim.sourceSentence,
            claimType: "factual",
            domain: "general",
            verifiability: "verifiable",
            verdict: "supported",
            evidenceLevel: "none",
            harmRisk: "low",
            confidence: 90,
            reason: "No se aportó evidencia.",
            misleadingBecause: "",
            missingEvidence: [],
            limitations: "Sin verificación externa."
        }, claim);
        assert.equal(normalized.verdict, "insufficient_evidence");
        assert.equal(normalized.confidence, 0.65);
        assert.equal(ctx.ScoringEngine.normalizeConfidence(0), 0);

        const incomplete = ctx.ScoringEngine.normalizeResults([], [claim]);
        assert.equal(incomplete[0].verdict, "service_error");
        assert.equal(incomplete[0].confidence, 0);
        assert.equal(incomplete[0].riskLabel, "No aplica");
    }

    {
        console.log("Prueba: metadatos WebP");
        const ctx = load(["services/mediaMetadataService.js"]);
        const result = ctx.MediaMetadataService.classify(
            ctx.MediaMetadataService.buildBaseMetadata("image", "https://example.test/photo.webp")
        );
        assert.equal(result.result, "Origen no determinable");
        assert.equal(result.confidence, null);
        assert.match(result.signals.join(" "), /no constituye evidencia/i);
    }

    {
        console.log("Prueba: errores del servicio IA");
        const ctx = load([
            "utils/colorMapper.js",
            "services/scoringEngine.js",
            "services/promptBuilder.js",
            "services/aiService.js"
        ]);
        ctx.TruthLensConfig = { API_KEY: "", MODELS: ["model"] };
        const claim = {
            id: "claim-1",
            originalText: "La empresa duplicó sus ingresos.",
            sourceSentence: "La empresa duplicó sus ingresos.",
            claimType: "factual",
            domain: "finance"
        };
        const missingKey = await ctx.AIService.analyze({ claims: [claim] }, { force: true });
        assert.equal(missingKey[0].verdict, "service_error");

        ctx.TruthLensConfig = { API_KEY: "test-key", MODELS: ["model"], TIMEOUT_MS: 5000 };
        ctx.fetch = async () => ({
            ok: false,
            status: 429,
            json: async () => ({ error: { code: "rate_limit" } })
        });
        const limited = await ctx.AIService.analyze({ text: "rate", claims: [claim] }, { force: true });
        assert.equal(limited[0].verdict, "service_error");
        assert.match(limited[0].reason, /límite/i);

        ctx.fetch = async () => ({
            ok: true,
            status: 200,
            json: async () => ({ choices: [{ message: { content: "{no-json" } }] })
        });
        const invalid = await ctx.AIService.analyze({ text: "invalid", claims: [claim] }, { force: true });
        assert.equal(invalid[0].verdict, "service_error");
        assert.match(invalid[0].reason, /JSON/i);
    }

    console.log("TruthLens: todas las pruebas automatizadas pasaron.");
}

run().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
