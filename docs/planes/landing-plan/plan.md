# Portada de presentación — rediseño

Plan de reemplazo de la portada actual. La página que está en `/` (papel claro, grotesca negra, celdas amarillas y un marquee de palabras sueltas) se reescribe por completo. El tablero autenticado no se toca: sigue siendo el cierre de la demo.

Audiencia doble, en este orden de lectura:

1. Una empresa que ve el proyecto por primera vez y tiene que entender qué problema resuelve y cómo circula un aviso.
2. El tribunal, que ya conoce la tesis y necesita reconocer el laboratorio, el pipeline y la cifra medida.

Una sola acción: **Iniciar sesión**. La sesión existente abre `/tablero`.

## Dirección

Instrumento de operaciones, oscuro y preciso. Se lee como la consola con la que se va a demostrar el trabajo, con la calma de una pieza editorial. El movimiento existe para seguir un aviso a lo largo del circuito. Cada sección tiene un solo gesto.

Se descartan, con la búsqueda de diseño en la mano:

- Arcilla, Baloo 2 y Comic Neue. La búsqueda los devolvió porque la palabra «educativo» cayó del lado infantil. El proyecto se presenta a empresas.
- Navy claro, EB Garamond y Lato. La segunda búsqueda los devolvió como «confianza institucional» de estudio jurídico. Es creíble y es genérico.
- Neón, glitch, scanlines y tipografía de terminal en toda la página. Disfrazan el laboratorio.
- El clima actual: fondo de papel, mayúsculas a peso 900 y acento amarillo cromático.

Lo que sí se toma de esas búsquedas:

- Estructura de autoridad: misión, prueba medida, recorrido de la solución, cierre con la misma acción. Sin precios, sin logos de terceros y sin formulario de ventas.
- Superficie oscura de consola: fondo `#070B14`, paneles `#12182A`, texto `#E7EEF8`. El texto sobre panel oscuro se verifica a 4.5:1 antes de dar por cerrado el contraste. El cian `#7DD3FC` marca solo la traza que se está moviendo. El ámbar `#F5B942` aparece solo dentro de la ficha del caso, en el nivel de la alerta.
- Tipografía **Modern Dark Cinema**: Inter para título, cuerpo y etiquetas. Inter 700 con tracking ajustado en el título; Inter 400 a 16px y interlineado 1.5 en el cuerpo; Inter 500 en versalitas para las etiquetas de estación. Los campos de la ficha (hora, nivel, estado) usan **Fira Code**, el par de tablero de datos, y nada más.
- Vidrio en un solo lugar: el panel del caso en el héroe y en el recorrido. `backdrop-filter` de 12px, borde de 1px blanco al 18%. El resto de las tarjetas son opacas, para que el texto no dependa del blur. Si el sistema pide menos transparencia, el panel pasa a sólido `#12182A`.
- Movimiento complejo, acotado. Ver la sección de motion.

Iconos de Lucide, en trazo, 20px, con el mismo color que la etiqueta. Ningún emoji.

## Qué se dice

La voz es la de quien está presentando el laboratorio: concreta, en español, con los nombres reales del circuito. Una frase explica un paso. No hay eslogan intercambiable con otro producto.

**Héroe**

- Kicker: `Mini-SOC · tesis · Tecnicatura Universitaria en Programación`
- Título: `El aviso no se queda en el sensor.`
- Bajada: `En el laboratorio, Suricata, Fail2ban y el agente de Wazuh ven el hecho. Cada dos minutos, n8n lo baja a Neon, le pide reputación y lugar y, si escala, lo abre como caso. El tablero solo lee lo que ya quedó escrito.`
- Acción: `Iniciar sesión`

**Marquesina**, debajo de la barra, una sola línea que es el circuito y no un muro de marcas:

`Laboratorio Ubuntu · Suricata · Fail2ban · Agente Wazuh · Manager en AWS · wazuh-alerts · n8n cada 2 min · Neon · AbuseIPDB · ip-api · incidente · Discord · tablero`

Se pausa al pasar el puntero y al recibir foco. Con `prefers-reduced-motion: reduce` queda quieta, en una sola copia legible.

**El problema**, dos estados del mismo aviso:

- Título: `Si el pipeline está pausado, la alerta muere en el índice.`
- Tarjeta A, `Índice de Wazuh`: `La alerta existe. Nadie le pide reputación, nadie le asigna un lugar y no hay caso para abrir.`
- Tarjeta B, `Neon`: `La misma alerta queda en soc_events, con país, puntuación de AbuseIPDB y, si el nivel alcanza el corte, un incidente.`

**El recorrido**, un solo intento de SSH, contado en seis tiempos. Es el ejemplo del laboratorio (reglas 100100 y 100101), rotulado como recorrido de demostración. No es un caso en vivo ni una fila de la base.

1. **Laboratorio.** `El intento sale del entorno de prueba y entra a la VM Ubuntu 24.04. Suricata mira la red, Fail2ban el acceso y el agente de Wazuh junta el registro.`
2. **Detección.** `El manager en AWS aplica la regla. Varios intentos de usuario SSH inválido, o varias contraseñas fallidas, quedan como alerta en wazuh-alerts.`
3. **Ingesta.** `SOC-Core-Pipeline despierta cada dos minutos, descarta lo que está por debajo del nivel 5 y guarda el resto en Neon. Si la misma alerta vuelve a entrar, no se duplica.`
4. **Reputación y lugar.** `AbuseIPDB dice si esa dirección ya fue reportada. ip-api devuelve país y coordenadas. Una alerta sin dirección de origen no pasa por este paso.`
5. **Caso.** `Si en los últimos diez minutos entró una alerta de nivel 10 o más, el pipeline abre el incidente y puede avisar por Discord. La tesis mide el caso, no ese aviso.`
6. **Tablero.** `El ingreso abre la lectura: resumen, incidentes, mapa, MITRE, trazas y salud del circuito. Esta página no lanza la prueba.`

Al lado, una ficha que se completa con el scroll. Empieza vacía y termina así, con rótulos de campo y valores de demostración marcados como ejemplo:

| Campo | Cuando el recorrido termina |
| --- | --- |
| Origen | Laboratorio · intento SSH |
| Regla | 100100 · usuarios SSH inválidos |
| Nivel | 10 o más · escala a caso |
| Ingesta | ciclo de 2 min · sin duplicar |
| Reputación | AbuseIPDB · si hay IP pública |
| Lugar | país y coordenadas · ip-api |
| Estado | DETECTED y, al cerrar, RESOLVED |
| Lectura | tablero de solo lectura |

**La cifra**, una sola, con su ventana al lado. No se agregan tiempos, porcentajes ni totales históricos.

`73 casos` · `Del 10 al 27 de septiembre de 2026. Ventana del corpus, apartado 6.1, consulta B.5. Los cinco incidentes de prueba quedan afuera. Las campañas de noviembre no entran en esta cifra.`

**Qué se lee después del ingreso**, seis tarjetas que nombran pantallas reales del tablero:

- **Resumen.** El estado del circuito en la ventana elegida.
- **Incidentes.** El caso, de la detección al cierre.
- **Mapa.** El lugar que devolvió la geolocalización.
- **MITRE.** La técnica asociada a la regla que disparó.
- **Trazas.** El camino de un evento concreto, de la alerta al caso.
- **Salud.** Si el pipeline está escribiendo o si el último ciclo falló.

**Cierre**

- Título: `El tablero está detrás del ingreso.`
- Texto: `La sesión abre el resumen. A partir de ahí se recorren los casos que el pipeline ya guardó.`
- Acción: `Iniciar sesión`
- A la derecha, un hueco con proporción 16:10 rotulado `Resumen`. Ahí entra una captura tomada del producto. Hasta entonces el hueco dice `Captura del tablero Resumen, tomada del producto.` No se dibuja un navegador alrededor.

**Pie**, un párrafo: `LogSquad. Alarcón y Hernández. Técnico universitario en Programación. Laboratorio académico para mostrar cómo un aviso queda como caso.`

## Cómo se recorre

Barra fija: `Mini-SOC` a la izquierda; anclas `Recorrido`, `Corpus`, `Tablero` al centro; `Iniciar sesión` a la derecha. En 375px las anclas pasan a una fila debajo del nombre, con área táctil de 44px, y el botón se mantiene. `scroll-padding-top` igual a la altura de la barra, para que el foco y las anclas no queden tapados.

Orden de la página:

1. Barra.
2. Marquesina del circuito.
3. Héroe, con el título y, a la derecha en escritorio, el panel de vidrio del caso todavía vacío. Una línea de traza recorre el borde superior del panel, una sola vez, al cargar.
4. Las dos tarjetas del mismo aviso: índice quieto y Neon que recibe el registro. Entran con un stagger corto al llegar al viewport.
5. **Única sección anclada al scroll.** A la izquierda, los seis tiempos; a la derecha, la ficha. Al bajar, el tiempo activo cambia y la ficha gana el campo que corresponde. La sección mide alrededor de un 160% de alto extra (`end: +=160%`), con `scrub` cerca de 1, para que el cambio acompañe a la barra y no salte. En menos de 1024px no se ancla: los seis tiempos se apilan y la ficha queda arriba, completa, porque anclar en el teléfono pelea con el scroll nativo.
6. La fila de los 73 casos.
7. Las seis lecturas del tablero, en grilla de dos y tres. En 375px, una columna.
8. Cierre con la acción y el hueco de la captura.
9. Pie.

El héroe no usa foto de atardecer. El fondo es el campo oscuro, con una retícula muy baja (líneas al 6% de blanco) que se desplaza 20% más lento que el título, solo dentro del héroe. Eso es todo el parallax de la página.

## Motion

Stack de la página: React 19 y Vite. El anclaje al scroll usa GSAP ScrollTrigger, con limpieza en el efecto. `@gsap/react` (`useGSAP` con `scope` en el contenedor) evita dejar triggers vivos al salir de la ruta. No se usan plugins de pago: ni SplitText ni Flip. El título entra con una opacidad y 24px, una sola vez; no se parte letra por letra.

Presupuesto, para no animar todo:

| Lugar | Gesto | Duración |
| --- | --- | --- |
| Héroe | título y bajada entran; la traza recorre el panel una vez | 600ms, `power2.out` |
| Marquesina | desplazamiento lineal continuo | ~48s por vuelta |
| Dos tarjetas | aparecen al entrar, 80ms entre una y otra | 500ms |
| Recorrido | anclado, atado al scroll, un campo de la ficha por tiempo | scrub |
| Seis lecturas | revelado al entrar, hasta seis ítems | 400ms, stagger 0.06 |
| Resto | quieto | — |

Con `prefers-reduced-motion: reduce` no hay anclaje, no hay parallax y no hay marquesina en movimiento. El recorrido se muestra como lista completa con la ficha ya llena. Las anclas siguen usando `scroll-behavior: smooth` salvo en esa preferencia, donde el salto es directo.

Hover de tarjeta: borde que pasa al cian de la traza en 200ms y elevación de 2px. Nada de escala grande. El foco visible es un anillo de 3px, separado del control, color `#7DD3FC`.

## Rutas y archivos

`/` ya es la portada pública y `/tablero` el resumen autenticado. Eso se mantiene.

| Ruta | Qué es |
| --- | --- |
| `/` | Portada, sin sesión |
| `/login` | El login que ya existe |
| `/tablero` | Resumen y el resto de las pantallas, con sesión |

Archivos de esta página:

- `dashboard/frontend/src/pages/PresentacionPage.tsx` — se reescribe con las secciones y la copia de este plan.
- `dashboard/frontend/src/pages/presentacion.css` — se reescribe con los tokens de esta página. Los tokens viven en la hoja de la portada, no en el tablero.
- `dashboard/frontend/src/pages/tokens.css` — se dejan de usar las variables de papel, amarillo y peso 900 para `.landing`. Si otra pantalla no las importa, el archivo puede quedar vacío de reglas de portada.
- Dependencia nueva, solo en `dashboard/frontend`: `gsap` y `@gsap/react`. Sirven para anclar el recorrido al scroll y limpiar el trigger al desmontar. Se anota en el commit.

`App.tsx`, el login y el menú del tablero no cambian de ruta.

## Qué no entra

- Un botón para lanzar la prueba. La API del tablero es de solo lectura, el circuito tarda un ciclo de dos minutos y el ataque se muestra en el laboratorio.
- Métricas que la tesis no midió en esta portada. MTTA, MTTR, tasas y totales históricos se ven, si corresponden, dentro del tablero, con su ventana. Acá la única cifra es 73.
- Citas, logos de Wazuh, AWS, n8n o Neon, y un muro de marcas.
- Más de una sección anclada al scroll.
- Datos de un caso real presentados como si la ficha estuviera conectada a Neon. La ficha es el recorrido de demostración y lo dice.
