import { Modelo } from '../../../nucleo/modelo.js';

export const PLANO = { ancho: 20, alto: 14 };
export const TOPE = 15;

const INICIALES = [[1, 9], [2, 4], [4, 11], [5, 6], [7, 2], [8, 8], [10, 5], [11, 12], [12, 1], [13, 7], [15, 10], [16, 3], [18, 6], [19, 13]];
// Sin la I ni la O, que se confunden con un uno y un cero.
const LETRAS = 'ABCDEFGHJKLMNPQ';

const enLista = nodos => nodos.map(n => n.v).join(', ').replace(/, ([^,]+)$/, ' y $1');

/** Orden de los puntos por x y por y. El empate lo resuelve la otra coordenada. */
const porX = (p, q) => p.x - q.x || p.y - q.y;
const porY = (p, q) => p.y - q.y || p.x - q.x;

/**
 * Árbol de búsqueda con prioridad. Cada nodo es un punto: el más bajo de los de su
 * grupo. Los demás se reparten en dos mitades por su x, y «sep» es la x mayor de la
 * mitad izquierda. Si solo queda uno, cuelga a la izquierda y no hay nada que separar.
 */
export class BusquedaPrioridad extends Modelo {
	crear() {
		this.montar(INICIALES);
		this.nodos().forEach(n => { n.puesto = n.repartido = true; });
		this.recoger();
	}

	/** Quita del dibujo lo que solo hace falta durante una consulta. */
	recoger() {
		this.pedido = null;
		// Ramas descartadas: el punto del que cuelgan y desde qué altura se tapan en el plano.
		this.podas = [];
		// Por dónde se ha pasado y qué ha salido, para señalarlo.
		this.vistos = { visitado: [], descartado: [], encontrado: [], frontera: [] };
	}

	// ---- Construir ------------------------------------------------------------------------

	montar(pares) {
		const distintos = [...new Map(pares.map(p => [p.join(), p])).values()];
		const puntos = distintos.map(([x, y]) => ({ x, y })).sort(porX);
		puntos.forEach((p, i) => { p.id = p.v = LETRAS[i]; });
		this.raiz = this.repartir(puntos, 0);
	}

	/** El árbol de un grupo de puntos, que llega ordenado por x. */
	repartir(grupo, nivel) {
		if (grupo.length === 0) {
			return null;
		}
		const menor = [...grupo].sort(porY)[0];
		const resto = grupo.filter(p => p !== menor);
		const mitad = Math.ceil(resto.length / 2);
		return {
			...menor, nivel,
			sep: resto.length > 1 ? resto[mitad - 1].x : null,
			izq: this.repartir(resto.slice(0, mitad), nivel + 1),
			der: this.repartir(resto.slice(mitad), nivel + 1),
			// Para contar la construcción poco a poco: si su punto ya ha subido y si el resto ya está partido.
			puesto: false, repartido: false
		};
	}

	construir({ puntos }) {
		this.recoger();
		this.montar(puntos.split(/[\s;]+/).filter(Boolean).map(p => p.split(',').map(Number)));
		const { raiz } = this;
		if (!raiz.izq) {
			this.colocar(raiz);
			this.paso('construir.unico', { punto: raiz }, { nuevo: [raiz] });
			return;
		}
		this.paso('construir.junta', { primero: this.puntos()[0], ultimo: this.puntos().at(-1) });
		this.subirPrimero();
		if (raiz.der) {
			this.contarGrupo(raiz.izq);
			this.contarGrupo(raiz.der);
			this.contarNiveles();
		}
		this.paso('construir.fin', { puntos: this.puntos().length, niveles: Math.max(...this.nodos().map(n => n.nivel)) + 1 });
	}

	/** El primer reparto se cuenta en dos pasos: quién sube y cómo se parten los demás. */
	subirPrimero() {
		const { raiz } = this;
		raiz.puesto = true;
		this.contar('comparaciones', this.puntos().length - 1);
		this.paso('construir.sube', { punto: raiz, y: raiz.y, otros: this.puntos().length - 1 }, { nuevo: [raiz] }, this.preguntaQuienSube());
		raiz.repartido = true;
		if (raiz.der) {
			this.paso('construir.parte', { ...this.bordes(raiz), x: raiz.sep }, { activo: [`${raiz.id}.sep`] });
		}
		else {
			this.colocar(raiz.izq);
			this.paso('construir.queda', { punto: raiz.izq }, { nuevo: [raiz.izq] });
		}
	}

	/** Las opciones son el más bajo, el del medio y el más alto, si son tres distintos. Van por orden de x. */
	preguntaQuienSube() {
		const puntos = this.puntos();
		const [primero, segundo] = [...puntos].sort(porY);
		const opciones = [puntos[Math.floor(puntos.length / 2)], primero, [...puntos].sort(porY).at(-1)].sort(porX);
		if (new Set(opciones).size < 3 || primero.y === segundo.y) {
			return {};
		}
		return { respuesta: { correcta: opciones.indexOf(primero), opciones: opciones.map(p => p.v) } };
	}

	contarGrupo(n) {
		const datos = { punto: n, x: n.sep, ...(n.der ? this.bordes(n) : { otro: n.izq }) };
		this.colocar(n);
		const clave = n.der ? 'grupo' : n.izq ? 'pareja' : 'solo';
		this.paso(`construir.${clave}`, datos, { nuevo: [n] });
	}

	/** El último punto de la mitad izquierda y el primero de la derecha. */
	bordes(n) {
		return { ultimo: this.puntos(n.izq).at(-1), primero: this.puntos(n.der)[0] };
	}

	contarNiveles() {
		for (let nivel = 2; ; nivel++) {
			const enNivel = this.nodos().filter(n => n.nivel === nivel);
			if (enNivel.length === 0) {
				return;
			}
			enNivel.forEach(n => this.colocar(n));
			const caso = enNivel.some(n => n.der) ? 'nivel' : enNivel.some(n => n.izq) ? 'parejas' : 'hojas';
			this.paso(`construir.${caso}`, { grupos: enNivel.length }, { nuevo: enNivel });
		}
	}

	colocar(n) {
		n.puesto = n.repartido = true;
		this.contar('comparaciones', this.nodos(n).length - 1);
	}

	// ---- Consultar ------------------------------------------------------------------------

	consultar({ izquierda, derecha, techo }) {
		this.recoger();
		this.pedido = { x1: Math.min(izquierda, derecha), x2: Math.max(izquierda, derecha), y: techo };
		this.mirados = 0;
		this.paso('consultar.pide', { x1: this.pedido.x1, x2: this.pedido.x2, techo });
		this.visitar(this.raiz, 0, PLANO.ancho);
		const { encontrado } = this.vistos;
		const datos = { salen: enLista(encontrado), cuantos: encontrado.length, mirados: this.mirados, puntos: this.puntos().length };
		this.paso(encontrado.length > 0 ? 'fin.salen' : 'fin.nada', datos, this.marcas());
		this.mirados = null;
		this.recoger();
	}

	/** Mira un punto y, si hace falta, lo que cuelga de él. Toda su rama tiene la x entre «desde» y «hasta». */
	visitar(n, desde, hasta) {
		const { x1, x2, y } = this.pedido;
		const entera = x1 <= desde && hasta <= x2;
		this.contar('visitas');
		this.mirados++;
		if (n.y > y) {
			this.descartarPorAlto(n);
			return;
		}
		this.mirarPunto(n, entera && n.izq !== null);
		if (!n.der) {
			if (n.izq) {
				this.visitar(n.izq, desde, hasta);
			}
			return;
		}
		// En una rama que cae entera entre los lados no hay nada que decidir con la x.
		const [porIzq, porDer] = entera ? [true, true] : this.elegirLados(n);
		if (porDer && porIzq) {
			this.vistos.frontera.push(n.der);
		}
		if (porIzq) {
			this.visitar(n.izq, desde, n.sep);
		}
		if (porDer) {
			this.vistos.frontera = this.vistos.frontera.filter(p => p !== n.der);
			this.visitar(n.der, n.sep, hasta);
		}
	}

	descartarPorAlto(n) {
		this.vistos.descartado.push(...this.nodos(n));
		this.podas.push({ id: n.id, y: n.y });
		const datos = { punto: n, y: n.y, techo: this.pedido.y, ...this.datosPregunta(n) };
		this.paso(n.izq ? 'mira.alto' : 'mira.altoHoja', datos, this.marcas(n), n.izq ? { respuesta: 2 } : {});
	}

	/** La altura vale. Falta la x, salvo que ya se sepa que toda la rama cae dentro. */
	mirarPunto(n, entera) {
		const { x1, x2 } = this.pedido;
		const sale = x1 <= n.x && n.x <= x2;
		this.vistos[sale ? 'encontrado' : 'visitado'].push(n);
		const caso = entera ? 'enteraSale' : sale ? 'sale' : n.izq ? 'fuera' : 'fueraHoja';
		this.paso(`mira.${caso}`, { punto: n, ...this.datosPregunta(n) }, this.marcas(n), n.izq ? { respuesta: sale ? 0 : 1 } : {});
	}

	datosPregunta(n) {
		const { x1, x2, y } = this.pedido;
		return { x: n.x, y: n.y, x1, x2, techo: y };
	}

	/** La x en la que reparte el nodo dice por qué lados puede haber puntos de los que se piden. */
	elegirLados(n) {
		const { x1, x2 } = this.pedido;
		const [porIzq, porDer] = [x1 <= n.sep, x2 >= n.sep];
		const sobra = porIzq && porDer ? null : porIzq ? n.der : n.izq;
		const datos = { punto: n, sep: n.sep, x1, x2 };
		if (sobra) {
			this.vistos.descartado.push(...this.nodos(sobra));
			this.podas.push({ id: sobra.id, y: n.y });
			datos.sobra = this.nombre(sobra);
		}
		const lado = !sobra ? 'ambos' : porIzq ? 'izq' : 'der';
		// Si un lado coincide con la x que separa, preguntar sería una trampa.
		const extra = x1 === n.sep || x2 === n.sep ? {} : { respuesta: ['izq', 'der', 'ambos'].indexOf(lado) };
		this.paso(`baja.${lado}`, datos, { ...this.marcas(n), comparando: [`${n.id}.sep`] }, extra);
		return [porIzq, porDer];
	}

	marcas(actual = null) {
		return { ...this.vistos, activo: [actual] };
	}

	// ---- Lo que hay -----------------------------------------------------------------------

	/** Los nodos de una rama, de arriba abajo. */
	nodos(n = this.raiz) {
		return n ? [n, ...this.nodos(n.izq), ...this.nodos(n.der)] : [];
	}

	/** Los puntos de una rama, de izquierda a derecha en el plano. */
	puntos(n = this.raiz) {
		return this.nodos(n).sort(porX);
	}

	nombre(n) {
		return { texto: enLista(this.puntos(n)), id: n.id };
	}

	describir() {
		return `Árbol de búsqueda con prioridad. ${this.raiz.v} está en la raíz. Puntos: ${this.puntos().map(p => `${p.v} (${p.x}, ${p.y})`).join('; ')}.`;
	}
}
