import { textosArbol } from '../../_comun/arbol.js';
import { textosAvlAnotado } from '../estadisticas-orden/avl-anotado.js';

const LADO = { t: 'Estamos en {actual}, y el árbol se ordena por el inicio. ¿Por dónde sigue {valor}?', opciones: ['Por la izquierda', 'Por la derecha'] };
const LADO_EMPATE = { ...LADO, t: '{valor} y {actual} empiezan a la vez. En ese caso va antes el que antes acaba. ¿Por dónde sigue {valor}?' };
const CAMBIA = {
	t: 'El máximo de {nodo} es {antes}, y {nuevo} está ahora en su rama. ¿Cambia ese máximo?',
	opciones: ['Sí: pasa a ser {fin}', 'No: se queda en {antes}']
};
const RAMA = {
	t: '{nodo} no sirve. Su rama izquierda llega hasta {maximo}, y la consulta empieza en {inicio}. ¿Por dónde seguimos?',
	opciones: ['Por la izquierda', 'Por la derecha']
};
const ENTRAR_IZQ = {
	t: 'La rama izquierda de {nodo} llega hasta {maximo}, y la consulta empieza en {inicio}. ¿Hay que mirar dentro?',
	opciones: ['Sí: puede haber alguno', 'No: se descarta entera']
};
const ENTRAR_DER = { ...ENTRAR_IZQ, t: ENTRAR_IZQ.t.replace('izquierda', 'derecha') };

const PORQUE_ORDEN = 'Que el árbol siga el orden de los inicios es lo que permite descartar de golpe a los que empiezan demasiado tarde. Los que acaban demasiado pronto se descartan con el máximo.';
const PORQUE_MAXIMO = 'El máximo de un nodo es el final más tardío de su rama, contándolo a él. Es el número pequeño que lleva al lado, y dice hasta dónde llega alguien de esa rama.';
const PORQUE_SOLAPE = 'Dos intervalos se solapan si cada uno empieza antes de que acabe el otro, o justo cuando acaba. Si falla una de las dos cosas, no tienen nada en común.';
const PORQUE_REPASO = 'Cada hijo ya responde por toda su rama, así que basta con comparar tres números como mucho: el final propio y los dos máximos de los hijos.';
const PORQUE_GIRO = 'Los dos tienen hijos nuevos, así que sus máximos ya no valen. Los demás siguen teniendo debajo a los mismos de antes.';
const PORQUE_DESCARTE = 'El máximo es el final más tardío de esa rama. Si ni siquiera ese llega hasta la consulta, ninguno llega, y no hace falta mirarlos uno a uno.';

const GIRO = 'Giro hacia la {lado}: {sube} ocupa el sitio de {baja}, que baja a su {lado}.';
const REPASO = '{nodo} compara su final con los máximos de los hijos que tiene: {numeros}.';

const { 'vacio': vacio, 'vaciar': vaciar } = textosArbol;

export default {
	vacio, vaciar,
	...textosAvlAnotado,

	'lleno': { t: 'El dibujo admite {maximo} intervalos. Elimina alguno para seguir.' },
	'alReves': { t: 'Un intervalo no puede acabar antes de empezar: de {inicio} a {fin} no vale.' },

	'bajar.izq': { t: '{valor} empieza antes que {actual}: va por la izquierda.', pregunta: LADO, porque: PORQUE_ORDEN },
	'bajar.der': { t: '{valor} empieza después que {actual}: va por la derecha.', pregunta: LADO, porque: PORQUE_ORDEN },
	'bajar.empate.izq': { t: '{valor} y {actual} empiezan a la vez. Decide el final: {valor} acaba antes, así que va por la izquierda.', pregunta: LADO_EMPATE },
	'bajar.empate.der': { t: '{valor} y {actual} empiezan a la vez. Decide el final: {valor} acaba después, así que va por la derecha.', pregunta: LADO_EMPATE },

	'insertar.repetido': { t: '{valor} ya está guardado: no se mete otra vez.' },
	'insertar.raiz': { t: 'El árbol estaba vacío: {valor} es la raíz. En su rama solo está él, así que su máximo es su propio final, {fin}.', porque: PORQUE_MAXIMO },
	'insertar.hoja': { t: '{valor} se cuelga de {padre}. En su rama solo está él, así que su máximo es su propio final, {fin}.', porque: PORQUE_MAXIMO },
	'maximo.sube': {
		t: 'La rama de {nodo} llegaba hasta {antes}. Con {nuevo} dentro llega hasta {fin}, y ese es su nuevo máximo.',
		pregunta: CAMBIA, porque: '{nuevo} acaba más tarde que cualquiera de los que ya había en la rama de {nodo}.'
	},
	'maximo.basta': {
		t: 'La rama de {nodo} ya llegaba hasta {antes}, y {nuevo} acaba en {fin}. Su máximo no cambia, así que tampoco el de los que tenga encima.',
		pregunta: CAMBIA, porque: 'Alguien de esa rama ya acababa igual de tarde o más. Los nodos que haya encima también lo tienen debajo, así que ya llegaban al menos hasta ahí.'
	},

	'giro': { t: `${GIRO} Hay que rehacer sus dos máximos.`, porque: PORQUE_GIRO },
	'giro.medio': { t: `${GIRO} La rama de {medio} cambia de lado: ahora cuelga de {baja}. Hay que rehacer el máximo de {sube} y el de {baja}.`, porque: PORQUE_GIRO },
	'giro.sube': {
		t: '{sube} encabeza ahora la misma rama que antes encabezaba {baja}, con los mismos intervalos. Hereda su máximo: {antes}.',
		pregunta: { t: '{sube} ha subido al sitio de {baja}. ¿Qué máximo le toca?', opciones: ['El que tenía {baja}: {antes}', 'El que ya tenía él: {suya}'] },
		porque: 'El giro recoloca los nodos de esta rama, pero no mete ni saca a nadie. El que queda arriba los tiene a todos debajo.'
	},
	'giro.baja': {
		t: '{baja} compara su final con los máximos de los hijos que tiene ahora: {numeros}. El mayor es {nota}.',
		pregunta: { t: '{baja} tenía {antes} como máximo y ahora está más abajo, con otros hijos. ¿Qué máximo le toca?' },
		porque: PORQUE_REPASO
	},
	'giro.baja.hoja': {
		t: '{baja} se ha quedado sin hijos: su máximo vuelve a ser su propio final, {nota}.',
		pregunta: { t: '{baja} tenía {antes} como máximo y ahora está más abajo, sin hijos. ¿Qué máximo le toca?' }
	},

	'eliminar.no': { t: 'No queda por dónde seguir: {valor} no está guardado.' },
	'eliminar.dosHijos': {
		t: 'Encontrado: {nodo}. Tiene dos hijos: al quitarlo quedarían dos ramas sueltas. En su sitio se pondrá el que va justo antes que él.', caso: 'Dos hijos',
		porque: 'El que va justo antes puede ocupar ese sitio sin desordenar nada. Y nunca tiene dos hijos, así que quitarlo de abajo es fácil.'
	},
	'eliminar.relevo': { t: 'El que va justo antes que {nodo} es {relevo}: un paso a la izquierda y después siempre a la derecha, mientras se pueda.', caso: 'Dos hijos' },
	'maximo.baja': { t: `${REPASO} El mayor es {nota}: su máximo baja desde {antes}.`, porque: PORQUE_REPASO },
	'maximo.baja.hoja': { t: '{nodo} se ha quedado sin hijos. Su máximo baja de {antes} a su propio final, {nota}.' },
	'maximo.igual.hoja': { t: '{nodo} se ha quedado sin hijos, y su propio final ya era su máximo: {nota}. Hay que subir al menos hasta donde se ha puesto la copia.' },
	'maximo.para.hoja': { t: '{nodo} se ha quedado sin hijos, pero su propio final ya era su máximo, {nota}. Tampoco cambia el de los que tenga encima.' },
	'maximo.igual': { t: `${REPASO} El mayor sigue siendo {nota}. Hay que subir al menos hasta donde se ha puesto la copia.`, porque: PORQUE_REPASO },
	'maximo.para': { t: `${REPASO} El mayor sigue siendo {nota}, así que tampoco cambia el de los que tenga encima.`, porque: PORQUE_REPASO },

	'uno.inicio': { t: 'Esta es la consulta: {consulta}. Buscamos un intervalo que se solape con ella, es decir, que tenga con ella algo en común. Basta con encontrar uno.', porque: PORQUE_SOLAPE },
	'uno.antes': { t: '{nodo} acaba antes de que empiece la consulta: no se solapan.', porque: PORQUE_SOLAPE },
	'uno.despues': { t: '{nodo} empieza después de que acabe la consulta: no se solapan.', porque: PORQUE_SOLAPE },
	'uno.solapa': { t: '{nodo} se solapa con la consulta: tienen en común de {desde} a {hasta}.', porque: PORQUE_SOLAPE },
	'uno.toca': {
		t: '{nodo} y la consulta solo comparten el {desde}: uno acaba justo donde empieza el otro. Aquí los extremos cuentan, así que se solapan.',
		porque: 'Es una decisión, no una ley. En una agenda, una cita que acaba a las 10 y otra que empieza a las 10 no se estorban, y se compararía sin admitir el empate.'
	},
	'uno.dentro': { t: '{nodo} es un instante, y la consulta lo incluye: se solapan.' },
	'uno.contiene': { t: '{nodo} incluye el {desde}: se solapa con la consulta.', porque: 'Un instante es un intervalo que empieza y acaba en el mismo punto. Se busca igual que los demás.' },
	'uno.izq': {
		t: 'La rama izquierda llega hasta {maximo}, y la consulta empieza en {inicio}: puede haber alguno. Seguimos por la izquierda y descartamos lo demás.',
		pregunta: RAMA,
		porque: '¿Y si el bueno estaba a la derecha? Entonces hay otro a la izquierda. Si el que llega hasta {maximo} no se solapara, sería porque empieza después de que acabe la consulta, y los de la derecha no empiezan antes que él.'
	},
	'uno.der': {
		t: 'La rama izquierda solo llega hasta {maximo}, y la consulta empieza en {inicio}. Ahí no puede haber ninguno: se descarta entera. Queda la derecha.',
		pregunta: RAMA, porque: PORQUE_DESCARTE
	},
	'uno.sinDer': { t: 'La rama izquierda solo llega hasta {maximo}, y la consulta empieza en {inicio}: se descarta entera. A la derecha de {nodo} no hay nadie.', porque: PORQUE_DESCARTE },
	'uno.sinIzq': { t: 'A la izquierda de {nodo} no hay nadie: seguimos por la derecha.' },
	'uno.nadie': {
		t: 'No queda por dónde seguir: ningún intervalo se solapa con {consulta}. Nodos mirados: {vistos} de {total}.',
		porque: 'Los que no se han mirado se han descartado con razón. Una rama solo se deja si en ella no puede haber ninguno, o si, de haberlo, también lo habría en la otra.'
	},

	'todos.inicio': {
		t: 'Esta es la consulta: {consulta}. Buscamos todos los que se solapan con ella, es decir, los que tienen con ella algo en común. Puede haberlos en las dos ramas de un nodo.',
		porque: PORQUE_SOLAPE
	},
	'todos.entraIzq': { t: 'La rama izquierda de {nodo} llega hasta {maximo}, y la consulta empieza en {inicio}: puede haber alguno. Primero miramos ahí.', pregunta: ENTRAR_IZQ, porque: 'Que la rama llegue hasta la consulta no asegura que alguien se solape: el que llega podría empezar demasiado tarde. Hay que mirar.' },
	'todos.entraDer': { t: 'La rama derecha de {nodo} llega hasta {maximo}, y la consulta empieza en {inicio}: puede haber alguno. Seguimos por ahí.', pregunta: ENTRAR_DER, porque: 'Que la rama llegue hasta la consulta no asegura que alguien se solape: el que llega podría empezar demasiado tarde. Hay que mirar.' },
	'todos.podaIzq': { t: 'La rama izquierda de {nodo} solo llega hasta {maximo}, y la consulta empieza en {inicio}: se descarta entera.', pregunta: ENTRAR_IZQ, porque: PORQUE_DESCARTE },
	'todos.podaDer': { t: 'La rama derecha de {nodo} solo llega hasta {maximo}, y la consulta empieza en {inicio}: se descarta entera.', pregunta: ENTRAR_DER, porque: PORQUE_DESCARTE },
	'todos.antes': { t: '{nodo} acaba antes de que empiece la consulta: no se solapan. Falta saber hasta dónde llega su rama derecha.', porque: PORQUE_SOLAPE },
	'todos.despues': {
		t: '{nodo} empieza después de que acabe la consulta. Los de su derecha no empiezan antes que él: se descartan también.',
		porque: 'Para esto sirve que el árbol esté ordenado por el inicio: si uno empieza demasiado tarde, todos los que van detrás también.'
	},
	'todos.fin': {
		t: '{cuantos|Se solapa|Se solapan} con {consulta}: {hallados}. En total, {cuantos}. Nodos mirados: {vistos} de {total}.',
		porque: 'Salen ordenados por su inicio, porque el árbol se ha recorrido en orden. Buscar uno solo es más barato, pero no sirve para saber quiénes son los demás.'
	},
	'todos.nadie': { t: 'Ningún intervalo se solapa con {consulta}. Nodos mirados: {vistos} de {total}.' }
};
