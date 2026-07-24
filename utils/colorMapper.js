window.ColorMapper = {

    VERDICT_PALETTE: {
        supported: { label: "Con respaldo aparente", border: "#15803d", background: "rgba(34,197,94,.20)", badge: "#dcfce7" },
        insufficient_evidence: { label: "Evidencia insuficiente", border: "#ca8a04", background: "rgba(250,204,21,.22)", badge: "#fef9c3" },
        misleading: { label: "Potencialmente engañoso", border: "#ea580c", background: "rgba(249,115,22,.22)", badge: "#ffedd5" },
        contradicted: { label: "Contradicho", border: "#dc2626", background: "rgba(239,68,68,.20)", badge: "#fee2e2" },
        opinion: { label: "Opinión", border: "#2563eb", background: "rgba(59,130,246,.16)", badge: "#dbeafe" },
        service_error: { label: "No se pudo analizar", border: "#64748b", background: "rgba(100,116,139,.18)", badge: "#e2e8f0" }
    },

    RISK_LABELS: {
        low: "Bajo",
        medium: "Medio",
        high: "Alto",
        critical: "Crítico",
        none: "No aplica"
    },

    EVIDENCE_LABELS: {
        none: "Ninguna",
        weak: "Débil",
        moderate: "Moderada",
        strong: "Fuerte"
    },

    CLAIM_TYPE_LABELS: {
        factual: "Afirmación factual",
        medical: "Afirmación médica",
        scientific: "Afirmación científica",
        opinion: "Opinión",
        recommendation: "Recomendación",
        prediction: "Predicción",
        other: "Otro"
    },

    DOMAIN_LABELS: {
        health: "Salud",
        science: "Ciencia",
        politics: "Política",
        finance: "Finanzas",
        technology: "Tecnología",
        general: "General",
        other: "Otro"
    },

    getPalette(verdict, risk) {
        const base = this.VERDICT_PALETTE[verdict] || this.VERDICT_PALETTE.service_error;
        const critical = risk === "critical"
            && !["supported", "opinion", "service_error"].includes(verdict);
        return {
            ...base,
            ...(critical ? {
                border: "#dc2626",
                background: "rgba(239,68,68,.20)",
                badge: "#fee2e2"
            } : {}),
            riskLabel: this.getRiskLabel(risk)
        };
    },

    getColor(verdict) {
        return this.getPalette(verdict).border;
    },

    getLabel(verdict) {
        return (this.VERDICT_PALETTE[verdict] || this.VERDICT_PALETTE.service_error).label;
    },

    getRiskLabel(risk) {
        return this.RISK_LABELS[risk] || "No aplica";
    },

    getEvidenceLabel(level) {
        return this.EVIDENCE_LABELS[level] || "Ninguna";
    },

    getClaimTypeLabel(type) {
        return this.CLAIM_TYPE_LABELS[type] || this.CLAIM_TYPE_LABELS.other;
    },

    getDomainLabel(domain) {
        return this.DOMAIN_LABELS[domain] || this.DOMAIN_LABELS.other;
    }
};
