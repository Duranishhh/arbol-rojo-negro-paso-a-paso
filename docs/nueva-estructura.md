# Cómo se añade una estructura

Cada estructura vive en su carpeta, `sitio/app/estructuras/<familia>/<id>/`, con cinco ficheros:

| Fichero | Qué contiene |
|---|---|
| `modelo.js` | La lógica: una clase que hereda de `Modelo` y cuenta lo que hace con `paso()` |
| `dibujo.js` | Una función que dibuja el estado completo con el lápiz |
| `textos.js` | Lo que se lee en cada paso, por clave |
| `guia.js` | La explicación: idea, partes, costes, usos y errores típicos |
| `index.js` | Lo une todo con `definir()`: variantes, operaciones, reglas, ejemplos y retos |

Los mejores ejemplos para copiar:

- `listas/lista-doble`: nodos con enlaces y punteros con nombre.
- `monticulos/monticulo`: dos vistas a la vez y valores que viajan entre casillas.
- `equilibrados/rojo-negro`: árbol de búsqueda, apoyado en `_comun/arbol.js`.
- `grafos/anchura`: algoritmo sobre un grafo editable, apoyado en `_comun/grafo.js`.

## 1. El modelo

```js
export class Pila extends Modelo {
	crear({ capacidad = 8 }) {          // estado inicial; recibe los parámetros
		this.casillas = Array(capacidad).fill(null);
		this.cima = -1;
	}

	apilar({ valor }) {                 // una operación: recibe sus campos por nombre
		if (this.cima === this.casillas.length - 1) {
			this.paso('apilar.llena', { capacidad: this.casillas.length });
			return;
		}
		this.cima++;
		this.casillas[this.cima] = this.dato(valor);
		this.contar('movimientos');
		this.paso('apilar.entra', { valor: this.casillas[this.cima] }, { nuevo: [this.casillas[this.cima]] });
	}

	describir() {                       // el estado en una frase
		return this.cima < 0 ? 'Pila vacía.' : `Pila, de cima a base: …`;
	}
}
```

Reglas que no se pueden saltar:

- **Todo el estado va en campos de `this`** y se copia con `structuredClone`. Los nodos son objetos sencillos: `{ id: this.id(), v, sig: null }`. Nada de clases, funciones ni `Map` con claves que sean objetos.
- **Cada operación cuenta al menos un paso**, también cuando no hace nada (vacía, llena, no está).
- **Un paso, una idea.** Primero se cambia el estado y después se llama a `paso()`: el dibujo muestra lo que la frase acaba de decir. Cambiar dos enlaces son dos pasos.
- **Los valores que se ven moverse son datos con identidad:** `this.dato(v)` devuelve `{ id, v }`. Si el mismo objeto cambia de casilla, el dibujo lo hace viajar. `this.copia(dato)` crea otro que nace encima del original.
- **El azar sale de `this.azar(n)`** (entero de 0 a n − 1). Nunca `Math.random()` ni la fecha.
- Las variables de la operación que haya que ver (`actual`, `i`, `medio`) se guardan en `this` mientras dura y se ponen a `null` al terminar.
- Los tamaños tienen un tope razonable (unos 12 nodos en una lista, 31 en un árbol, 16 casillas en un arreglo) y al alcanzarlo hay un paso que lo dice.

### `paso(clave, datos, marcas, extra)`

- `clave`: entrada de `textos.js`.
- `datos`: valores para los huecos `{así}`. Admite números, textos, nodos (`{ id, v }`, que se enlazan con el dibujo), listas y `{ texto, id }`. Para nombrar algo que ya no está en el dibujo: `{ texto: n.v }`.
- `marcas`: qué se señala, `{ estado: [cosas] }`. Cada cosa es un nodo, un dato o el id de una pieza (`'a[3]'`, `'n5.sig'`).
- `extra`: `{ respuesta: i }` si justo antes de este paso tiene sentido preguntar qué va a pasar. `i` es el índice de la opción correcta de la `pregunta` del texto. Para opciones que dependen del momento: `{ respuesta: { correcta: i, opciones: ['{a}', '{b}'] } }`.

Estados disponibles (cada uno tiene su anillo y su color; significan siempre lo mismo):

| Estado | Significa |
|---|---|
| `activo` | Aquí estamos; lo que acaba de cambiar |
| `comparando` | Se está comparando |
| `nuevo` | Recién añadido |
| `encontrado` | Encontrado, o en su sitio definitivo |
| `borrar` | A punto de desaparecer |
| `frontera` | En espera, pendiente |
| `visitado` | Ya procesado |
| `descartado` | Ya no puede ser |
| `solucion` | Parte del resultado (camino, árbol de expansión) |
| `error` | Rompe una regla |

Pocas marcas a la vez: una o dos cosas. Si todo está señalado, nada lo está.

### Contadores

`this.contar('comparaciones')`. Nombres comunes: `comparaciones`, `movimientos`, `intercambios`, `enlaces`, `visitas`, `accesos`, `rotaciones`, `colores`, `sondeos`, `copias`, `calculos`, `divisiones`, `fusiones`, `saltos`, `aristas`, `reservas`, `llamadas`, `lecturas`. Otros se declaran en la variante: `contadores: { trasvases: 'Trasvases' }`.

## 2. El dibujo

`dibujar(l, m, ajustes)` describe **todo** el estado cada vez. No anima nada: si una pieza conserva su id y cambia de sitio, se mueve sola. Dos piezas no pueden tener el mismo id en una misma figura.

Disposiciones ya hechas (en `sitio/app/vista/figura.js`, donde están todas las opciones):

| Método | Para qué |
|---|---|
| `l.fila(nombre, datos, { vertical, indices, extremos, w, h, tono, base })` | Arreglos. Las casillas se llaman `nombre[i]`. Con `extremos`, también existen `nombre[-1]` y `nombre[n]` para punteros que se salen |
| `l.lista(nodos, { doble, sueltos, campo, extra, sig, ant })` | Listas enlazadas. Dibuja los enlaces reales |
| `l.arbol(raiz, { hijos, campos, texto, tono, insignia, pie, doble, nulos, flecha, peso })` | Árboles con un dato por nodo, binarios o no |
| `l.bosque(raices, opciones)` | Varios árboles seguidos |
| `l.arbolMulti(raiz, { claves, hijos, capacidad, enlaceHojas })` | Varias claves por nodo (B, 2-3) |
| `l.anillo(nombre, datos, { r1, r2 })` | Arreglo circular visto como anillo |
| `l.matriz(nombre, filas, columnas, celda, { cabFilas, cabColumnas })` | Tablas y matrices. Las casillas se llaman `nombre[f,c]` |
| `l.cubetas(nombre, cubetas, { etiqueta, campo })` | Tabla hash con cadenas |
| `l.grafo(vertices, aristas, { dirigido })` | Grafos con posiciones propias |
| `l.grupo(nombre, titulo, g => …, { donde, separacion, alinear })` | Una zona aparte (una pila auxiliar, la misma estructura vista de otro modo). `donde`: `abajo`, `derecha`, `arriba`, `izquierda`. Se pueden anidar |

Piezas sueltas: `nodo`, `casilla`, `valor`, `ficha`, `arista`, `nulo`, `puntero`, `rotulo`, `tramo`, `ancla`, `region`, `linea`, `circulo`, `barra`, `sector`.

Un grupo con `donde: 'aqui'` se queda en sus coordenadas, y con `mismosIds: true` sus datos pueden viajar hacia fuera. Los enlaces por fuera y los arcos ya cuentan para el encuadre. Una pieza con `desde: 'id'` nace encima de otra de su grupo, y con `desde: '/grupo/id'`, de cualquiera. Más opciones útiles: `valor` admite `exacto: true` (no se ensancha con el texto) y el tono `neutro` (con fondo gris); `casilla` admite `esquina` (un rótulo pequeño dentro); las aristas, los tonos `a`, `b`, `c`, `d` para distinguir clases de enlace; `l.reserva(id, x, y, w, h)` guarda sitio invisible para que el encuadre no salte entre pasos; la insignia de un nodo admite `insigniaEn: 'arriba-der'` (o cualquier esquina) e `insigniaGrande`; un enlace puede ir por fuera con `ruta: 'bajo' | 'sobre' | 'izq' | 'der'`; `l.cubetas` acepta `sig` y `primero` para dibujar los enlaces reales. En un anillo, un puntero sin `lado` se coloca solo por fuera.

Los punteros con nombre se colocan solos: `l.puntero('cabeza', n.id, { fijo: true })` si es de la estructura; sin `fijo` si es una variable de la operación. Con destino `null` no se dibuja.

El color de relleno (`tono`) es parte del dato: `rojo`, `negro`, `doble`, `a`, `b`, `c`, `d`, `tenue`, `vacio`, `borrada` (lápida). Los estados se ponen con las marcas, nunca con el tono.

El lienzo es apaisado, más o menos 2 de ancho por 1 de alto. Lo auxiliar suele quedar mejor a la derecha. **La estructura vacía también se dibuja** (casillas vacías o un `nulo` con su puntero).

## 3. Los textos

```js
'subir.gana': {
	t: 'Comparamos {hijo} con su padre, {padre}: es menor, así que tiene que subir.',
	porque: 'La regla dice que el padre nunca pierde frente a sus hijos. Aquí se rompe.',
	caso: 'Hijo menor',
	pregunta: { t: 'Llega {hijo} y su padre es {padre}. ¿Qué toca?', opciones: ['Se intercambian', 'Se queda donde está'] }
}
```

- `t` dice **qué pasa y por qué toca ahora**, en una o dos frases cortas (unas 20 palabras). Presente, voz activa, sin jerga que no se haya explicado.
- `porque` (opcional) da la razón de fondo. Se despliega a petición.
- `caso` (opcional) nombra el caso cuando la operación tiene varios.
- `pregunta` (opcional) se lee **antes** de ver el paso, precedida de «¿Qué pasará ahora?». Tiene que preguntar por lo que está a punto de ocurrir, con todo lo necesario ya a la vista, y nunca por algo que el dibujo ya enseña. No la hagas si dos opciones coinciden.
- **Nada de código**: ni nombres de variables, ni corchetes, ni `null`, ni `i++`. «Nulo», «la posición 3», «el siguiente de 7».
- Nunca «el nodo resaltado»: se nombra por su valor.
- Vocabulario del sitio: arreglo, casilla, posición, puntero, enlace, nulo, nodo, cabeza y cola (lista), cima y base (pila), frente y final (cola), raíz, hoja, padre, hijo, altura, giro, montículo, cubeta, colisión, vértice, arista. «Clave» en tablas y árboles multicamino; «valor» en el resto.
- Ojo con la concordancia: «Quedan {n} nodos» falla con 1. Se escribe «{n|Queda|Quedan} {n} {n|nodo|nodos}», que elige según haya uno o varios. «Y» y «o» cambian solas a «e» y «u» delante de un dato que lo pida.

## 4. La guía

`idea` (una frase que cualquiera entienda), `analogia`, `partes` `[[nombre, explicación]]`, `costes` `[{ operacion, mejor?, medio, peor, porque? }]`, `memoria`, `usos`, `evitar`, `errores`. Costes admitidos: `1`, `1 amortizado`, `α(n)`, `log log n`, `log n`, `log n amortizado`, `log² n`, `√n`, `n`, `n log n`, `n√n`, `n²`, `n³`, `2ⁿ`, `n!`; para palabras, `largo`; para cubetas, `C`; para grafos, `grado`, `V + A`, `(V + A) log V`, `A log A`, `V²`, `A²`, `V³`, `V·A`; para listados, `k` y `log n + k`. Si los costes cambian entre variantes, van en `costes` de cada variante.

## 5. La definición

```js
export default definir({
	id: 'pila', textos, guia,
	estados: ['activo', 'nuevo', 'borrar'],      // los que usa; forman la leyenda
	comun: { operaciones, reglas },              // lo que comparten las variantes (opcional)
	variantes: {
		estatica: {
			titulo: 'Estática', resumen: 'Sobre un arreglo de tamaño fijo.',
			modelo: PilaEstatica, dibujar,
			parametros: { capacidad: { titulo: 'Capacidad', min: 4, max: 10, inicial: 6 } },
			ajustes: { nulos: { titulo: 'Mostrar hojas nulas', inicial: false } },
			vistas: { arbol: { titulo: 'Árbol', dibujar: a }, arreglo: { titulo: 'Arreglo', dibujar: b } },
			vistaMovil: 'arbol',                 // la que se abre en pantallas estrechas (opcional)
			leyenda: { activo: 'La cima' },      // cambia el rótulo de un estado (opcional)
			operaciones: { apilar: { titulo: 'Apilar', principal: true, campos: [numero()] }, desapilar: { titulo: 'Desapilar' } },
			reglas: [{ texto: 'La cima nunca pasa de la última casilla.', revisar: m => m.cima < m.casillas.length }],
			escenarios: [{ titulo, texto, parametros?, preparar: […], mostrar: […], muestra: ['clave'] }],
			retos: [{ titulo, texto, preparar?, limite, pista, solucion: […], logrado: ({ modelo, claves, pasos }) => … }],
			casosLimite: [[['desapilar', {}]]]
		}
	}
});
```

- **Campos**: `numero()`, `presente(m => valores)` (para buscar o eliminar), `posicion(m => última)`, `texto('nombre', 'Título', { patron, largo, proponer, ayuda })`, `opcion('nombre', 'Título', [[valor, rótulo]])`, `elemento(...)`, `lista('valores', 'Valores')`.
- Si dos campos tienen que casar entre sí (dos recorridos del mismo árbol), la operación lleva `proponer: (m, azar) => ({ campo1, campo2 })`.
- Los identificadores de los elementos que se eligen (`elemento`) tienen que ser texto, para que sobrevivan al enlace compartido.
- **Reglas**: lo que siempre es cierto al terminar una operación. `revisar(m)` devuelve `true` o la lista de culpables. Se comprueban en cada paso y el alumno ve cuándo se rompen por un momento. Elige las que definen la estructura; dos o tres bastan. Tienen que poder evaluarse también a mitad de una operación, sin fallar. Si una variante existe para enseñar un error, su regla puede llevar `orientativa: true` y acabar rota.
- **Escenarios**: de 3 a 6. El primero es lo que se ve al entrar: el caso más representativo, no el trivial. Los demás enseñan los casos especiales. `muestra` son las claves que promete enseñar, y se comprueba.
- **Retos**: 1 o 2, con un objetivo que se pueda verificar y una solución que funcione.
- **casosLimite**: secuencias solo para las pruebas (vacía, un elemento, llena, repetidos). Cada una es una lista de acciones o `{ parametros, acciones }`.
- El nombre de una operación no puede coincidir con un método de `Modelo` (`paso`, `contar`, `azar`, `copia`, `dato`…).
- Un campo aparece directamente en la barra si se llama `valor` o si lo comparten varias operaciones; si no, la operación abre un pequeño formulario.

Cada variante puede tener también sus propios `estados`, `costes`, `memoria` y `contadores`.

Si hay dos zonas en paralelo, en el móvil quedan pequeñas: ofrece una vista con una sola y ponla en `vistaMovil`, o mira `l.estrecho` (cierto por debajo de 720 px) para colocarlas de otra manera. `l.lista` ya se parte sola en renglones.

Para grafos con pesos, `_comun/grafo.js` admite `static conPeso = true` en la clase (con `textosPeso` en los textos), `static ejemplos = {…}` para grafos propios, y `operacionesEditar({ conPeso: true, minimo: -9 })` para pesos negativos.

## 6. Pruebas

La batería de `tests/kit/bateria.js` se pasa sola a toda estructura del catálogo: operaciones al azar, reglas, textos sin huecos, sin código y todos mostrados, dibujos sin piezas encimadas, ejemplos que enseñan lo que prometen, retos con solución y repetición exacta.

Además, cada estructura lleva `tests/estructuras/<id>.test.js`, que comprueba que **el resultado es correcto** comparándolo con una referencia sencilla:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import pila from '../../sitio/app/estructuras/pilas/pila/index.js';
import { alAzar } from '../kit/bateria.js';

test('la pila se comporta como una pila', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		const esperado = [];
		alAzar(pila, 'dinamica', { semilla, revisar(sesion, contexto, nombre, args) {
			if (nombre === 'apilar') { esperado.push(args.valor); }
			if (nombre === 'desapilar') { esperado.pop(); }
			assert.deepEqual(sesion.modelo.valores(), esperado, contexto);
		} });
	}
});
```

Para comprobar una sola: `node --test tests/estructuras/pila.test.js` y `node herramientas/probar.mjs pila`.

## 7. Mirarla

```bash
node herramientas/capturar.mjs pila --ejemplo 0 --mosaico     # todos los pasos en una imagen
node herramientas/capturar.mjs pila --variante dinamica --ejemplo 1 --pasos 3 --movil
node herramientas/capturar.mjs pila --acciones apilar~4_apilar~9_desapilar --param capacidad=4 --mosaico
```

`--acciones` separa las operaciones con `_` y los valores con `~`. También hay `--vista`, `--ajuste nulos=true`, `--tema oscuro` y `--panel guia`.

Hay que mirar el mosaico de **cada** escenario: que el dibujo muestre lo que dice la frase, que nada se pise y que se entienda sin conocer la estructura.
