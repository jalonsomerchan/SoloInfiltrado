# Infiltrado

Juego presencial para 3–24 personas en un solo dispositivo. React, TypeScript y Vite. La instalación y la primera carga necesitan conexión. Tras la activación del service worker se puede jugar sin red. Las nuevas versiones esperan a que se cierren las pestañas abiertas del juego.

## Desarrollo

Con Node 24, ejecuta `npm ci` y `npm run dev`. Para verificar producción ejecuta `npm test`, `npm run build`, `npx playwright install chromium` y `npm run e2e`. Playwright inicia una vista previa en el puerto 4175. La compilación genera `dist/`.

## Publicación

En GitHub configura Settings → Pages → Source → GitHub Actions y el dominio personalizado `soloinfiltrado.alon.one`. En el DNS de alon.one, el CNAME de `soloinfiltrado` debe apuntar a `jalonsomerchan.github.io`. Activa HTTPS cuando el certificado esté disponible. El flujo Pages ejecuta las pruebas y publica dist al actualizar master o iniciarlo manualmente. El archivo public/CNAME se copia en la compilación.

Como alternativa, en Cloudflare Pages usa master, Node 24, comando `npm run build` y directorio `dist`. Asigna el dominio a un único proveedor.

## Reglas y datos

- El orden manual comienza por el primer nombre. El aleatorio sortea el inicio y mantiene la secuencia del grupo. Cada ronda rota el inicio entre los supervivientes.
- Sorpresa elige de uno a ⌈(jugadores − 1) / 3⌉ especiales y sortea cuántos son blancos. Con roles manuales se exige al menos un especial y un civil.
- El temporizador avisa sin saltar al siguiente jugador. El dibujo admite un trazo por turno. Las vueltas configuradas se completan antes de cada debate.
- Cada superviviente emite un voto, incluso por sí mismo, o se abstiene. En público se registra cada voto verbal. Si hay empate, todos vuelven a votar entre los empatados. Un segundo empate o abstención unánime termina la ronda sin eliminar.
- Un blanco eliminado puede ganar solo al acertar, ignorando mayúsculas y tildes. Si falla, se comprueba primero si quedan especiales. Si no quedan, ganan todos los civiles. Sin civiles, al límite de rondas o alcanzada la paridad cuando está activa, ganan los especiales vivos. La clásica dura una ronda.
- Zustand conserva opciones, grupos y palabras recientes en el navegador. Dexie guarda resultados por identificador de jugador. Una recarga abandona la partida. Las cartas se retiran al perder el foco y no se guardan las asignaciones en curso. El navegador no controla cuándo toma capturas el sistema operativo.
- Cada archivo de src/data define una categoría con filas [palabra, alternativa, vínculo, nivel]. Los niveles van de 1 a 3. El editor valida formato y diferencias. La relación semántica de los paquetes personales depende de su autor.
- El motor y el recuento en engine.ts y votes.ts son independientes de React. Play.tsx coordina las fases locales. Para salas online, la asignación y recuento deberían ejecutarse en una autoridad de sala que entregue a cada cliente solo su información.
