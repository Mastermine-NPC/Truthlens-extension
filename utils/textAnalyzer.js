window.TextAnalyzer = {

    analyze(sentence) {

        const lower =
            sentence.toLowerCase();

        let score = 0;

        let reasons = [];

        const redFlags = [
            "100%",
            "cura el cáncer",
            "cura",
            "milagroso",
            "garantizado",
            "siempre",
            "nunca",
            "todos",
            "nadie"
        ];

        const emotionalManipulation = [
            "te están mintiendo",
            "verdad oculta",
            "impactante",
            "no quieren que sepas"
        ];

        const suspiciousClaims = [
            "elimina enfermedades",
            "sanación instantánea"
        ];

        redFlags.forEach(word => {

            if (lower.includes(word)) {

                score += 5;

                reasons.push(
                    `Claim riesgoso detectado:
                    "${word}"`
                );
            }
        });

        emotionalManipulation.forEach(word => {

            if (lower.includes(word)) {

                score += 4;

                reasons.push(
                    `Manipulación emocional:
                    "${word}"`
                );
            }
        });

        suspiciousClaims.forEach(word => {

            if (lower.includes(word)) {

                score += 5;

                reasons.push(
                    `Claim extraordinario:
                    "${word}"`
                );
            }
        });

        let risk = "low";

        if (score >= 8) {
            risk = "critical";
        }
        else if (score >= 4) {
            risk = "high";
        }

        return {
            sentence,
            risk,
            explanation:
                reasons.length
                ? reasons.join("<br>")
                : "No se detectaron señales problemáticas."
        };
    }
};