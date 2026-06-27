window.AIService = {

    async analyze(sentences) {

        const prompt =
            PromptBuilder.build(
                sentences
            );

        const models =
            TruthLensConfig.MODELS
            || [TruthLensConfig.MODEL];

        for (const model of models) {

            try {

                console.log(
                    "Trying model:",
                    model
                );

                const response =
                    await fetch(
                        "https://api.groq.com/openai/v1/chat/completions",
                        {
                            method: "POST",

                            headers: {

                                "Authorization":
                                    `Bearer ${TruthLensConfig.API_KEY}`,

                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify({

                                    model: model,

                                    messages: [

                                        {
                                            role:
                                                "system",

                                            content:
`Eres un analista académico de veracidad.

Analiza cada oración independientemente.

No inventes hechos.

No declares falsedad sin evidencia.

Evalúa:

- exageración
- manipulación
- claim médico
- plausibilidad
- desinformación

Devuelve SOLO JSON válido.`
                                        },

                                        {
                                            role:
                                                "user",

                                            content:
                                                prompt
                                        }
                                    ],

                                    temperature:
                                        0.1,

                                    response_format: {
                                        type:
                                            "json_object"
                                    }
                                })
                        }
                    );

                const raw =
                    await response.json();

                console.log(
                    "TruthLens RAW:",
                    raw
                );

                if (!response.ok) {

                    throw new Error(
                        raw.error?.message
                        || "Groq error"
                    );
                }

                const text =
                    raw.choices?.[0]
                    ?.message
                    ?.content;

                console.log(
                    "TruthLens text:",
                    text
                );

                if (!text) {

                    throw new Error(
                        "Empty response"
                    );
                }

                let parsed;

                try {

                    parsed =
                        JSON.parse(
                            text
                        );

                } catch {

                    const cleaned =
                        text
                        .replace(
                            /```json/g,
                            ""
                        )
                        .replace(
                            /```/g,
                            ""
                        )
                        .trim();

                    parsed =
                        JSON.parse(
                            cleaned
                        );
                }

                return (
                    parsed.results
                    || []
                ).map(
                    result =>
                        ScoringEngine
                        .normalize(
                            result
                        )
                );

            } catch (err) {

                console.warn(
                    `Model failed:
                    ${model}`,
                    err
                );
            }
        }

        return sentences.map(
            sentence => ({

                sentence,

                risk:
                    "medium",

                confidence:
                    0,

                verdict:
                    "service_error",

                explanation:
                    "La IA no respondió."
            })
        );
    }
};