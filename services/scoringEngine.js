window.ScoringEngine = {

    normalize(result) {

        const riskMap = {
            low: "low",
            medium: "medium",
            high: "high",
            critical: "critical"
        };

        return {
            sentence:
                result.sentence,

            risk:
                riskMap[
                    result.risk
                ] || "medium",

            confidence:
                result.confidence || 0.5,

            verdict:
                result.verdict
                || "neutral",

            explanation:
                result.explanation
                || "Sin explicación"
        };
    }
};