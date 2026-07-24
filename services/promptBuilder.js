window.PromptBuilder = {

    build(input) {

        const payload = Array.isArray(input)
            ? { claims: input }
            : (input || {});

        const claims = (payload.claims || []).map(claim => ({
            claim: claim.originalText,
            sourceSentence: claim.sourceSentence || claim.originalText,
            previousSentence: claim.previousSentence || "",
            nextSentence: claim.nextSentence || ""
        }));

        const context = {
            paragraph: `${payload.paragraph || payload.text || ""}`.slice(0, 8000),
            language: payload.language || "es",
            pageUrl: payload.url || "",
            pageTitle: payload.title || ""
        };

        return `Analiza afirmaciones con prudencia. TruthLens no tiene acceso a Internet, bases de datos ni literatura externa en esta solicitud.

REGLAS OBLIGATORIAS
- Responde en español natural, breve y específico.
- No inventes fuentes, autores, estudios, fechas, citas ni enlaces.
- URL y título solo aportan contexto: nunca son evidencia.
- No digas que consultaste Internet, literatura o bases de datos.
- No marques "supported" solo porque algo parezca razonable o coincida con conocimiento general.
- Sin evidencia comprobable dentro del texto, usa "insufficient_evidence".
- Una advertencia médica ampliamente aceptada puede describirse como plausible, pero sin verificación externa debe quedar explícito y su evidencia no puede ser "strong".
- Separa evidenceLevel de harmRisk. El riesgo alto no demuestra falsedad.
- Usa confianza alta únicamente cuando la clasificación y el razonamiento la justifiquen. No inventes porcentajes.
- Explica el fragmento concreto que provoca la clasificación; evita frases de relleno repetidas.
- Para opiniones, recomendaciones y predicciones usa el tipo correcto. Una opinión no es falsa: es "opinion".
- No diagnostiques ni sustituyas atención profesional.
- Conserva literalmente claim y sourceSentence.
- Devuelve un resultado por cada entrada y en el mismo orden.

VALORES PERMITIDOS
claimType: factual | medical | scientific | opinion | recommendation | prediction | other
domain: health | science | politics | finance | technology | general | other
verifiability: verifiable | partially_verifiable | non_verifiable
verdict: supported | misleading | contradicted | insufficient_evidence | opinion | service_error
evidenceLevel: none | weak | moderate | strong
harmRisk: low | medium | high | critical
confidence: número entre 0 y 1

JSON ESTRICTO
{"results":[{"claim":"afirmación exacta evaluada","sourceSentence":"oración original","claimType":"factual","domain":"general","verifiability":"verifiable","verdict":"insufficient_evidence","evidenceLevel":"none","harmRisk":"low","confidence":0.35,"reason":"explicación específica y comprensible","misleadingBecause":"","missingEvidence":["evidencia concreta necesaria"],"limitations":"No hubo verificación externa."}]}

EJEMPLOS
1) "Este suplemento elimina todas las enfermedades." => {"claimType":"medical","domain":"health","verifiability":"verifiable","verdict":"misleading","evidenceLevel":"none","harmRisk":"critical","confidence":0.92,"reason":"La promesa absoluta «todas las enfermedades» atribuye eficacia universal sin evidencia aportada.","misleadingBecause":"Generaliza una cura total y puede retrasar tratamientos.","missingEvidence":["ensayos clínicos controlados para indicaciones concretas","evaluación regulatoria"],"limitations":"No se verificaron estudios ni composición."}
2) "La apendicitis puede requerir atención médica inmediata." => {"claimType":"medical","domain":"health","verifiability":"verifiable","verdict":"insufficient_evidence","evidenceLevel":"weak","harmRisk":"high","confidence":0.62,"reason":"Es una advertencia médica plausible y prudente, pero el texto no aporta una guía clínica verificable.","misleadingBecause":"","missingEvidence":["guía clínica de una autoridad sanitaria"],"limitations":"Plausibilidad general sin verificación externa; no es diagnóstico."}
3) "El agua es la mejor bebida." => {"claimType":"opinion","domain":"health","verifiability":"non_verifiable","verdict":"opinion","evidenceLevel":"none","harmRisk":"low","confidence":0.96,"reason":"«La mejor» expresa una preferencia sin un criterio objetivo definido.","misleadingBecause":"","missingEvidence":[],"limitations":"Las preferencias no se verifican como hechos."}
4) "La empresa duplicó sus ingresos este año." => {"claimType":"factual","domain":"finance","verifiability":"verifiable","verdict":"insufficient_evidence","evidenceLevel":"none","harmRisk":"medium","confidence":0.78,"reason":"La cifra es comprobable, pero no se incluyen estados financieros ni el periodo de comparación.","misleadingBecause":"","missingEvidence":["estados financieros del periodo","definición de ingresos y periodo comparable"],"limitations":"No se consultaron registros financieros."}
5) "El agua hierve a 100 °C al nivel del mar." => {"claimType":"scientific","domain":"science","verifiability":"verifiable","verdict":"insufficient_evidence","evidenceLevel":"weak","harmRisk":"low","confidence":0.7,"reason":"La condición «al nivel del mar» hace la afirmación precisa y plausible, pero TruthLens no verificó una fuente externa.","misleadingBecause":"","missingEvidence":["referencia física sobre presión y punto de ebullición"],"limitations":"No hubo verificación externa."}

CONTEXTO
${JSON.stringify(context)}

AFIRMACIONES
${JSON.stringify(claims)}`;
    }
};
