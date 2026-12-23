# Estructuras de datos, paso a paso

**[▶ Abrir el laboratorio](https://duranishhh.github.io/estructuras-de-datos-paso-a-paso/)**

![Dijkstra a mitad de camino: el grafo, la cola, la tabla de distancias y la frase que explica el paso](docs/captura.png)

Un laboratorio visual, en español, para aprender estructuras de datos viéndolas cambiar. Eliges una, haces operaciones y avanzas a tu ritmo: cada paso dice **qué ha cambiado y por qué**. Sin una línea de código.

De los arreglos y las listas a los árboles B, los grafos o los filtros de Bloom: 166 estructuras en 17 familias, muchas con varias versiones (estática y dinámica, simple y doble, lineal y circular).

## Qué se puede hacer

- **Avanzar y retroceder** paso a paso, o saltar a cualquier punto.
- **Predecir:** antes de cada decisión se detiene y pregunta qué va a pasar.
- **Ver las reglas en vivo:** cuándo se rompen por un momento y cuándo vuelven a cumplirse.
- **Contar el trabajo:** comparaciones, movimientos, giros, enlaces cambiados.
- **Resolver retos:** «provoca un giro doble con tres inserciones».
- **Poner dos a la vez** con las mismas operaciones y mirar la diferencia.
- **Compartir un punto exacto** con un enlace.

Funciona en el móvil, con teclado, con tema claro y oscuro, y no necesita cuenta: lo que ya has visto se guarda en tu navegador.

## Abrirlo en tu ordenador

Hace falta [Node.js](https://nodejs.org/), sin instalar nada más:

```bash
node herramientas/servir.mjs
```

Y entra en `http://localhost:8080/`. Con doble clic no funciona, porque los navegadores no cargan módulos de JavaScript desde un fichero suelto.

## Cómo está hecho

HTML, CSS y JavaScript sin dependencias ni compilación. Cada capa solo conoce a las de su izquierda:

```
modelo  →  sesión  →  figura  →  motor  →  página
(qué pasa)  (cuándo)   (qué se ve)  (cómo se mueve)
```

| Carpeta | Qué hay |
|---|---|
| [`sitio/app/estructuras/`](sitio/app/estructuras/) | Una carpeta por estructura: `modelo`, `dibujo`, `textos`, `guia` e `index` |
| [`sitio/app/nucleo/`](sitio/app/nucleo/) | La base de los modelos, la línea de tiempo y el contrato que cumplen todas |
| [`sitio/app/vista/`](sitio/app/vista/) | El lápiz: casillas, nodos, listas, árboles, grafos y cómo se colocan |
| [`sitio/app/motor/`](sitio/app/motor/) | Compara dos figuras y anima la diferencia, en SVG |
| [`sitio/app/ui/`](sitio/app/ui/) y [`paginas/`](sitio/app/paginas/) | El laboratorio, la portada, el comparador y la guía visual |
| [`tests/`](tests/) | La batería que pasa toda estructura y las pruebas propias de cada una |
| [`herramientas/`](herramientas/) | Servidor local, capturas, pruebas en el navegador y publicación |

La idea central es que **cada paso guarda un dibujo completo**. Avanzar, retroceder o cambiar de vista es ir a otra figura, y el motor deduce qué piezas se mueven, cuáles entran y cuáles salen. Quien escribe una estructura nunca anima nada: solo describe cómo está todo en ese momento.

## Añadir una estructura

Está explicado, con ejemplos, en [`docs/nueva-estructura.md`](docs/nueva-estructura.md).

## Pruebas

```bash
node --test                      # lógica, dibujo y textos de todas las estructuras
node herramientas/humo.mjs       # cada ejemplo, en el navegador
node herramientas/interfaz.mjs   # la página, usada como lo haría un alumno
```

La batería ejecuta miles de operaciones al azar y comprueba que se cumplen las reglas de cada estructura, que el dibujo no se pisa, que ningún texto se queda sin mostrar y que cada ejemplo enseña lo que promete. GitHub la pasa entera antes de publicar.

## Licencia

[MIT](LICENSE). El proyecto nació como una visualización del árbol rojo-negro sobre el motor de [David Galles (Universidad de San Francisco)](https://www.cs.usfca.edu/~galles/visualization/). El motor actual es nuevo, pero le debe la idea de animar cada paso como un bloque de cambios. La tipografía es Atkinson Hyperlegible, con licencia SIL OFL. Los detalles están en [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).
