window.PromptBuilder = {

    build(sentences) {

        return `
Eres un analista académico.

Debes analizar
cada oración
independientemente.

NO inventes hechos.

NO determines falsedad
sin evidencia.

Clasifica:

- low
- medium
- high
- critical

critical:
claim médico extraordinario,
absolutismos,
afirmaciones sospechosas.

Responde SOLO JSON válido.

Formato:

{
  "results": [
    {
      "sentence": "...",
      "risk": "...",
      "confidence": 0.0,
      "verdict": "...",
      "explanation": "..."
    }
  ]
}

Texto:

${JSON.stringify(sentences)}
`;
    }
};