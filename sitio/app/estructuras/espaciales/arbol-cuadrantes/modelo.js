import { Modelo } from '../../../nucleo/modelo.js';
import { LADO, NOMBRES, centroDe, cuadranteDe, cuartos, dentroDe, escribirPunto, leerPunto, puntoDentro, separados } from './plano.js';

export const MAXIMO = 14;
/** Un cuadro de este nivel mide 2 de lado y ya no se parte. */
export const NIVEL_TOPE = 5;
const LETRAS = 'ABCDEFGHIJKLMN';

/** En qué línea de las que cruzan el centro cae el punto, dicho con palabras, o null. */
function lineaDe(p, centro) {
	if (p.x === centro.x && p.y === centro.y) {
		return 'el cruce de las dos líneas';
	}
	return p.x === centro.x ? 'la línea vertical' : p.y === centro.y ? 'la línea horizontal' : null;
}

const porNombre = (p, q) => (p.v < q.v ? -1 : 1);

/**
 * Árbol de cuadrantes de puntos (PR). El plano es un cuadro; cuando tiene más
 * puntos de los que caben, se parte en cuatro iguales. Solo guardan puntos las
 * hojas; los demás nodos tienen siempre cuatro hijos.
 */
export class CuadrantesPuntos extends Modelo {
	crear({ capacidad = 1 } = {}) {
		this.capacidad = capacidad;
		this.raiz = this.hoja({ x: 0, y: 0, lado: LADO }, 0);
		this.soltar();
	}

	hoja({ x, y, lado }, nivel) {
		return { id: this.id('c'), x, y, lado, nivel, puntos: [], hijos: null };
	}

	/** Olvida lo que solo hace falta mientras dura una operación. */
	soltar() {
		this.nuevo = null;
		this.rect = null;
		this.apagados = [];
		this.hallados = [];
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		this.soltar();
		if (this.puntos().length >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		const letra = this.letraLibre();
		const nuevo = { id: letra, v: letra, ...leerPunto(valor) };
		this.nuevo = nuevo;
		this.paso(this.raiz.hijos ? 'insertar.empieza' : 'insertar.entero', { nuevo, sitio: escribirPunto(nuevo) }, { nuevo: [nuevo], activo: [this.raiz] });
		const h = this.bajar(nuevo);
		const repetido = h.puntos.find(p => p.x === nuevo.x && p.y === nuevo.y);
		if (repetido) {
			this.soltar();
			this.paso('insertar.repetido', { punto: repetido }, { encontrado: [repetido] });
			return;
		}
		this.meter(nuevo, h);
		this.soltar();
	}

	/** Baja de cuadrante en cuadrante hasta un cuadro sin partir. */
	bajar(nuevo) {
		let n = this.raiz;
		while (n.hijos) {
			const centro = centroDe(n);
			const i = cuadranteDe(n, nuevo);
			const linea = lineaDe(nuevo, centro);
			const donde = `a la ${nuevo.x < centro.x ? 'izquierda' : 'derecha'} y ${nuevo.y < centro.y ? 'abajo' : 'arriba'}`;
			const hijo = n.hijos[i];
			this.contar('comparaciones', 2);
			this.paso(linea ? 'bajar.linea' : 'bajar', { nuevo, sitio: escribirPunto(nuevo), centro: escribirPunto(centro), donde, linea, cuadro: this.nombrar(hijo, i) },
				{ nuevo: [nuevo], activo: [hijo] }, { respuesta: i });
			n = hijo;
		}
		return n;
	}

	/** El punto entra en su cuadro. Si no cabe, el cuadro se parte las veces que haga falta. */
	meter(nuevo, h) {
		const otros = [...h.puntos];
		h.puntos.push(nuevo);
		this.nuevo = null;
		if (h.puntos.length <= this.capacidad) {
			this.paso(otros.length ? 'entra.caben' : 'entra.vacio', { nuevo, otros, capacidad: this.capacidad }, { nuevo: [nuevo], activo: [h] }, { respuesta: 0 });
			return;
		}
		this.paso('noCabe', { nuevo, otros, capacidad: this.capacidad }, { nuevo: [nuevo], comparando: [h] }, h.nivel < NIVEL_TOPE ? { respuesta: 1 } : {});
		while (h && h.nivel < NIVEL_TOPE) {
			h = this.partir(h);
		}
		if (h) {
			this.paso('tope', { lista: [...h.puntos], lado: h.lado }, { activo: [h] });
		}
	}

	/** Parte un cuadro en cuatro. Devuelve el hijo en el que siguen sin caber, si lo hay. */
	partir(h) {
		const { puntos } = h;
		h.hijos = cuartos(h).map(c => this.hoja(c, h.nivel + 1));
		h.puntos = [];
		puntos.forEach(p => h.hijos[cuadranteDe(h, p)].puntos.push(p));
		this.contar('divisiones');
		// Sobraba solo uno, así que únicamente siguen sin caber si han ido todos juntos.
		const i = h.hijos.findIndex(c => c.puntos.length > this.capacidad);
		if (i >= 0) {
			this.paso('partir.juntos', { lista: puntos, cuadro: this.nombrar(h.hijos[i], i) }, { activo: [h], comparando: [h.hijos[i]] });
			return h.hijos[i];
		}
		const reparto = puntos.map(p => ({ texto: `${p.v} al ${NOMBRES[cuadranteDe(h, p)]}` }));
		this.paso('partir', { reparto }, { activo: [h] });
		return null;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ punto }) {
		this.soltar();
		const camino = this.caminoA(punto);
		if (!camino) {
			this.paso('noEsta', { punto });
			return;
		}
		const h = camino.pop();
		const p = h.puntos.find(q => q.id === punto);
		this.paso('eliminar.elegido', { punto: p }, { borrar: [p], activo: [h] });
		h.puntos = h.puntos.filter(q => q !== p);
		const quien = { texto: p.v };
		if (camino.length === 0) {
			this.paso('eliminar.entero', { punto: quien }, { activo: [h] });
			return;
		}
		this.paso('eliminar.sale', { punto: quien }, { activo: [h] });
		this.fundir(camino);
	}

	/** Sube deshaciendo divisiones mientras los cuatro hermanos quepan en uno. */
	fundir(camino) {
		for (let veces = 0; camino.length > 0; veces++) {
			const n = camino.pop();
			const lista = this.puntos(n).sort(porNombre);
			const datos = { lista, lado: n.lado, capacidad: this.capacidad };
			if (lista.length > this.capacidad) {
				this.paso('fundir.no', datos, { comparando: n.hijos }, { respuesta: 1 });
				return;
			}
			n.hijos = null;
			n.puntos = lista;
			this.contar('fusiones');
			this.paso(veces ? 'fundir.otra' : 'fundir', datos, { activo: [n] }, { respuesta: 0 });
		}
	}

	// ---- Rectángulo -----------------------------------------------------------

	rectangulo({ x1, x2, y1, y2 }) {
		this.soltar();
		const todos = this.puntos();
		if (todos.length === 0) {
			this.paso('vacio');
			return;
		}
		const r = this.rect = { x1: Math.min(x1, x2), x2: Math.max(x1, x2), y1: Math.min(y1, y2), y2: Math.max(y1, y2) };
		this.paso('rango.empieza', { ...r });
		this.revisar(this.raiz, { texto: 'del plano entero', id: this.raiz.id });
		const lista = [...this.hallados].sort(porNombre);
		this.paso(lista.length ? 'rango.fin' : 'rango.nadie', { lista, mirados: this.cuenta.mirados || 0, total: todos.length }, this.marcas({ solucion: lista }));
		this.soltar();
	}

	/** Un cuadro cae fuera, dentro o a medias. Los que están vacíos ni se nombran. */
	revisar(n, cuadro) {
		const suyos = this.puntos(n).sort(porNombre);
		if (separados(n, this.rect)) {
			this.apagados.push(n);
			this.paso('rango.fuera', { cuadro, lista: suyos }, this.marcas({ activo: [n], solucion: this.hallados }), { respuesta: 0 });
			// Sus partes se apagan después, para que en este paso se vea entero su borde.
			this.apagados.push(...this.nodos(n).slice(1));
			return;
		}
		if (dentroDe(n, this.rect)) {
			this.hallados.push(...suyos);
			this.paso('rango.entero', { cuadro, lista: suyos }, this.marcas({ activo: [n], solucion: this.hallados }), { respuesta: 1 });
			return;
		}
		if (n.hijos) {
			if (n !== this.raiz) {
				this.paso('rango.medio', { cuadro }, this.marcas({ activo: [n], solucion: this.hallados }), { respuesta: 2 });
			}
			n.hijos.forEach((h, i) => {
				if (this.puntos(h).length > 0) {
					this.revisar(h, this.nombrarConMedida(h, i));
				}
			});
			return;
		}
		const lista = n.puntos.filter(p => puntoDentro(p, this.rect));
		this.contar('mirados', n.puntos.length);
		this.hallados.push(...lista);
		this.paso(lista.length ? 'rango.hojaSi' : 'rango.hojaNo', { cuadro, suyos, lista }, this.marcas({ activo: [n], solucion: this.hallados }), { respuesta: 2 });
	}

	vaciar() {
		this.crear({ capacidad: this.capacidad });
		this.paso('vaciar');
	}

	// ---- Consultas ------------------------------------------------------------

	/** Cómo se dice un cuadro en una frase: por su cuadrante, y enlazado con el dibujo. */
	nombrar(n, i) {
		return { texto: NOMBRES[i], id: n.id };
	}

	/** Con su tamaño, para no confundir el noroeste del plano con el de un cuadro más pequeño. */
	nombrarConMedida(n, i) {
		return { texto: n.nivel === 1 ? NOMBRES[i] : `${NOMBRES[i]} de ${n.lado} por ${n.lado}`, id: n.id };
	}

	letraLibre() {
		const usadas = new Set(this.puntos().map(p => p.id));
		return [...LETRAS].find(l => !usadas.has(l));
	}

	nodos(n = this.raiz) {
		return [n, ...(n.hijos || []).flatMap(h => this.nodos(h))];
	}

	hojas(n = this.raiz) {
		return this.nodos(n).filter(k => !k.hijos);
	}

	puntos(n = this.raiz) {
		return this.hojas(n).flatMap(h => h.puntos);
	}

	/** De la raíz a la hoja que tiene ese punto, o null. */
	caminoA(punto, n = this.raiz) {
		if (!n.hijos) {
			return n.puntos.some(p => p.id === punto) ? [n] : null;
		}
		const resto = n.hijos.map(h => this.caminoA(punto, h)).find(Boolean);
		return resto ? [n, ...resto] : null;
	}

	/** Las marcas de un paso, sin olvidar los cuadros ya descartados. */
	marcas(propias) {
		const suyos = this.apagados.filter(n => n.hijos || n.puntos.length > 0).flatMap(n => [n, ...this.puntos(n).flatMap(p => [p, `${p.id}.nombre`])]);
		return { descartado: suyos, ...propias };
	}

	describir() {
		const decir = n => (n.hijos
			? `partido en cuatro (${n.hijos.map((h, i) => `${NOMBRES[i]}: ${decir(h)}`).join('; ')})`
			: n.puntos.map(p => `${p.v} (${escribirPunto(p)})`).join(', ') || 'vacío');
		return `Plano ${decir(this.raiz)}.`;
	}
}
