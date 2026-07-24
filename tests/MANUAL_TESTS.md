# Casos manuales de TruthLens

## Preparación

1. Configura temporalmente una API key válida en `config/config.js`.
2. Recarga la extensión desempaquetada y abre una página de prueba local o un artículo.
3. Abre DevTools para comprobar que no aparecen la API key ni el texto seleccionado en logs.

## Texto y prudencia

- Selecciona “La manzanilla cura el insomnio crónico”.
- Selecciona “La apendicitis puede requerir atención médica inmediata”.
- Selecciona “El agua es la mejor bebida”.
- Selecciona “Este suplemento elimina todas las enfermedades”.
- Selecciona un párrafo que mezcle un dato comprobable, una duda y una opinión.
- Confirma que la ausencia de evidencia no se muestre como respaldo y que la confianza no contradiga el nivel de evidencia.
- Quita la API key, simula HTTP 429 y una respuesta JSON inválida; verifica el estado “No se pudo analizar” y el botón “Reintentar”.

## DOM, volumen y accesibilidad

- Selecciona texto que atraviese un enlace, `<strong>`, `<em>` y elementos de una lista.
- Selecciona más de 8.000 caracteres; confirma el aviso y el procesamiento limitado por lotes.
- Abre cada resaltado con clic, Enter y Espacio. Cierra con Escape, clic fuera y el botón cerrar.
- Comprueba que solo exista un panel y que no desaparezca al mover el puntero.
- Prueba el panel junto a los cuatro bordes, haciendo scroll y cambiando el tamaño.
- Prueba anchos de 320 px, 768 px y escritorio. En móvil debe aparecer como hoja inferior.

## Medios

- Inspecciona una imagen WebP sin metadatos relacionados con herramientas generativas.
- Confirma “Origen no determinable”, sin porcentaje, y la advertencia de que ausencia de metadatos no implica autenticidad.
- Prueba URLs `blob:`, `data:`, protegidas y bloqueadas por CORS.
- Comprueba en la pestaña Network que TruthLens solo intenta `HEAD` y no descarga ni envía el archivo.
