import { Modelo } from '../../../nucleo/modelo.js';

/** Posiciones del anillo: de la 0 a la 99, y después otra vez la 0. */
export const POSICIONES = 100;
export const NOMBRES = ['A', 'B', 'C', 'D', 'E'];
export const MAX_CLAVES = 16;
export const MAX_MARCAS = 20;

const MULTIPLICADOR = 37;

/** Como 37 y 100 no tienen divisores comunes, dos claves de 0 a 99 nunca coinciden. */
export const posicionDeClave = clave => clave * MULTIPLICADOR % POSICIONES;

/**
 * Función hash de los nombres. Las constantes están elegidas para que ninguna de
 * las marcas posibles repita posición; con anillos de verdad, que tienen miles de
 * millones de posiciones, eso casi nunca pasa.
 */
export function posicionDeMarca(nombre, copia = 0) {
	const mezcla = (NOMBRES.indexOf(nombre) + 1) * 86 + copia * 51;
	return mezcla * mezcla % 997 % POSICIONES;
}

const distintos = lista => [...new Set(lista)];

export class AnilloSimple extends Modelo {
	crear({ servidores = 3 } = {}) {
		this.servidores = [];
		// Las marcas que mandan, ordenadas por posición.
		this.marcas = [];
		// Marcas ya calculadas que todavía no se han puesto en el anillo.
		this.nuevas = [];
		this.claves = [];
		// Claves situadas en el anillo que aún no están en ningún servidor.
		this.llegan = [];
		this.calculo = null;
		this.recorrido = null;
		this.comparacion = null;
		for (const nombre of NOMBRES.slice(0, servidores)) {
			const servidor = this.nuevoServidor(nombre);
			this.ponerMarcas(this.marcasPara(servidor, 'normal'));
		}
	}

	// ---- Consultas ------------------------------------------------------------

	servidor(nombre) {
		return this.servidores.find(s => s.v === nombre);
	}

	clavesDe(nombre) {
		return this.claves.filter(c => c.servidor === nombre);
	}

	/** Primera marca desde una posición, en sentido horario. Busca por mitades. */
	primeraMarca(posicion) {
		let desde = 0;
		let hasta = this.marcas.length;
		while (desde < hasta) {
			const medio = (desde + hasta) >> 1;
			this.contar('comparaciones');
			if (this.marcas[medio].posicion < posicion) {
				desde = medio + 1;
			}
			else {
				hasta = medio;
			}
		}
		return this.marcas[desde % this.marcas.length];
	}

	/** De quién es cada posición. No cuenta como trabajo: es para enseñarlo. */
	duenos() {
		if (this.marcas.length === 0) {
			return Array(POSICIONES).fill(null);
		}
		return Array.from({ length: POSICIONES }, (_, p) => (this.marcas.find(m => m.posicion >= p) || this.marcas[0]).servidor);
	}

	/** La marca que hay justo antes de otra, dando la vuelta si hace falta. */
	anteriorA(marca) {
		const i = this.marcas.indexOf(marca);
		return this.marcas[(i + this.marcas.length - 1) % this.marcas.length];
	}

	// ---- Claves ---------------------------------------------------------------

	anadirClave({ clave }) {
		if (this.faltanServidores()) {
			return;
		}
		const guardada = this.claves.find(c => c.v === clave);
		if (!guardada && this.claves.length >= MAX_CLAVES) {
			this.paso('clave.tope', { maximo: MAX_CLAVES });
			return;
		}
		const { dato, servidor } = this.localizar(clave, guardada);
		if (guardada) {
			this.paso('clave.repetida', { clave: dato, servidor }, { encontrado: [dato] });
		}
		else {
			this.guardar(dato, servidor.v);
			this.paso('clave.guarda', { clave: dato, servidor }, { nuevo: [dato] });
		}
		this.recoger();
	}

	buscar({ clave }) {
		if (this.faltanServidores()) {
			return;
		}
		this.buscarEnSuServidor(clave, guardada => this.paso('buscar.si', { clave: guardada, servidor: this.servidor(guardada.servidor), total: this.servidores.length }, { encontrado: [guardada] }));
		this.recoger();
	}

	quitarClave({ clave }) {
		if (this.faltanServidores()) {
			return;
		}
		this.buscarEnSuServidor(clave, guardada => {
			const servidor = this.servidor(guardada.servidor);
			this.paso('quitarClave.esta', { clave: guardada, servidor }, { borrar: [guardada] });
			this.claves.splice(this.claves.indexOf(guardada), 1);
			this.calculo = null;
			this.recorrido = null;
			this.paso('quitarClave.hecho', { clave: { texto: clave }, servidor }, { activo: [servidor] });
		});
		this.recoger();
	}

	/** Localiza una clave y, si su servidor la tiene, hace algo con ella. */
	buscarEnSuServidor(clave, alEncontrarla) {
		const guardada = this.claves.find(c => c.v === clave);
		const { dato, servidor } = this.localizar(clave, guardada);
		if (guardada) {
			alEncontrarla(guardada);
		}
		else {
			this.paso('buscar.no', { clave: dato, servidor }, { descartado: [dato], activo: [servidor] });
		}
	}

	/** Cuenta los dos pasos que llevan de una clave a su servidor. */
	localizar(clave, guardada) {
		const dato = guardada || this.situar(clave);
		this.contar('calculos');
		this.calculo = { clave, producto: clave * MULTIPLICADOR, posicion: dato.posicion };
		this.paso('clave.calcula', { clave: dato, producto: this.calculo.producto, posicion: dato.posicion }, { activo: [dato] });

		const marca = this.primeraMarca(dato.posicion);
		const servidor = this.servidor(marca.servidor);
		if (marca.posicion !== dato.posicion) {
			this.recorrido = { desde: dato.posicion, hasta: marca.posicion };
		}
		const datos = { clave: dato, servidor, posicion: dato.posicion, hasta: marca.posicion };
		// Si la clave ya está guardada, su color delata al servidor: no hay nada que preguntar.
		const extra = guardada ? {} : this.preguntarServidor(marca);
		this.paso(this.claveDelAvance(dato, marca), datos, { activo: [marca, 'recorrido'] }, extra);
		return { dato, servidor };
	}

	claveDelAvance(dato, marca) {
		if (marca.posicion === dato.posicion) {
			return 'avanza.justa';
		}
		return marca.posicion < dato.posicion ? 'avanza.vuelta' : 'avanza.sigue';
	}

	/** Opciones: el correcto, el de la marca que queda detrás y otro cualquiera. */
	preguntarServidor(marca) {
		const correcto = marca.servidor;
		const posibles = distintos([correcto, this.anteriorA(marca).servidor, ...this.servidores.map(s => s.v)]).slice(0, 3).sort();
		return posibles.length > 1 ? { respuesta: { correcta: posibles.indexOf(correcto), opciones: posibles } } : {};
	}

	cargar({ claves }) {
		if (this.faltanServidores()) {
			return;
		}
		const sitio = MAX_CLAVES - this.claves.length;
		const pedidas = distintos(claves).filter(v => !this.claves.some(c => c.v === v));
		if (pedidas.length === 0) {
			this.paso('cargar.nada');
			return;
		}
		if (sitio === 0) {
			this.paso('clave.tope', { maximo: MAX_CLAVES });
			return;
		}
		const nuevas = pedidas.slice(0, sitio);
		nuevas.forEach(v => this.situar(v));
		this.contar('calculos', nuevas.length);
		this.paso('cargar.caen', { cuantas: nuevas.length }, { nuevo: [...this.llegan] });
		for (const dato of [...this.llegan]) {
			this.guardar(dato, this.primeraMarca(dato.posicion).servidor);
		}
		this.contarReparto();
		if (pedidas.length > sitio) {
			this.paso('cargar.sobran', { sobran: pedidas.length - sitio, maximo: MAX_CLAVES });
		}
	}

	/** Dice quién ha quedado con más claves. */
	contarReparto() {
		if (this.servidores.length === 1) {
			const [unico] = this.servidores;
			this.paso('cargar.unico', { servidor: unico, total: this.claves.length }, { activo: [unico] });
			return;
		}
		const lleno = this.servidores.reduce((a, b) => (this.clavesDe(b.v).length > this.clavesDe(a.v).length ? b : a));
		this.paso('cargar.reparte', { servidor: lleno, suyas: this.clavesDe(lleno.v).length, total: this.claves.length }, { activo: [lleno] });
	}

	vaciar() {
		const habia = this.claves.length > 0;
		this.claves = [];
		this.paso(habia ? 'vaciar' : 'vaciar.nada');
	}

	/** Coloca una clave nueva en el anillo, todavía sin servidor. */
	situar(clave) {
		const dato = { ...this.dato(clave), posicion: posicionDeClave(clave), servidor: null };
		this.llegan.push(dato);
		return dato;
	}

	guardar(dato, nombre) {
		this.llegan = this.llegan.filter(d => d !== dato);
		dato.servidor = nombre;
		this.claves.push(dato);
	}

	faltanServidores() {
		if (this.servidores.length > 0) {
			return false;
		}
		this.paso('sinServidores');
		return true;
	}

	/** Quita del dibujo lo que solo servía durante la operación. */
	recoger() {
		this.llegan = [];
		this.calculo = null;
		this.recorrido = null;
		this.comparacion = null;
	}

	// ---- Servidores -----------------------------------------------------------

	anadirServidor({ servidor: nombre, peso = 'normal' }) {
		if (this.servidor(nombre)) {
			this.paso('servidor.esta', { servidor: this.servidor(nombre) }, { activo: [this.servidor(nombre)] });
			return;
		}
		const cuantas = this.cuantasMarcas(peso);
		if (this.marcas.length + cuantas > MAX_MARCAS) {
			this.paso('servidor.tope', { servidor: { texto: nombre }, cuantas, maximo: MAX_MARCAS });
			return;
		}
		const nombres = this.servidores.map(s => s.v);
		const antes = this.duenos();
		const servidor = this.nuevoServidor(nombre);
		this.nuevas = this.marcasPara(servidor, peso);
		this.contar('calculos', cuantas);
		this.contarLlegada(servidor);

		const nuevas = this.nuevas;
		this.nuevas = [];
		this.ponerMarcas(nuevas);
		const pierden = distintos(antes.filter((dueno, p) => dueno && this.duenos()[p] === nombre));
		if (nombres.length === 0) {
			this.paso('servidor.primero', { servidor }, { activo: [servidor] });
			return;
		}
		this.contarTerrenoGanado(servidor, nuevas, pierden);
		this.mudarHacia(servidor);
		this.hacerCuentas(nombres);
	}

	/** Cada antiguo dueño entrega al nuevo las claves que ya no le tocan. */
	mudarHacia(servidor) {
		let mudadas = 0;
		for (const origen of this.servidores.filter(s => s !== servidor)) {
			const suyas = this.clavesDe(origen.v);
			const seVan = suyas.filter(c => this.primeraMarca(c.posicion).servidor === servidor.v);
			if (seVan.length === 0) {
				continue;
			}
			this.mudar(seVan, servidor.v);
			mudadas += seVan.length;
			const quedan = suyas.filter(c => !seVan.includes(c));
			const extra = quedan.length > 0 ? { respuesta: 1 } : {};
			this.paso('mudanza.entra', { claves: seVan, quedan, cuantas: seVan.length, origen, destino: servidor }, { activo: seVan }, extra);
		}
		if (mudadas === 0) {
			this.paso(this.claves.length > 0 ? 'mudanza.ninguna' : 'mudanza.vacia', { servidor }, { activo: [servidor] });
		}
	}

	quitarServidor({ servidor: nombre }) {
		const servidor = this.servidor(nombre);
		if (!servidor) {
			this.paso('servidor.falta', { servidor: { texto: nombre } });
			return;
		}
		if (this.servidores.length === 1) {
			this.quitarUnico(servidor);
			return;
		}
		const nombres = this.servidores.map(s => s.v);
		const antes = this.duenos();
		const quitadas = this.marcas.filter(m => m.servidor === nombre);
		const anterior = this.anteriorA(quitadas[0]).servidor;
		this.marcas = this.marcas.filter(m => m.servidor !== nombre);
		const heredan = distintos(this.duenos().filter((_, p) => antes[p] === nombre));
		this.contarTerrenoPerdido(servidor, quitadas, heredan, anterior);
		this.mudarDesde(servidor);
		this.servidores = this.servidores.filter(s => s !== servidor);
		this.paso('quitar.apagado', { servidor: { texto: nombre } });
		this.hacerCuentas(nombres);
	}

	/** El único servidor solo se puede quitar si no guarda nada. */
	quitarUnico(servidor) {
		if (this.claves.length > 0) {
			this.paso('quitar.unico', { servidor }, { activo: [servidor] });
			return;
		}
		this.servidores = [];
		this.marcas = [];
		this.paso('quitar.ultimo', { servidor: { texto: servidor.v } });
	}

	/** Las claves del que se va, agrupadas por el servidor que las recibe. */
	mudarDesde(servidor) {
		const suyas = this.clavesDe(servidor.v);
		const destinos = suyas.map(c => this.primeraMarca(c.posicion).servidor);
		for (const nombre of distintos(destinos)) {
			const seVan = suyas.filter((_, i) => destinos[i] === nombre);
			this.mudar(seVan, nombre);
			this.paso('mudanza.sale', { claves: seVan, cuantas: seVan.length, destino: this.servidor(nombre) }, { activo: seVan, borrar: [servidor] });
		}
	}

	mudar(claves, nombre) {
		claves.forEach(c => { c.servidor = nombre; });
		this.contar('mudanzas', claves.length);
	}

	/** Compara lo que se ha mudado con lo que movería un reparto según el resto. */
	hacerCuentas(antes) {
		const total = this.claves.length;
		if (total === 0) {
			return;
		}
		const ahora = this.servidores.map(s => s.v);
		const resto = this.claves.filter(c => antes[c.v % antes.length] !== ahora[c.v % ahora.length]).length;
		const mudadas = this.cuenta.mudanzas || 0;
		this.comparacion = { mudadas, resto, total };
		this.paso('mudanza.cuentas', { mudadas, resto, total, antes: antes.length, ahora: ahora.length });
		this.comparacion = null;
	}

	nuevoServidor(nombre) {
		const servidor = { id: `s${nombre}`, v: nombre };
		this.servidores.push(servidor);
		return servidor;
	}

	ponerMarcas(nuevas) {
		this.marcas = [...this.marcas, ...nuevas].sort((a, b) => a.posicion - b.posicion);
	}

	// ---- Lo que cambia con los nodos virtuales --------------------------------

	cuantasMarcas() {
		return 1;
	}

	marcasPara({ v }) {
		return [{ id: `m${v}`, v, servidor: v, posicion: posicionDeMarca(v) }];
	}

	contarLlegada(servidor) {
		this.paso('servidor.llega', { servidor, posicion: this.nuevas[0].posicion }, { nuevo: this.nuevas });
	}

	contarTerrenoGanado(servidor, [marca], [pierde]) {
		const anterior = this.anteriorA(marca);
		const datos = { servidor, desde: (anterior.posicion + 1) % POSICIONES, hasta: marca.posicion, pierde: this.servidor(pierde), otro: { texto: anterior.servidor } };
		const extra = anterior.servidor !== pierde ? { respuesta: 0 } : {};
		this.paso('servidor.tramo', datos, { activo: [`t${marca.id}`] }, extra);
	}

	contarTerrenoPerdido(servidor, [marca], [hereda], anterior) {
		const heredera = this.marcas.find(m => m.servidor === hereda);
		const extra = anterior !== hereda ? { respuesta: 1 } : {};
		this.paso('quitar.tramo', { servidor, hereda: this.servidor(hereda), otro: { texto: anterior }, posicion: marca.posicion }, { borrar: [servidor], activo: [`t${heredera.id}`] }, extra);
	}

	describir() {
		if (this.servidores.length === 0) {
			return 'Anillo sin servidores.';
		}
		const reparto = this.servidores.map(s => `${s.v}: ${this.clavesDe(s.v).map(c => c.v).join(', ') || 'nada'}`);
		return `Anillo. Lo que guarda cada servidor: ${reparto.join('; ')}.`;
	}
}

/** Cada servidor pone varias marcas, y así su terreno queda repartido por el anillo. */
export class AnilloVirtual extends AnilloSimple {
	cuantasMarcas(peso) {
		return this.parametros.marcas * (peso === 'doble' ? 2 : 1);
	}

	marcasPara({ v }, peso) {
		return Array.from({ length: this.cuantasMarcas(peso) }, (_, i) => ({
			id: `m${v}${i + 1}`, v: `${v}${i + 1}`, servidor: v, posicion: posicionDeMarca(v, i + 1)
		}));
	}

	contarLlegada(servidor) {
		const [primera, ultima] = [this.nuevas[0], this.nuevas.at(-1)];
		this.paso('virtual.llega', { servidor, cuantas: this.nuevas.length, primera, ultima }, { nuevo: this.nuevas });
	}

	contarTerrenoGanado(servidor, nuevas, pierden) {
		this.paso('virtual.tramos', { servidor, pierden: this.fichas(pierden), cuantos: pierden.length }, { activo: nuevas.map(m => `t${m.id}`) });
	}

	contarTerrenoPerdido(servidor, quitadas, heredan) {
		this.paso('virtual.sale', { servidor, cuantas: quitadas.length, heredan: this.fichas(heredan), cuantos: heredan.length }, { borrar: [servidor] });
	}

	fichas(nombres) {
		return nombres.sort().map(nombre => this.servidor(nombre));
	}
}
