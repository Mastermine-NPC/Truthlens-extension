# TruthLens

Extensión Chrome Manifest V3 que ayuda a identificar afirmaciones evaluables y explica, con prudencia, qué evidencia falta. TruthLens **no es un verificador externo**: el modelo configurado razona sobre el texto y el contexto enviados, pero no consulta Internet, bases científicas ni registros oficiales.

## Qué hace

- Segmenta texto con `Intl.Segmenter` y extrae afirmaciones, opiniones, recomendaciones y predicciones.
- Envía el párrafo, la oración anterior/posterior, idioma, URL y título como contexto.
- Distingue evidencia insuficiente, respaldo aparente, contenido potencialmente engañoso, contradicción, opinión y error de servicio.
- Separa el nivel de evidencia del riesgo de daño.
- Resalta cada afirmación sin destruir enlaces, negritas ni eventos del sitio.
- Muestra un panel por clic, accesible por teclado y adaptable a móvil.
- Inspecciona únicamente URL y cabeceras de medios. No realiza análisis visual ni descarga el archivo.

## Límites importantes

- “Con respaldo aparente” no equivale a una verificación factual ni científica.
- URL y título son contexto, no evidencia.
- La ausencia de metadatos no demuestra que una imagen sea auténtica.
- TruthLens no diagnostica ni sustituye atención profesional.
- El modelo puede equivocarse; contrasta afirmaciones importantes con fuentes primarias.

## Instalación

1. Descarga o clona el proyecto.
2. Copia `config/config.example.js` como `config/config.js`.
3. Configura la API key y los modelos.
4. Abre `chrome://extensions`.
5. Activa **Modo de desarrollador**.
6. Pulsa **Cargar descomprimida** y elige esta carpeta.

Después de cada cambio local, abre `chrome://extensions` y pulsa el icono **Recargar** de TruthLens. Recarga también la pestaña que quieras probar, porque los content scripts ya inyectados no se actualizan solos.

## Configuración

`config/config.js`:

```javascript
window.TruthLensConfig = {
    API_KEY: "REEMPLAZA_CON_TU_API_KEY",
    MODELS: [
        "openai/gpt-oss-20b"
    ],
    TIMEOUT_MS: 25000
};
```

Los modelos disponibles y sus identificadores cambian. Confírmalos en la [documentación de modelos de Groq](https://console.groq.com/docs/models) y actualiza `MODELS`; TruthLens solo intenta otro modelo si el proveedor indica que el modelo configurado no está disponible. No agregues nombres supuestos.

### Seguridad de la API key

Una API key incluida en una extensión instalada **puede inspeccionarse** desde los archivos de la extensión o DevTools. Mantén `config/config.js` fuera de Git, usa una clave restringida y revócala si se expone.

Para producción, la arquitectura recomendada es un proxy propio seguro que:

- mantenga la clave en el servidor;
- autentique usuarios;
- aplique cuotas, validación y rate limiting;
- reenvíe solo los datos necesarios al proveedor.

Este repositorio no implementa ni despliega ese backend.

## Uso

1. Selecciona texto en una página.
2. Pulsa **Comprobar**.
3. Haz clic en un resaltado, o enfócalo y pulsa Enter/Espacio.
4. Cierra el panel con Escape, clic fuera o el botón cerrar.

Las selecciones se limitan a 8.000 caracteres, se extraen hasta 24 afirmaciones y las solicitudes se dividen en lotes de seis. Una caché temporal de cinco minutos evita solicitudes duplicadas sobre la misma selección.

## Inspección de medios

Usa el menú contextual sobre una imagen, video o audio. TruthLens intenta una petición `HEAD` para leer cabeceras accesibles. No considera WebP una señal de generación por IA, no descarga el contenido y devuelve **Origen no determinable** cuando no hay señales concluyentes.

## Pruebas

No se requieren dependencias:

```bash
node tests/run-tests.js
```

Los escenarios de interfaz, teclado, viewport, errores y medios están en [`tests/MANUAL_TESTS.md`](tests/MANUAL_TESTS.md).

## Privacidad

El texto seleccionado se envía al proveedor configurado para realizar el análisis. TruthLens no registra la API key ni el contenido en consola y no persiste selecciones; la caché existe solo en memoria durante la sesión de la página.

## Tecnologías

JavaScript puro, Chrome Extension Manifest V3 y API compatible con chat completions de Groq.
