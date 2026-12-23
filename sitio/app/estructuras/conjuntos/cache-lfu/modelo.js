import { Modelo } from '../../../nucleo/modelo.js';

/**
 * Caché LFU con listas por frecuencia.
 *
 * Las claves con los mismos usos forman un grupo, y los grupos están enlazados de
 * menos a más usos. Dentro de cada grupo, la primera es la que lleva más tiempo sin
 * usarse. Así, la que debe salir es siempre la primera ficha del primer grupo.
 *
 * Tanto los grupos como las fichas de un grupo son listas dobles: { primera, ultima }.
 */
export class CacheLFU extends Modelo {
	crear({ capacidad = 4 } = {}) {
		// En la realidad es una tabla hash. Aquí, un hueco por cada clave que cabe.
		this.indice = Array(capacidad).fill(null);
		this.grupos = { primera: null, ultima: null };
		this.tamano = 0;
		this.aciertos = 0;
		this.fallos = 0;
		// Solo sirve para saber a quién habría echado una caché LRU.
		this.reloj = 0;
		// La clave que se pide o se guarda, el valor que trae (si se guarda) y su ficha, si está.
		this.consulta = null;
		// La ficha que ha salido de un grupo y aún no ha entrado en otro.
		this.suelta = null;
	}

	// ---- Operaciones ----------------------------------------------------------

	obtener({ clave }) {
		const ficha = this.consultar(clave);
		if (!ficha) {
			this.fallos++;
			this.paso('obtener.no', { clave: this.consulta.dato }, { descartado: [this.consulta.dato] });
		}
		else {
			this.aciertos++;
			this.usar(ficha);
			this.paso('obtener.si', { ficha, valor: ficha.valor, usos: ficha.usos }, { encontrado: [ficha] });
			this.subir(ficha);
		}
		this.consulta = null;
	}

	poner({ clave, valor }) {
		const ficha = this.consultar(clave, valor);
		if (ficha) {
			this.actualizar(ficha, valor);
		}
		else if (this.indice.length === 0) {
			this.paso('poner.sinSitio', { clave: this.consulta.dato }, { descartado: [this.consulta.dato] });
		}
		else {
			this.anadir(valor);
		}
		this.consulta = null;
	}

	minima() {
		const grupo = this.grupos.primera;
		if (!grupo) {
			this.paso('minima.vacia');
			return;
		}
		const ficha = grupo.primera;
		const n = this.fichasDe(grupo).length;
		this.paso(n > 1 ? 'minima.empate' : 'minima.unica', { ficha, n, usos: grupo.usos }, { activo: [ficha] }, this.preguntarQuienSale());
	}

	vaciar() {
		this.crear({ capacidad: this.indice.length });
		this.paso('vaciar');
	}

	// ---- Usar una clave -------------------------------------------------------

	consultar(clave, valor = null) {
		const letra = clave.toUpperCase();
		const ficha = this.fichas().find(f => f.v === letra) || null;
		this.consulta = { dato: this.dato(letra), valor, ficha };
		return ficha;
	}

	usar(ficha) {
		ficha.usos++;
		ficha.ultimoUso = ++this.reloj;
	}

	actualizar(ficha, valor) {
		const viejo = ficha.valor;
		ficha.valor = valor;
		this.usar(ficha);
		this.paso(viejo === valor ? 'poner.igual' : 'poner.cambia', { ficha, viejo, valor, usos: ficha.usos }, { encontrado: [ficha] });
		this.subir(ficha);
	}

	/** Lleva la ficha a su nuevo grupo, que está justo detrás del que deja. */
	subir(ficha) {
		this.consulta = null;
		const viejo = ficha.grupo;
		let nuevo = viejo.sig;
		const existe = nuevo?.usos === ficha.usos;
		if (!existe) {
			nuevo = this.crearGrupo(viejo, ficha.usos, ficha);
		}
		this.sacar(ficha, nuevo, existe);
		this.meter(ficha, nuevo, 'subir.entra');
		if (!viejo.primera) {
			this.quitarGrupo(viejo);
		}
	}

	crearGrupo(anterior, usos, ficha) {
		const siguiente = anterior.sig;
		const grupo = this.grupoTras(anterior, usos);
		const datos = { ficha, usos, viejos: anterior.usos, siguiente: siguiente?.usos };
		this.paso(siguiente ? 'subir.crearEnMedio' : 'subir.crearAlFinal', datos, { nuevo: [grupo] }, { respuesta: 0 });
		return grupo;
	}

	/** La ficha deja su grupo. Los vecinos que tuviera se enlazan entre sí. */
	sacar(ficha, destino, preguntar) {
		const { grupo, ant, sig } = ficha;
		this.quitarDe(grupo, ficha);
		ficha.grupo = null;
		this.suelta = { ficha, destino };
		const caso = ant && sig ? 'enMedio' : ant ? 'ultima' : sig ? 'primera' : 'sola';
		const datos = { ficha, usos: grupo.usos, nuevos: ficha.usos, a: ant, b: sig };
		this.paso(`subir.sale.${caso}`, datos, { activo: [ficha] }, preguntar ? { respuesta: 1 } : {});
	}

	/** Entra por el final: acaba de usarse, así que es la más reciente del grupo. */
	meter(ficha, grupo, texto) {
		const anterior = grupo.ultima;
		this.ponerTras(grupo, anterior, ficha);
		ficha.grupo = grupo;
		this.suelta = null;
		const estado = texto === 'alta' ? 'nuevo' : 'activo';
		this.paso(`${texto}.${anterior ? 'detras' : 'sola'}`, { ficha, usos: grupo.usos, a: anterior }, { [estado]: [ficha] });
	}

	quitarGrupo(grupo) {
		const eraPrimero = this.grupos.primera === grupo;
		const { ant, sig } = grupo;
		this.quitarDe(this.grupos, grupo);
		const caso = !eraPrimero ? 'enMedio' : sig ? 'primero' : 'unico';
		this.paso(`grupo.fuera.${caso}`, { usos: grupo.usos, menos: sig?.usos, antes: ant?.usos }, { activo: eraPrimero && sig ? [sig] : [] });
	}

	// ---- Añadir y expulsar ----------------------------------------------------

	anadir(valor) {
		const { dato } = this.consulta;
		const caben = this.indice.length;
		if (this.tamano < caben) {
			this.paso('poner.hay', { clave: dato, tamano: this.tamano, caben }, { nuevo: [dato] });
		}
		else {
			this.paso('poner.llena', { clave: dato, caben }, { nuevo: [dato] });
			this.expulsar();
		}
		const grupo = this.grupoDeUno();
		const ficha = { id: this.id('f'), v: dato.v, valor, usos: 1, ultimoUso: ++this.reloj, grupo: null, ant: null, sig: null, desde: dato.id };
		this.indice[this.indice.indexOf(null)] = { dato, ficha };
		this.tamano++;
		this.consulta = null;
		this.meter(ficha, grupo, 'alta');
	}

	expulsar() {
		const grupo = this.grupos.primera;
		const ficha = grupo.primera;
		const n = this.fichasDe(grupo).length;
		const otra = this.masAntigua();
		const caso = `${n > 1 ? 'empate' : 'unica'}${otra === ficha ? '' : '.noLru'}`;
		this.paso(`expulsar.${caso}`, { ficha, n, usos: grupo.usos, otra }, { borrar: [ficha] }, this.preguntarQuienSale());

		const sigue = ficha.sig;
		this.quitarDe(grupo, ficha);
		this.indice[this.indice.findIndex(h => h?.ficha === ficha)] = null;
		this.tamano--;
		this.paso(sigue ? 'expulsar.fuera.quedan' : 'expulsar.fuera.sola', { ficha: { texto: ficha.v }, usos: grupo.usos, sigue }, { activo: [sigue || grupo] });
		// El grupo de 1 uso no se quita: la clave nueva va a entrar en él enseguida.
		if (!sigue && grupo.usos > 1) {
			this.quitarGrupo(grupo);
		}
	}

	/** El grupo en el que entran las claves nuevas. Si no existe, se crea el primero de todos. */
	grupoDeUno() {
		const primero = this.grupos.primera;
		if (primero?.usos === 1) {
			return primero;
		}
		const grupo = this.grupoTras(null, 1);
		const { dato } = this.consulta;
		this.paso(primero ? 'alta.grupo' : 'alta.primerGrupo', { clave: dato, menos: primero?.usos }, { nuevo: [grupo] }, primero ? { respuesta: 1 } : {});
		return grupo;
	}

	/** Tres claves creíbles: la que sale, la que echaría una LRU y otras que podrían confundirse. */
	preguntarQuienSale() {
		const { primera, ultima } = this.grupos;
		const sale = primera.primera;
		const posibles = [...new Set([sale, this.masAntigua(), primera.ultima, ultima.primera])].slice(0, 3);
		if (posibles.length < 2) {
			return {};
		}
		const opciones = posibles.map(f => f.v).sort();
		return { respuesta: { correcta: opciones.indexOf(sale.v), opciones: opciones.map(v => `La clave ${v}`) } };
	}

	/** La que lleva más tiempo sin usarse de toda la caché, sin mirar cuántas veces se usó. */
	masAntigua() {
		return this.fichas().reduce((a, b) => (b.ultimoUso < a.ultimoUso ? b : a));
	}

	// ---- Listas dobles --------------------------------------------------------

	grupoTras(anterior, usos) {
		const grupo = { id: this.id('g'), usos, primera: null, ultima: null, ant: null, sig: null };
		this.ponerTras(this.grupos, anterior, grupo);
		return grupo;
	}

	/** Pone un nodo detrás de otro, o el primero si no se indica ninguno. */
	ponerTras(lista, anterior, nodo) {
		const siguiente = anterior ? anterior.sig : lista.primera;
		nodo.ant = anterior;
		nodo.sig = siguiente;
		this.enlazar(lista, anterior, nodo);
		this.enlazar(lista, nodo, siguiente);
	}

	quitarDe(lista, nodo) {
		this.enlazar(lista, nodo.ant, nodo.sig);
		nodo.ant = null;
		nodo.sig = null;
	}

	/** Deja b justo detrás de a. Si falta uno de los dos, el otro es un extremo de la lista. */
	enlazar(lista, a, b) {
		if (a) { a.sig = b; } else { lista.primera = b; }
		if (b) { b.ant = a; } else { lista.ultima = a; }
		this.contar('enlaces', 2);
	}

	// ---- Consultas ------------------------------------------------------------

	fichas() {
		return this.indice.filter(Boolean).map(h => h.ficha);
	}

	listaDeGrupos() {
		return recorrer(this.grupos);
	}

	fichasDe(grupo) {
		return recorrer(grupo);
	}

	/** Lo que hay, de menos a más usos: [[usos, ['A', 'B']], ...] */
	resumen() {
		return this.listaDeGrupos().map(g => [g.usos, this.fichasDe(g).map(f => f.v)]);
	}

	describir() {
		const caben = this.indice.length;
		if (this.tamano === 0) {
			return `Caché vacía. Claves que caben: ${caben}.`;
		}
		const grupos = this.listaDeGrupos().map(g => {
			const fichas = this.fichasDe(g).map(f => `${f.v} con valor ${f.valor}`);
			return `Con ${g.usos} ${g.usos === 1 ? 'uso' : 'usos'}: ${fichas.join(', ') || 'ninguna'}.`;
		});
		return `Claves en la caché: ${this.tamano} de ${caben}. ${grupos.join(' ')}`;
	}
}

function recorrer(lista) {
	const nodos = [];
	for (let n = lista.primera; n; n = n.sig) {
		nodos.push(n);
	}
	return nodos;
}
